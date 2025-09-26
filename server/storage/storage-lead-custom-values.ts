import { db } from "../db";
import { leadCustomValues, customFieldDefinitions } from "../../shared/schema.js";
import { eq, and } from "drizzle-orm";

export interface ILeadCustomValuesStorage {
  saveLeadCustomValues(leadId: number, customFieldsData: Record<string, any>): Promise<void>;
  getLeadCustomValues(leadId: number): Promise<Record<string, any>>;
  updateLeadCustomValues(leadId: number, customFieldsData: Record<string, any>): Promise<void>;
  deleteLeadCustomValues(leadId: number): Promise<void>;
}

export class LeadCustomValuesStorage implements ILeadCustomValuesStorage {
  async saveLeadCustomValues(leadId: number, customFieldsData: Record<string, any>): Promise<void> {
    if (!customFieldsData || Object.keys(customFieldsData).length === 0) {
      return;
    }

    // Get field definitions to determine data types
    const fields = await db
      .select()
      .from(customFieldDefinitions)
      .where(eq(customFieldDefinitions.isActive, true));

    const fieldMap = new Map(fields.map(field => [field.name, field]));

    // Prepare custom values for insertion
    const customValues = [];

    for (const [fieldName, value] of Object.entries(customFieldsData)) {
      if (value === null || value === undefined || value === '') {
        continue; // Skip empty values
      }

      const fieldDefinition = fieldMap.get(fieldName);
      if (!fieldDefinition) {
        continue; // Skip if field definition not found
      }

      const customValue: any = {
        leadId,
        fieldDefinitionId: fieldDefinition.id,
        valueText: null,
        valueNumber: null,
        valueDate: null,
        valueBoolean: null,
        valueJson: null,
      };

      // Store value in appropriate column based on field type
      switch (fieldDefinition.fieldType) {
        case 'text':
        case 'textarea':
        case 'email':
        case 'phone':
        case 'dropdown':
          customValue.valueText = String(value);
          break;

        case 'number':
        case 'currency':
          customValue.valueNumber = parseFloat(String(value));
          break;

        case 'date':
          // Handle both string dates and Date objects
          if (value instanceof Date) {
            customValue.valueDate = value.toISOString().split('T')[0];
          } else if (typeof value === 'string') {
            customValue.valueDate = value;
          }
          break;

        case 'boolean':
          customValue.valueBoolean = Boolean(value);
          break;

        case 'multiselect':
          // Store array values as JSON
          customValue.valueJson = Array.isArray(value) ? value : [value];
          break;

        default:
          // Fallback to text for unknown types
          customValue.valueText = String(value);
      }

      customValues.push(customValue);
    }

    // Insert all custom values
    if (customValues.length > 0) {
      await db.insert(leadCustomValues).values(customValues);
    }
  }

  async getLeadCustomValues(leadId: number): Promise<Record<string, any>> {
    const results = await db
      .select({
        fieldName: customFieldDefinitions.name,
        fieldType: customFieldDefinitions.fieldType,
        valueText: leadCustomValues.valueText,
        valueNumber: leadCustomValues.valueNumber,
        valueDate: leadCustomValues.valueDate,
        valueBoolean: leadCustomValues.valueBoolean,
        valueJson: leadCustomValues.valueJson,
        updatedAt: leadCustomValues.updatedAt,
      })
      .from(leadCustomValues)
      .innerJoin(customFieldDefinitions, eq(leadCustomValues.fieldDefinitionId, customFieldDefinitions.id))
      .where(eq(leadCustomValues.leadId, leadId))
      .orderBy(leadCustomValues.updatedAt);

    const customFields: Record<string, any> = {};
    const latestValues: Record<string, any> = {};

    // Process results to get the latest value for each field
    for (const result of results) {
      let value: any = null;

      // Extract value based on field type
      switch (result.fieldType) {
        case 'text':
        case 'textarea':
        case 'email':
        case 'phone':
        case 'dropdown':
          value = result.valueText;
          break;

        case 'number':
        case 'currency':
          value = result.valueNumber;
          break;

        case 'date':
          value = result.valueDate;
          break;

        case 'boolean':
          value = result.valueBoolean;
          break;

        case 'multiselect':
          value = result.valueJson;
          break;

        default:
          value = result.valueText;
      }

      if (value !== null && value !== undefined) {
        // Since we ordered by updatedAt, later results will overwrite earlier ones
        customFields[result.fieldName] = value;
      }
    }

    return customFields;
  }

  async updateLeadCustomValues(leadId: number, customFieldsData: Record<string, any>): Promise<void> {
    // Delete existing values for this lead
    await this.deleteLeadCustomValues(leadId);
    
    // Insert new values
    await this.saveLeadCustomValues(leadId, customFieldsData);
  }

  async deleteLeadCustomValues(leadId: number): Promise<void> {
    await db
      .delete(leadCustomValues)
      .where(eq(leadCustomValues.leadId, leadId));
  }
}

export const leadCustomValuesStorage = new LeadCustomValuesStorage();