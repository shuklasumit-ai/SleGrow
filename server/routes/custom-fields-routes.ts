import { Request, Response } from 'express';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { CustomFieldStorage } from '../storage/storage-custom-fields';
import { 
  insertFieldGroupSchema, 
  insertCustomFieldDefinitionSchema, 
  insertLeadCustomValueSchema 
} from '../../shared/schema.js';

const customFieldStorage = new CustomFieldStorage();

// Validation schemas for request bodies
const createFieldGroupSchema = insertFieldGroupSchema.extend({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  sortOrder: z.number().int().min(0).default(0),
});

const updateFieldGroupSchema = createFieldGroupSchema.partial();

const fieldTypeSchema = z.enum([
  'text', 'email', 'phone', 'number', 'currency', 
  'date', 'boolean', 'dropdown', 'multiselect', 'textarea'
]);

const createCustomFieldSchema = insertCustomFieldDefinitionSchema.extend({
  name: z.string().min(1).max(100).regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, 'Field name must be alphanumeric with underscores'),
  label: z.string().min(1).max(200),
  description: z.string().optional(),
  fieldType: fieldTypeSchema,
  validationRules: z.record(z.any()).optional(),
  defaultValue: z.string().optional(),
  isRequired: z.boolean().default(false),
  isSearchable: z.boolean().default(true),
  isFilterable: z.boolean().default(true),
  fieldGroupId: z.number().int().positive().optional(),
  sortOrder: z.number().int().min(0).default(0),
});

const updateCustomFieldSchema = createCustomFieldSchema.partial();

export const customFieldRoutes = {
  // Field Groups Routes
  async getFieldGroups(req: Request, res: Response) {
    try {
      const groups = await customFieldStorage.getFieldGroups();
      res.json(groups);
    } catch (error) {
      console.error('Get field groups error:', error);
      res.status(500).json({ error: 'Failed to fetch field groups' });
    }
  },

  async getFieldGroup(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid field group ID' });
      }

      const group = await customFieldStorage.getFieldGroup(id);
      if (!group) {
        return res.status(404).json({ error: 'Field group not found' });
      }

      res.json(group);
    } catch (error) {
      console.error('Get field group error:', error);
      res.status(500).json({ error: 'Failed to fetch field group' });
    }
  },

  async createFieldGroup(req: Request, res: Response) {
    try {
      const validatedData = createFieldGroupSchema.parse(req.body);
      const group = await customFieldStorage.createFieldGroup(validatedData);
      res.status(201).json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid field group data', details: error.errors });
      }
      console.error('Create field group error:', error);
      res.status(500).json({ error: 'Failed to create field group' });
    }
  },

  async updateFieldGroup(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid field group ID' });
      }

      const validatedData = updateFieldGroupSchema.parse(req.body);
      const group = await customFieldStorage.updateFieldGroup(id, validatedData);
      
      if (!group) {
        return res.status(404).json({ error: 'Field group not found' });
      }

      res.json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid field group data', details: error.errors });
      }
      console.error('Update field group error:', error);
      res.status(500).json({ error: 'Failed to update field group' });
    }
  },

  async deleteFieldGroup(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid field group ID' });
      }

      const success = await customFieldStorage.deleteFieldGroup(id);
      if (!success) {
        return res.status(404).json({ error: 'Field group not found' });
      }

      res.json({ success: true, message: 'Field group deleted successfully' });
    } catch (error) {
      console.error('Delete field group error:', error);
      res.status(500).json({ error: 'Failed to delete field group' });
    }
  },

  // Custom Field Definitions Routes
  async getCustomFields(req: Request, res: Response) {
    try {
      const groupId = req.query.groupId ? parseInt(req.query.groupId as string) : undefined;
      const fields = await customFieldStorage.getCustomFieldDefinitions(groupId);
      res.json(fields);
    } catch (error) {
      console.error('Get custom fields error:', error);
      res.status(500).json({ error: 'Failed to fetch custom fields' });
    }
  },

  async getCustomField(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid custom field ID' });
      }

      const field = await customFieldStorage.getCustomFieldDefinition(id);
      if (!field) {
        return res.status(404).json({ error: 'Custom field not found' });
      }

      res.json(field);
    } catch (error) {
      console.error('Get custom field error:', error);
      res.status(500).json({ error: 'Failed to fetch custom field' });
    }
  },

  async createCustomField(req: Request, res: Response) {
    try {
      const validatedData = createCustomFieldSchema.parse(req.body);
      
      // Validate field name uniqueness
      const isNameAvailable = await customFieldStorage.validateFieldName(validatedData.name);
      if (!isNameAvailable) {
        return res.status(400).json({ error: 'Field name already exists' });
      }

      const field = await customFieldStorage.createCustomFieldDefinition(validatedData);
      res.status(201).json(field);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid custom field data', details: error.errors });
      }
      console.error('Create custom field error:', error);
      res.status(500).json({ error: 'Failed to create custom field' });
    }
  },

  async updateCustomField(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid custom field ID' });
      }

      const validatedData = updateCustomFieldSchema.parse(req.body);
      
      // Validate field name uniqueness if name is being changed
      if (validatedData.name) {
        const isNameAvailable = await customFieldStorage.validateFieldName(validatedData.name, id);
        if (!isNameAvailable) {
          return res.status(400).json({ error: 'Field name already exists' });
        }
      }

      const field = await customFieldStorage.updateCustomFieldDefinition(id, validatedData);
      
      if (!field) {
        return res.status(404).json({ error: 'Custom field not found' });
      }

      res.json(field);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid custom field data', details: error.errors });
      }
      console.error('Update custom field error:', error);
      res.status(500).json({ error: 'Failed to update custom field' });
    }
  },

  async deleteCustomField(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid custom field ID' });
      }

      const success = await customFieldStorage.deleteCustomFieldDefinition(id);
      if (!success) {
        return res.status(404).json({ error: 'Custom field not found' });
      }

      res.json({ success: true, message: 'Custom field deleted successfully' });
    } catch (error) {
      console.error('Delete custom field error:', error);
      res.status(500).json({ error: 'Failed to delete custom field' });
    }
  },

  // Field Statistics and Analytics
  async getFieldStats(req: Request, res: Response) {
    try {
      const stats = await customFieldStorage.getFieldUsageStats();
      res.json(stats);
    } catch (error) {
      console.error('Get field stats error:', error);
      res.status(500).json({ error: 'Failed to fetch field statistics' });
    }
  },

  // Field Search
  async searchCustomFields(req: Request, res: Response) {
    try {
      const { q } = req.query;
      if (!q || typeof q !== 'string' || q.trim().length < 2) {
        return res.status(400).json({ error: 'Search query must be at least 2 characters' });
      }

      const fields = await customFieldStorage.searchCustomFields(q.trim());
      res.json(fields);
    } catch (error) {
      console.error('Search custom fields error:', error);
      res.status(500).json({ error: 'Failed to search custom fields' });
    }
  },

  // Field validation helpers
  async validateFieldName(req: Request, res: Response) {
    try {
      const { name } = req.query;
      const excludeId = req.query.excludeId ? parseInt(req.query.excludeId as string) : undefined;

      if (!name || typeof name !== 'string') {
        return res.status(400).json({ error: 'Field name is required' });
      }

      const isAvailable = await customFieldStorage.validateFieldName(name, excludeId);
      res.json({ available: isAvailable });
    } catch (error) {
      console.error('Validate field name error:', error);
      res.status(500).json({ error: 'Failed to validate field name' });
    }
  },

  // Get custom fields for leads, optionally filtered by industry
  async getLeadCustomFields(req: Request, res: Response) {
    try {
      const industryId = req.query.industry_id ? parseInt(req.query.industry_id as string) : undefined;
      
      console.log(`DEBUG: Getting lead custom fields for industry ID: ${industryId}`);
      
      let activeFields = [];
      
      if (industryId) {
        console.log(`DEBUG: Looking up industry-specific custom fields...`);
        
        // Get all custom field definitions first
        const allFields = await customFieldStorage.getCustomFieldDefinitions();
        console.log(`DEBUG: Total available custom field definitions: ${allFields.length}`);
        
        try {
          // Get industries using storage
          const { Storage } = await import('../storage/index');
          const storage = new Storage();
          const industries = await storage.industries.getAllIndustries();
          const selectedIndustry = industries.find(ind => ind.id === industryId);
          
          if (selectedIndustry) {
            console.log(`DEBUG: Found industry: ${selectedIndustry.name}`);
            
            // For Manufacturing industry, return only fields that are actually in the Manufacturing form
            if (selectedIndustry.name === 'Manufacturing') {
              console.log(`DEBUG: Filtering fields for Manufacturing industry`);
              // Return only the actual Manufacturing form fields: company_size, lead_score, preferred_contact_method, budget_range
              activeFields = allFields.filter(field => 
                field.isActive && 
                ['company_size', 'lead_score', 'preferred_contact_method', 'budget_range'].includes(field.name)
              );
              console.log(`DEBUG: Manufacturing form-specific fields found: ${activeFields.length}`);
              console.log(`DEBUG: Manufacturing field names:`, activeFields.map(f => f.name));
            } else {
              // For other industries, return all active fields
              console.log(`DEBUG: Returning all active fields for ${selectedIndustry.name}`);
              activeFields = allFields.filter(field => field.isActive);
            }
          } else {
            console.log(`DEBUG: Industry ${industryId} not found, returning all active fields`);
            activeFields = allFields.filter(field => field.isActive);
          }
        } catch (error) {
          console.error('DEBUG: Error in industry lookup:', error);
          // Fallback to all active fields
          activeFields = allFields.filter(field => field.isActive);
        }
      } else {
        console.log(`DEBUG: No industry filter, returning all active custom fields`);
        const allFields = await customFieldStorage.getCustomFieldDefinitions();
        activeFields = allFields.filter(field => field.isActive);
      }
      
      console.log(`DEBUG: Final result: ${activeFields.length} fields`);
      console.log(`DEBUG: Field names:`, activeFields.map(f => f.name));
      
      // Add field group information
      const fieldsWithGroups = await Promise.all(activeFields.map(async (field) => {
        if (field.fieldGroupId) {
          const group = await customFieldStorage.getFieldGroup(field.fieldGroupId);
          return {
            ...field,
            field_group_name: group?.name || 'Ungrouped'
          };
        }
        return {
          ...field,
          field_group_name: 'Ungrouped'
        };
      }));

      res.json(fieldsWithGroups);
    } catch (error) {
      console.error('DEBUG: Get lead custom fields error:', error);
      res.status(500).json({ error: 'Failed to fetch lead custom fields' });
    }
  }
};