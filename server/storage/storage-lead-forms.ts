import { db } from "../db";
import { 
  customLeadForms, 
  customFormSections, 
  customFormFields, 
  customFormSubmissions,
  customFieldDefinitions,
  type InsertCustomLeadForm,
  type CustomLeadForm,
  type InsertCustomFormSection,
  type CustomFormSection,
  type InsertCustomFormField,
  type CustomFormField,
  type InsertCustomFormSubmission,
  type CustomFormSubmission
} from "../../shared/schema.js";
import { eq, and, desc, inArray, ne, sql } from "drizzle-orm";

export interface ILeadFormStorage {
  // Lead Forms CRUD
  getLeadForms(): Promise<CustomLeadForm[]>;
  getLeadForm(id: number): Promise<CustomLeadForm | undefined>;
  getLeadFormBySlug(slug: string): Promise<CustomLeadForm | undefined>;
  getLeadFormsByIndustry(industry: string): Promise<CustomLeadForm[]>;
  createLeadForm(data: InsertCustomLeadForm): Promise<CustomLeadForm>;
  updateLeadForm(id: number, data: Partial<InsertCustomLeadForm>): Promise<CustomLeadForm | undefined>;
  deleteLeadForm(id: number): Promise<void>;
  
  // Form Sections CRUD
  getFormSections(formId: number): Promise<CustomFormSection[]>;
  createFormSection(data: InsertCustomFormSection): Promise<CustomFormSection>;
  updateFormSection(id: number, data: Partial<InsertCustomFormSection>): Promise<CustomFormSection | undefined>;
  deleteFormSection(id: number): Promise<void>;
  
  // Form Fields CRUD
  getFormFields(formId: number, sectionId?: number): Promise<CustomFormField[]>;
  createFormField(data: InsertCustomFormField): Promise<CustomFormField>;
  updateFormField(id: number, data: Partial<InsertCustomFormField>): Promise<CustomFormField | undefined>;
  deleteFormField(id: number): Promise<boolean>;
  
  // Form Submissions
  getFormSubmissions(formId: number): Promise<CustomFormSubmission[]>;
  createFormSubmission(data: InsertCustomFormSubmission): Promise<CustomFormSubmission>;
  updateFormSubmissionStatus(id: number, status: string, notes?: string): Promise<void>;
  
  // Utilities
  getFormWithCompleteStructure(formId: number): Promise<any>;
  getFormStatistics(formId: number): Promise<any>;
  checkIndustryConflicts(industries: string[], excludeFormId?: number): Promise<string[]>;
}

export class LeadFormStorage implements ILeadFormStorage {
  
  // Lead Forms CRUD Operations
  async getLeadForms(): Promise<CustomLeadForm[]> {
    const forms = await db
      .select()
      .from(customLeadForms)
      .orderBy(desc(customLeadForms.updatedAt));

    // Add basic submission count without complex statistics for now
    const formsWithStats = forms.map((form) => ({
      ...form,
      submissionCount: 0, // Will be implemented when submission tracking is added
      lastSubmissionAt: null,
    }));

    return formsWithStats;
  }

  async getLeadForm(id: number): Promise<CustomLeadForm | undefined> {
    const [form] = await db
      .select()
      .from(customLeadForms)
      .where(eq(customLeadForms.id, id));
    
    return form || undefined;
  }

  async getLeadFormBySlug(slug: string): Promise<CustomLeadForm | undefined> {
    const [form] = await db
      .select()
      .from(customLeadForms)
      .where(eq(customLeadForms.slug, slug));
    
    return form || undefined;
  }

  async createLeadForm(data: InsertCustomLeadForm): Promise<CustomLeadForm> {
    // Check for industry conflicts before creating
    if (data.displayRules && data.displayRules.industry && Array.isArray(data.displayRules.industry)) {
      const conflictingIndustries = await this.checkIndustryConflicts(data.displayRules.industry);
      if (conflictingIndustries.length > 0) {
        throw new Error(`Templates already exist for the following industries: ${conflictingIndustries.join(', ')}. Only one template per industry is allowed.`);
      }
    }

    const [form] = await db
      .insert(customLeadForms)
      .values(data)
      .returning();
    
    return form;
  }

  async updateLeadForm(id: number, data: Partial<InsertCustomLeadForm>): Promise<CustomLeadForm | undefined> {
    // Check for industry conflicts before updating (exclude current form from check)
    if (data.displayRules && data.displayRules.industry && Array.isArray(data.displayRules.industry)) {
      const conflictingIndustries = await this.checkIndustryConflicts(data.displayRules.industry, id);
      if (conflictingIndustries.length > 0) {
        throw new Error(`Templates already exist for the following industries: ${conflictingIndustries.join(', ')}. Only one template per industry is allowed.`);
      }
    }

    const [updatedForm] = await db
      .update(customLeadForms)
      .set({ 
        ...data, 
        updatedAt: new Date() 
      })
      .where(eq(customLeadForms.id, id))
      .returning();
    
    return updatedForm || undefined;
  }

  async deleteLeadForm(id: number): Promise<void> {
    // Delete related form submissions first
    await db
      .delete(customFormSubmissions)
      .where(eq(customFormSubmissions.formId, id));
      
    // Delete form fields
    await db
      .delete(customFormFields)
      .where(eq(customFormFields.formId, id));
      
    // Delete form sections
    await db
      .delete(customFormSections)
      .where(eq(customFormSections.formId, id));
      
    // Finally delete the form itself
    await db
      .delete(customLeadForms)
      .where(eq(customLeadForms.id, id));
  }

  // Form Sections CRUD Operations
  async getFormSections(formId: number): Promise<CustomFormSection[]> {
    return await db
      .select()
      .from(customFormSections)
      .where(eq(customFormSections.formId, formId))
      .orderBy(customFormSections.sortOrder);
  }

  async createFormSection(data: InsertCustomFormSection): Promise<CustomFormSection> {
    const [section] = await db
      .insert(customFormSections)
      .values(data)
      .returning();
    
    return section;
  }

  async updateFormSection(id: number, data: Partial<InsertCustomFormSection>): Promise<CustomFormSection | undefined> {
    const [updatedSection] = await db
      .update(customFormSections)
      .set(data)
      .where(eq(customFormSections.id, id))
      .returning();
    
    return updatedSection || undefined;
  }

  async deleteFormSection(id: number): Promise<void> {
    // Delete related form fields first
    await db
      .delete(customFormFields)
      .where(eq(customFormFields.sectionId, id));
      
    // Delete the section
    await db
      .delete(customFormSections)
      .where(eq(customFormSections.id, id));
  }

  // Form Fields CRUD Operations
  async getFormFields(formId: number, sectionId?: number): Promise<CustomFormField[]> {
    let query = db
      .select()
      .from(customFormFields)
      .where(eq(customFormFields.formId, formId));

    if (sectionId !== undefined) {
      query = query.where(
        and(
          eq(customFormFields.formId, formId),
          eq(customFormFields.sectionId, sectionId)
        )
      );
    }

    return await query.orderBy(customFormFields.sortOrder);
  }

  async createFormField(data: InsertCustomFormField): Promise<CustomFormField> {
    const [field] = await db
      .insert(customFormFields)
      .values(data)
      .returning();
    
    return field;
  }

  async updateFormField(id: number, data: Partial<InsertCustomFormField>): Promise<CustomFormField | undefined> {
    const [updatedField] = await db
      .update(customFormFields)
      .set(data)
      .where(eq(customFormFields.id, id))
      .returning();
    
    return updatedField || undefined;
  }

  async deleteFormField(id: number): Promise<boolean> {
    try {
      // First check if the field exists
      const [existingField] = await db
        .select()
        .from(customFormFields)
        .where(eq(customFormFields.id, id));
      
      if (!existingField) {
        return false; // Field doesn't exist
      }
      
      // Delete the field
      await db
        .delete(customFormFields)
        .where(eq(customFormFields.id, id));
      
      return true;
    } catch (error) {
      console.error('Delete field error:', error);
      return false;
    }
  }

  // Form Submissions Operations
  async getFormSubmissions(formId: number): Promise<CustomFormSubmission[]> {
    return await db
      .select()
      .from(customFormSubmissions)
      .where(eq(customFormSubmissions.formId, formId))
      .orderBy(desc(customFormSubmissions.createdAt));
  }

  async createFormSubmission(data: InsertCustomFormSubmission): Promise<CustomFormSubmission> {
    const [submission] = await db
      .insert(customFormSubmissions)
      .values(data)
      .returning();
    
    return submission;
  }

  async updateFormSubmissionStatus(id: number, status: string, notes?: string): Promise<void> {
    await db
      .update(customFormSubmissions)
      .set({ 
        status, 
        processingNotes: notes,
        updatedAt: new Date() 
      })
      .where(eq(customFormSubmissions.id, id));
  }

  // Utility Methods
  async getFormWithCompleteStructure(formId: number): Promise<any> {
    const form = await this.getLeadForm(formId);
    if (!form) return null;

    const sections = await this.getFormSections(formId);
    const sectionsWithFields = await Promise.all(
      sections.map(async (section) => ({
        ...section,
        fields: await this.getFormFields(formId, section.id),
      }))
    );

    return {
      ...form,
      sections: sectionsWithFields,
    };
  }

  async getFormStatistics(formId: number): Promise<any> {
    const submissions = await db
      .select()
      .from(customFormSubmissions)
      .where(eq(customFormSubmissions.formId, formId));

    const totalSubmissions = submissions.length;
    const lastSubmissionAt = submissions.length > 0 
      ? submissions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt
      : null;

    const statusCounts = submissions.reduce((acc, submission) => {
      acc[submission.status] = (acc[submission.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalSubmissions,
      lastSubmissionAt,
      statusCounts,
      conversionRate: totalSubmissions > 0 ? (statusCounts.processed || 0) / totalSubmissions : 0,
    };
  }

  // Get lead forms by industry
  async getLeadFormsByIndustry(industry: string): Promise<any[]> {
    try {
      // First, let's get all active forms and then filter by industry in JavaScript
      // This avoids the SQL parameter binding issue with JSONB operators
      const forms = await db
        .select()
        .from(customLeadForms)
        .where(eq(customLeadForms.isActive, true));
      
      // Filter forms that match the industry in their displayRules
      const matchingForms = forms.filter(form => {
        if (!form.displayRules || !form.displayRules.industry) {
          return false;
        }
        
        // Handle both string and array formats for industry
        const formIndustries = Array.isArray(form.displayRules.industry) 
          ? form.displayRules.industry 
          : [form.displayRules.industry];
        
        // Check if any form industry matches (case-insensitive, partial match)
        return formIndustries.some(formIndustry => 
          formIndustry.toLowerCase().includes(industry.toLowerCase()) ||
          industry.toLowerCase().includes(formIndustry.toLowerCase())
        );
      });
      
      console.log(`Found ${matchingForms.length} form(s) for industry "${industry}"`);
      return matchingForms;
    } catch (error) {
      console.error('Error getting forms by industry:', error);
      return [];
    }
  }

  // Check if any of the provided industries already have templates assigned
  async checkIndustryConflicts(industries: string[], excludeFormId?: number): Promise<string[]> {
    try {
      // Get all active forms with display rules
      let query = db
        .select()
        .from(customLeadForms)
        .where(eq(customLeadForms.isActive, true));
      
      // Exclude specific form if updating
      if (excludeFormId) {
        query = query.where(and(
          eq(customLeadForms.isActive, true),
          ne(customLeadForms.id, excludeFormId)
        ));
      }
      
      const existingForms = await query;
      
      const conflictingIndustries: string[] = [];
      
      for (const form of existingForms) {
        if (form.displayRules && form.displayRules.industry && Array.isArray(form.displayRules.industry)) {
          const existingIndustries = form.displayRules.industry;
          
          // Check for overlap
          const overlap = industries.filter(industry => existingIndustries.includes(industry));
          conflictingIndustries.push(...overlap);
        }
      }
      
      // Remove duplicates and return
      return [...new Set(conflictingIndustries)];
    } catch (error) {
      console.error('Error checking industry conflicts:', error);
      return [];
    }
  }

  // Get form structure with sections and fields
  async getFormStructure(formId: number): Promise<any> {
    try {
      console.log(`Getting form structure for formId: ${formId}`);
      
      // Get form details
      const form = await db
        .select()
        .from(customLeadForms)
        .where(eq(customLeadForms.id, formId))
        .limit(1);

      console.log(`Found form:`, form);

      if (!form.length) {
        throw new Error(`Form with ID ${formId} not found`);
      }

      // First test if we can query sections table at all
      console.log('Testing basic sections query...');
      let sections;
      try {
        const testSections = await db
          .select({
            id: customFormSections.id,
            name: customFormSections.name,
            formId: customFormSections.formId,
            description: customFormSections.description,
            sortOrder: customFormSections.sortOrder,
            isCollapsible: customFormSections.isCollapsible,
            isCollapsedByDefault: customFormSections.isCollapsedByDefault
          })
          .from(customFormSections)
          .where(eq(customFormSections.formId, formId))
          .orderBy(customFormSections.sortOrder);
        
        console.log('Basic sections query worked, found:', testSections.length);
        
        if (testSections.length === 0) {
          console.log('No sections found for form', formId);
          return {
            id: form[0].id,
            name: form[0].name,
            description: form[0].description,
            sections: [],
          };
        }
        
        sections = testSections;
      } catch (sectionError) {
        console.error('Error querying sections:', sectionError);
        throw sectionError;
      }
      
      console.log('Found sections:', sections);
      
      // For each section, get fields with their definitions
      const sectionsWithFields = [];
      
      for (const section of sections) {
        console.log(`Getting fields for section ${section.id}...`);
        
        const fields = await db
          .select({
            fieldId: customFormFields.id,
            fieldDefinitionId: customFormFields.fieldDefinitionId,
            isRequired: customFormFields.isRequired,
            placeholder: customFormFields.placeholder,
            helpText: customFormFields.helpText,
            width: customFormFields.width,
            fieldOrder: customFormFields.sortOrder,
            fieldName: customFieldDefinitions.name,
            label: customFieldDefinitions.label,
            fieldType: customFieldDefinitions.fieldType,
            defaultValue: customFieldDefinitions.defaultValue,
            validationRules: customFieldDefinitions.validationRules,
            formValidationRules: customFormFields.formValidationRules,
          })
          .from(customFormFields)
          .leftJoin(customFieldDefinitions, eq(customFormFields.fieldDefinitionId, customFieldDefinitions.id))
          .where(eq(customFormFields.sectionId, section.id))
          .orderBy(customFormFields.sortOrder);
        
        console.log(`Found ${fields.length} fields for section ${section.id}`);
        
        // Add section data with fields
        sectionsWithFields.push({
          section,
          fields
        });
      }

      // Convert to final structure
      const finalSections = sectionsWithFields.map(({ section, fields }) => ({
        id: section.id,
        name: section.name,
        description: section.description,
        sortOrder: section.sortOrder,
        isCollapsible: section.isCollapsible,
        isCollapsedByDefault: section.isCollapsedByDefault,
        fields: fields.map(field => ({
          id: field.fieldId,
          fieldDefinitionId: field.fieldDefinitionId,
          isRequired: field.isRequired,
          placeholder: field.placeholder,
          helpText: field.helpText,
          width: field.width,
          sortOrder: field.fieldOrder,
          fieldName: field.fieldName,
          label: field.label,
          fieldType: field.fieldType,
          defaultValue: field.defaultValue,
          validationRules: field.formValidationRules || field.validationRules,
        }))
      })).sort((a, b) => a.sortOrder - b.sortOrder);
      
      return {
        id: form[0].id,
        name: form[0].name,
        description: form[0].description,
        sections: finalSections,
      };
    } catch (error) {
      console.error('Error getting form structure:', error);
      throw error;
    }
  }
}

export const leadFormStorage = new LeadFormStorage();