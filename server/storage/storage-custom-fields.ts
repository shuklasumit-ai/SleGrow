import { db } from "../db";
import { eq, and, desc, asc } from "drizzle-orm";
import {
  fieldGroups,
  customFieldDefinitions,
  leadCustomValues,
  type FieldGroup,
  type CustomFieldDefinition,
  type LeadCustomValue,
  type InsertFieldGroup,
  type InsertCustomFieldDefinition,
  type InsertLeadCustomValue,
} from "../../shared/schema.js";
import { BaseStorage } from "./base-storage";

export class CustomFieldStorage extends BaseStorage {
  // Field Groups Management
  async getFieldGroups(): Promise<FieldGroup[]> {
    return await db
      .select()
      .from(fieldGroups)
      .where(eq(fieldGroups.isActive, true))
      .orderBy(asc(fieldGroups.sortOrder), asc(fieldGroups.name));
  }

  async getFieldGroup(id: number): Promise<FieldGroup | undefined> {
    const [group] = await db
      .select()
      .from(fieldGroups)
      .where(and(eq(fieldGroups.id, id), eq(fieldGroups.isActive, true)));
    return group || undefined;
  }

  async createFieldGroup(data: InsertFieldGroup): Promise<FieldGroup> {
    const [group] = await db.insert(fieldGroups).values(data).returning();
    return group;
  }

  async updateFieldGroup(id: number, data: Partial<InsertFieldGroup>): Promise<FieldGroup | undefined> {
    const [group] = await db
      .update(fieldGroups)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(fieldGroups.id, id))
      .returning();
    return group || undefined;
  }

  async deleteFieldGroup(id: number): Promise<boolean> {
    const result = await db
      .update(fieldGroups)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(fieldGroups.id, id));
    return result.rowCount > 0;
  }

  // Custom Field Definitions Management
  async getCustomFieldDefinitions(groupId?: number): Promise<CustomFieldDefinition[]> {
    const conditions = [eq(customFieldDefinitions.isActive, true)];
    if (groupId) {
      conditions.push(eq(customFieldDefinitions.fieldGroupId, groupId));
    }

    return await db
      .select()
      .from(customFieldDefinitions)
      .where(and(...conditions))
      .orderBy(asc(customFieldDefinitions.sortOrder), asc(customFieldDefinitions.label));
  }

  async getCustomFieldDefinition(id: number): Promise<CustomFieldDefinition | undefined> {
    const [field] = await db
      .select()
      .from(customFieldDefinitions)
      .where(and(eq(customFieldDefinitions.id, id), eq(customFieldDefinitions.isActive, true)));
    return field || undefined;
  }

  async createCustomFieldDefinition(data: InsertCustomFieldDefinition): Promise<CustomFieldDefinition> {
    const [field] = await db.insert(customFieldDefinitions).values(data).returning();
    return field;
  }

  async updateCustomFieldDefinition(
    id: number,
    data: Partial<InsertCustomFieldDefinition>
  ): Promise<CustomFieldDefinition | undefined> {
    const [field] = await db
      .update(customFieldDefinitions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(customFieldDefinitions.id, id))
      .returning();
    return field || undefined;
  }

  async deleteCustomFieldDefinition(id: number): Promise<boolean> {
    const result = await db
      .update(customFieldDefinitions)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(customFieldDefinitions.id, id));
    return result.rowCount > 0;
  }

  // Lead Custom Values Management
  async getLeadCustomValues(leadId: number): Promise<LeadCustomValue[]> {
    return await db
      .select()
      .from(leadCustomValues)
      .where(eq(leadCustomValues.leadId, leadId))
      .orderBy(asc(leadCustomValues.fieldDefinitionId));
  }

  async getLeadCustomValue(leadId: number, fieldDefinitionId: number): Promise<LeadCustomValue | undefined> {
    const [value] = await db
      .select()
      .from(leadCustomValues)
      .where(
        and(
          eq(leadCustomValues.leadId, leadId),
          eq(leadCustomValues.fieldDefinitionId, fieldDefinitionId)
        )
      );
    return value || undefined;
  }

  async setLeadCustomValue(data: InsertLeadCustomValue): Promise<LeadCustomValue> {
    // Upsert: Update if exists, insert if not
    const existing = await this.getLeadCustomValue(data.leadId, data.fieldDefinitionId);
    
    if (existing) {
      const [updated] = await db
        .update(leadCustomValues)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(leadCustomValues.id, existing.id))
        .returning();
      return updated;
    } else {
      const [inserted] = await db.insert(leadCustomValues).values(data).returning();
      return inserted;
    }
  }

  async deleteLeadCustomValue(leadId: number, fieldDefinitionId: number): Promise<boolean> {
    const result = await db
      .delete(leadCustomValues)
      .where(
        and(
          eq(leadCustomValues.leadId, leadId),
          eq(leadCustomValues.fieldDefinitionId, fieldDefinitionId)
        )
      );
    return result.rowCount > 0;
  }

  async deleteAllLeadCustomValues(leadId: number): Promise<boolean> {
    const result = await db
      .delete(leadCustomValues)
      .where(eq(leadCustomValues.leadId, leadId));
    return result.rowCount > 0;
  }

  // Field Statistics and Analytics
  async getFieldUsageStats(): Promise<{
    fieldId: number;
    fieldName: string;
    usageCount: number;
    lastUsed: Date | null;
  }[]> {
    const query = `
      SELECT 
        cfd.id as field_id,
        cfd.name as field_name,
        COUNT(lcv.id)::int as usage_count,
        MAX(lcv.updated_at) as last_used
      FROM custom_field_definitions cfd
      LEFT JOIN lead_custom_values lcv ON cfd.id = lcv.field_definition_id
      WHERE cfd.is_active = true
      GROUP BY cfd.id, cfd.name
      ORDER BY usage_count DESC, cfd.name ASC
    `;
    
    return await this.executeRawQuery(query, []);
  }

  // Field Search and Filtering
  async searchCustomFields(searchTerm: string): Promise<CustomFieldDefinition[]> {
    const query = `
      SELECT * FROM custom_field_definitions 
      WHERE is_active = true 
      AND (
        LOWER(name) LIKE LOWER($1) OR 
        LOWER(label) LIKE LOWER($1) OR 
        LOWER(description) LIKE LOWER($1)
      )
      ORDER BY sort_order ASC, label ASC
      LIMIT 50
    `;
    
    const searchPattern = `%${searchTerm}%`;
    return await this.executeRawQuery(query, [searchPattern]);
  }

  // Validation helpers
  async validateFieldName(name: string, excludeId?: number): Promise<boolean> {
    const conditions = [eq(customFieldDefinitions.name, name), eq(customFieldDefinitions.isActive, true)];
    if (excludeId) {
      conditions.push(eq(customFieldDefinitions.id, excludeId));
    }

    const [existing] = await db
      .select()
      .from(customFieldDefinitions)
      .where(and(...conditions));
    
    return !existing; // Returns true if name is available
  }
}