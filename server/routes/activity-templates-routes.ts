import { Router } from 'express';
import { storage } from '../storage';
import { 
  insertActivityTemplateSchema, 
  updateActivityTemplateSchema,
  insertActivityTemplateActionSchema,
  updateActivityTemplateActionSchema
} from '../../shared/schema';
import { z } from 'zod';

const router = Router();

// Get all activity templates
router.get('/', async (req, res) => {
  try {
    const activeOnly = req.query.active === 'true';
    const templates = activeOnly 
      ? await storage.activityTemplates.getActiveActivityTemplates()
      : await storage.activityTemplates.getActivityTemplates();
    
    res.json(templates);
  } catch (error) {
    console.error('Error fetching activity templates:', error);
    res.status(500).json({ error: 'Failed to fetch activity templates' });
  }
});

// Get templates by activity type (ID or code)
router.get('/by-activity-type/:activityTypeIdentifier', async (req, res) => {
  try {
    const identifier = req.params.activityTypeIdentifier;
    let templates;
    
    // Check if identifier is a number (ID) or string (code)
    if (!isNaN(Number(identifier))) {
      const activityTypeId = parseInt(identifier);
      templates = await storage.activityTemplates.getTemplatesByActivityType(activityTypeId);
    } else {
      // It's a code, get template by activity type code
      templates = await storage.activityTemplates.getTemplatesByActivityTypeCode(identifier);
    }
    
    // For email templates, return the first (default) template if available
    if (identifier === 'EMAIL' && templates.length > 0) {
      res.json(templates[0]); // Return single template object
    } else {
      res.json(templates);
    }
  } catch (error) {
    console.error('Error fetching templates by activity type:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// Get default template for activity type (by ID or CODE)
router.get('/default/:activityTypeIdentifier', async (req, res) => {
  try {
    const identifier = req.params.activityTypeIdentifier;
    let template;
    
    // Check if identifier is a number (ID) or string (code)
    if (!isNaN(Number(identifier))) {
      const activityTypeId = parseInt(identifier);
      template = await storage.activityTemplates.getDefaultTemplate(activityTypeId);
    } else {
      // It's a code, get activity type first then get default template
      const activityTypes = await storage.activityTypes.getActivityTypes();
      const activityType = activityTypes.find(at => at.code === identifier);
      if (!activityType) {
        return res.status(400).json({ error: 'Invalid activity type code' });
      }
      template = await storage.activityTemplates.getDefaultTemplate(activityType.id);
    }
    
    if (!template) {
      return res.status(404).json({ error: 'No default template found for this activity type' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error fetching default template:', error);
    res.status(500).json({ error: 'Failed to fetch default template' });
  }
});

// Get activity template by ID
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const template = await storage.activityTemplates.getActivityTemplate(id);
    if (!template) {
      return res.status(404).json({ error: 'Activity template not found' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error fetching activity template:', error);
    res.status(500).json({ error: 'Failed to fetch activity template' });
  }
});

// Create activity template
router.post('/', async (req, res) => {
  try {
    const validation = insertActivityTemplateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.format() 
      });
    }

    const template = await storage.activityTemplates.createActivityTemplate(validation.data);
    res.status(201).json(template);
  } catch (error) {
    console.error('Error creating activity template:', error);
    res.status(500).json({ error: 'Failed to create activity template' });
  }
});

// Update activity template
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const validation = updateActivityTemplateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.format() 
      });
    }

    const template = await storage.activityTemplates.updateActivityTemplate(id, validation.data);
    if (!template) {
      return res.status(404).json({ error: 'Activity template not found' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error updating activity template:', error);
    res.status(500).json({ error: 'Failed to update activity template' });
  }
});

// Toggle activity template status
router.patch('/:id/toggle-status', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    // Get current template
    const template = await storage.activityTemplates.getActivityTemplate(id);
    if (!template) {
      return res.status(404).json({ error: 'Activity template not found' });
    }

    // Toggle the status
    const updatedTemplate = await storage.activityTemplates.updateActivityTemplate(id, {
      isActive: !template.isActive
    });
    
    res.status(200).json({ 
      message: `Template ${template.isActive ? 'deactivated' : 'activated'} successfully`,
      template: updatedTemplate
    });
  } catch (error) {
    console.error('Error toggling template status:', error);
    res.status(500).json({ 
      error: 'Failed to toggle template status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Toggle default status
router.patch('/:id/toggle-default', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    // Get current template
    const template = await storage.activityTemplates.getActivityTemplate(id);
    if (!template) {
      return res.status(404).json({ error: 'Activity template not found' });
    }

    // Toggle the default status
    const updatedTemplate = await storage.activityTemplates.updateActivityTemplate(id, {
      isDefault: !template.isDefault
    });
    
    res.status(200).json({ 
      message: `Template ${template.isDefault ? 'removed as default' : 'set as default'} successfully`,
      template: updatedTemplate
    });
  } catch (error) {
    console.error('Error toggling default status:', error);
    if (error instanceof Error && error.message.includes('Cannot remove default status')) {
      res.status(400).json({ error: error.message });
    } else {
      res.status(500).json({ 
        error: 'Failed to toggle default status',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
});

// Fix data integrity for default templates
router.post('/fix-defaults', async (req, res) => {
  try {
    await storage.activityTemplates.fixDefaultTemplates();
    res.json({ message: 'Default templates fixed successfully' });
  } catch (error) {
    console.error('Error fixing default templates:', error);
    res.status(500).json({ error: 'Failed to fix default templates' });
  }
});

// Hard delete activity template from database
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    // Get template details before deletion for verification
    const template = await storage.activityTemplates.getActivityTemplate(id);
    if (!template) {
      return res.status(404).json({ error: 'Activity template not found' });
    }

    // Perform hard delete - permanently removes from database
    const success = await storage.activityTemplates.hardDeleteActivityTemplate(id);
    if (!success) {
      return res.status(500).json({ error: 'Failed to delete activity template from database' });
    }

    res.json({ 
      message: 'Activity template permanently deleted from database',
      deletedTemplate: template.name
    });
  } catch (error) {
    console.error('Error permanently deleting activity template:', error);
    res.status(500).json({ error: 'Failed to permanently delete activity template' });
  }
});

// Get activity template statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await storage.activityTemplates.getActivityTemplateStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching activity template stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// ===============================
// Activity Template Actions Routes
// ===============================

// Get template with actions
router.get('/:id/complete', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    if (isNaN(templateId)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const template = await storage.activityTemplates.getTemplateWithActions(templateId);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error fetching template with actions:', error);
    res.status(500).json({ error: 'Failed to fetch template' });
  }
});

// Get template actions
router.get('/:id/actions', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    if (isNaN(templateId)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const actions = await storage.activityTemplates.getTemplateActions(templateId);
    res.json(actions);
  } catch (error) {
    console.error('Error fetching template actions:', error);
    res.status(500).json({ error: 'Failed to fetch template actions' });
  }
});

// Get template with actions for enhanced execution
router.get('/:id/with-actions', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    if (isNaN(templateId)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }
    
    const templateWithActions = await storage.activityTemplates.getTemplateWithActions(templateId);
    
    if (!templateWithActions) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    res.json(templateWithActions);
  } catch (error) {
    console.error('Error fetching template with actions:', error);
    res.status(500).json({ error: 'Failed to fetch template with actions' });
  }
});

// Create template action
router.post('/:id/actions', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    if (isNaN(templateId)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const validatedData = insertActivityTemplateActionSchema.parse({
      ...req.body,
      templateId
    });

    const action = await storage.activityTemplates.createTemplateAction(validatedData);
    res.status(201).json(action);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    console.error('Error creating template action:', error);
    res.status(500).json({ error: 'Failed to create template action' });
  }
});

// Update template action
router.put('/actions/:actionId', async (req, res) => {
  try {
    const actionId = parseInt(req.params.actionId);
    if (isNaN(actionId)) {
      return res.status(400).json({ error: 'Invalid action ID' });
    }

    const validatedData = updateActivityTemplateActionSchema.parse(req.body);
    const action = await storage.activityTemplates.updateTemplateAction(actionId, validatedData);
    
    res.json(action);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    console.error('Error updating template action:', error);
    res.status(500).json({ error: 'Failed to update template action' });
  }
});

// Delete template action
router.delete('/actions/:actionId', async (req, res) => {
  try {
    const actionId = parseInt(req.params.actionId);
    if (isNaN(actionId)) {
      return res.status(400).json({ error: 'Invalid action ID' });
    }

    const success = await storage.activityTemplates.deleteTemplateAction(actionId);
    if (!success) {
      return res.status(404).json({ error: 'Action not found' });
    }

    res.json({ success: true, message: 'Action deleted successfully' });
  } catch (error) {
    console.error('Error deleting template action:', error);
    res.status(500).json({ error: 'Failed to delete template action' });
  }
});

// Reorder template actions
router.put('/:id/actions/reorder', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    if (isNaN(templateId)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const { actionIds } = req.body;
    if (!Array.isArray(actionIds)) {
      return res.status(400).json({ error: 'actionIds must be an array' });
    }

    const success = await storage.activityTemplates.reorderTemplateActions(templateId, actionIds);
    if (!success) {
      return res.status(500).json({ error: 'Failed to reorder actions' });
    }

    res.json({ success: true, message: 'Actions reordered successfully' });
  } catch (error) {
    console.error('Error reordering template actions:', error);
    res.status(500).json({ error: 'Failed to reorder template actions' });
  }
});

// Get templates for progression setup
router.get('/for-progression/:activityTypeId', async (req, res) => {
  try {
    const activityTypeId = parseInt(req.params.activityTypeId);
    if (isNaN(activityTypeId)) {
      return res.status(400).json({ error: 'Invalid activity type ID' });
    }

    const templates = await storage.activityTemplates.getAvailableTemplatesForProgression(activityTypeId);
    res.json(templates);
  } catch (error) {
    console.error('Error fetching templates for progression:', error);
    res.status(500).json({ error: 'Failed to fetch templates for progression' });
  }
});

// Get template total points
router.get('/:id/points', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    if (isNaN(templateId)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const points = await storage.activityTemplates.getTemplateTotalPoints(templateId);
    res.json(points);
  } catch (error) {
    console.error('Error fetching template points:', error);
    res.status(500).json({ error: 'Failed to fetch template points' });
  }
});

export default router;