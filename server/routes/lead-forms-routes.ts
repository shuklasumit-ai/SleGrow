import { Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../storage';

// Validation schemas
const updateSectionSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  isCollapsible: z.boolean().optional(),
  isCollapsedByDefault: z.boolean().optional(),
  sortOrder: z.number().optional(),
});

const createFieldSchema = z.object({
  formId: z.number(),
  sectionId: z.number().optional().nullable(),
  fieldDefinitionId: z.number().optional(),
  isRequired: z.boolean().default(false),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  width: z.enum(['full', 'half', 'third']).default('full'),
  sortOrder: z.number(),
  isVisible: z.boolean().default(true),
  formValidationRules: z.record(z.any()).optional(),
});

export const leadFormsRoutes = {
  // Get lead forms by industry
  async getLeadFormsByIndustry(req: Request, res: Response) {
    try {
      const industry = req.params.industry;
      if (!industry) {
        return res.status(400).json({ error: 'Industry parameter is required' });
      }

      const forms = await storage.getLeadFormsByIndustry(industry);
      res.json(forms);
    } catch (error) {
      console.error('Get forms by industry error:', error);
      res.status(500).json({ error: 'Failed to fetch forms by industry' });
    }
  },

  // Get form structure with sections and fields
  async getFormStructure(req: Request, res: Response) {
    try {
      console.log('getFormStructure route called with params:', req.params);
      const formId = parseInt(req.params.formId);
      console.log('Parsed formId:', formId);
      
      if (isNaN(formId)) {
        return res.status(400).json({ error: 'Invalid form ID' });
      }

      console.log('Calling storage.getFormStructure...');
      const structure = await storage.getFormStructure(formId);
      console.log('Got structure:', structure);
      res.json(structure);
    } catch (error) {
      console.error('Get form structure error:', error);
      res.status(500).json({ error: 'Failed to fetch form structure' });
    }
  },

  // Update form section
  async updateFormSection(req: Request, res: Response) {
    try {
      const sectionId = parseInt(req.params.sectionId);
      if (isNaN(sectionId)) {
        return res.status(400).json({ error: 'Invalid section ID' });
      }

      const validatedData = updateSectionSchema.parse(req.body);
      const section = await storage.updateFormSection(sectionId, validatedData);
      
      if (!section) {
        return res.status(404).json({ error: 'Section not found' });
      }

      res.json(section);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid section data', details: error.errors });
      }
      console.error('Update section error:', error);
      res.status(500).json({ error: 'Failed to update section' });
    }
  },

  // Delete form section
  async deleteFormSection(req: Request, res: Response) {
    try {
      const sectionId = parseInt(req.params.sectionId);
      if (isNaN(sectionId)) {
        return res.status(400).json({ error: 'Invalid section ID' });
      }

      const success = await storage.deleteFormSection(sectionId);
      
      if (!success) {
        return res.status(404).json({ error: 'Section not found' });
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Delete section error:', error);
      res.status(500).json({ error: 'Failed to delete section' });
    }
  },

  // Create form field
  async createFormField(req: Request, res: Response) {
    try {
      const validatedData = createFieldSchema.parse(req.body);
      const field = await storage.createFormField(validatedData);
      res.status(201).json(field);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid field data', details: error.errors });
      }
      console.error('Create field error:', error);
      res.status(500).json({ error: 'Failed to create field' });
    }
  },

  // Update form field
  async updateFormField(req: Request, res: Response) {
    try {
      const fieldId = parseInt(req.params.fieldId);
      if (isNaN(fieldId)) {
        return res.status(400).json({ error: 'Invalid field ID' });
      }

      const validatedData = createFieldSchema.partial().parse(req.body);
      const field = await storage.updateFormField(fieldId, validatedData);
      
      if (!field) {
        return res.status(404).json({ error: 'Field not found' });
      }

      res.json(field);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid field data', details: error.errors });
      }
      console.error('Update field error:', error);
      res.status(500).json({ error: 'Failed to update field' });
    }
  },

  // Delete form field
  async deleteFormField(req: Request, res: Response) {
    try {
      const fieldId = parseInt(req.params.fieldId);
      if (isNaN(fieldId)) {
        return res.status(400).json({ error: 'Invalid field ID' });
      }

      const success = await storage.deleteFormField(fieldId);
      
      if (!success) {
        return res.status(404).json({ error: 'Field not found' });
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Delete field error:', error);
      res.status(500).json({ error: 'Failed to delete field' });
    }
  },
};