import { Request, Response, Router } from "express";
import { z } from "zod";
import { EmailTemplateStorage } from "../storage/storage-email-templates";
import { authenticateToken } from "../utils/auth";
import {
  insertEmailTemplateSchema,
  updateEmailTemplateSchema,
  insertEmailTemplateCategorySchema,
  updateEmailTemplateCategorySchema
} from "../../shared/schema.js";

const router = Router();
const emailTemplateStorage = new EmailTemplateStorage();

// Helper function to get user info from request (assuming auth middleware)
const getUserInfo = (req: Request) => {
  const user = (req as any).user;
  return {
    userId: user?.id,
    isAdmin: user?.role === 'admin'
  };
};

// Email Template Category Routes

// GET /api/email-templates/categories - Get all categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await emailTemplateStorage.getEmailTemplateCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching email template categories:', error);
    res.status(500).json({ error: 'Failed to fetch email template categories' });
  }
});

// GET /api/email-templates/categories/:id - Get category by ID
router.get('/categories/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const category = await emailTemplateStorage.getEmailTemplateCategory(id);
    if (!category) {
      return res.status(404).json({ error: 'Email template category not found' });
    }

    res.json(category);
  } catch (error) {
    console.error('Error fetching email template category:', error);
    res.status(500).json({ error: 'Failed to fetch email template category' });
  }
});

// POST /api/email-templates/categories - Create new category
router.post('/categories', authenticateToken, async (req, res) => {
  try {
    const { userId } = getUserInfo(req);
    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    const validation = insertEmailTemplateCategorySchema.safeParse({
      ...req.body,
      createdBy: userId
    });
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const category = await emailTemplateStorage.createEmailTemplateCategory(validation.data);
    res.status(201).json(category);
  } catch (error) {
    console.error('Error creating email template category:', error);
    res.status(500).json({ error: 'Failed to create email template category' });
  }
});

// PUT /api/email-templates/categories/:id - Update category
router.put('/categories/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const validation = updateEmailTemplateCategorySchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const category = await emailTemplateStorage.updateEmailTemplateCategory(id, validation.data);
    if (!category) {
      return res.status(404).json({ error: 'Email template category not found' });
    }

    res.json(category);
  } catch (error) {
    console.error('Error updating email template category:', error);
    res.status(500).json({ error: 'Failed to update email template category' });
  }
});

// DELETE /api/email-templates/categories/:id - Delete category
router.delete('/categories/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const success = await emailTemplateStorage.deleteEmailTemplateCategory(id);
    if (!success) {
      return res.status(404).json({ error: 'Email template category not found' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting email template category:', error);
    res.status(500).json({ error: 'Failed to delete email template category' });
  }
});

// Email Template Routes

// GET /api/email-templates - Get all templates with optional search
router.get('/', async (req, res) => {
  try {
    const { userId, isAdmin } = getUserInfo(req);
    const { search, category } = req.query;

    let templates;
    
    if (search && typeof search === 'string') {
      templates = await emailTemplateStorage.searchEmailTemplates(search, userId, isAdmin);
    } else if (category && typeof category === 'string') {
      const categoryId = parseInt(category);
      if (!isNaN(categoryId)) {
        templates = await emailTemplateStorage.getEmailTemplatesByCategory(categoryId, userId, isAdmin);
      } else {
        templates = await emailTemplateStorage.getEmailTemplates(userId, isAdmin);
      }
    } else {
      templates = await emailTemplateStorage.getEmailTemplates(userId, isAdmin);
    }
    
    res.json(templates);
  } catch (error) {
    console.error('Error fetching email templates:', error);
    res.status(500).json({ error: 'Failed to fetch email templates' });
  }
});

// GET /api/email-templates/stats - Get template statistics
router.get('/stats', async (req, res) => {
  try {
    const { userId, isAdmin } = getUserInfo(req);
    const stats = await emailTemplateStorage.getEmailTemplateStats(userId, isAdmin);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching email template stats:', error);
    res.status(500).json({ error: 'Failed to fetch email template statistics' });
  }
});

// GET /api/email-templates/available-fields - Get available fields for dynamic templates
router.get('/available-fields', async (req, res) => {
  try {
    const availableFields = await emailTemplateStorage.getAvailableFields();
    res.json(availableFields);
  } catch (error) {
    console.error('Error fetching available fields:', error);
    res.status(500).json({ error: 'Failed to fetch available fields' });
  }
});

// GET /api/email-templates/:id - Get template by ID
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const { userId, isAdmin } = getUserInfo(req);
    const template = await emailTemplateStorage.getEmailTemplate(id, userId, isAdmin);
    if (!template) {
      return res.status(404).json({ error: 'Email template not found or access denied' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error fetching email template:', error);
    res.status(500).json({ error: 'Failed to fetch email template' });
  }
});

// POST /api/email-templates - Create new template
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { userId } = getUserInfo(req);
    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    const validation = insertEmailTemplateSchema.safeParse({
      ...req.body,
      createdBy: userId
    });
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const template = await emailTemplateStorage.createEmailTemplate(validation.data);
    res.status(201).json(template);
  } catch (error) {
    console.error('Error creating email template:', error);
    res.status(500).json({ error: 'Failed to create email template' });
  }
});

// PUT /api/email-templates/:id - Update template
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const { userId, isAdmin } = getUserInfo(req);
    
    // Check if user has permission to edit this template
    const existingTemplate = await emailTemplateStorage.getEmailTemplate(id, userId, isAdmin);
    if (!existingTemplate) {
      return res.status(404).json({ error: 'Email template not found or access denied' });
    }
    
    // Only admin or template creator can edit
    if (!isAdmin && existingTemplate.createdBy !== userId) {
      return res.status(403).json({ error: 'Access denied: You can only edit your own templates' });
    }

    const validation = updateEmailTemplateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const template = await emailTemplateStorage.updateEmailTemplate(id, validation.data, userId);
    if (!template) {
      return res.status(404).json({ error: 'Email template not found' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error updating email template:', error);
    res.status(500).json({ error: 'Failed to update email template' });
  }
});

// DELETE /api/email-templates/:id - Delete template
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid template ID' });
    }

    const { userId, isAdmin } = getUserInfo(req);
    
    // Check if user has permission to delete this template
    const existingTemplate = await emailTemplateStorage.getEmailTemplate(id, userId, isAdmin);
    if (!existingTemplate) {
      return res.status(404).json({ error: 'Email template not found or access denied' });
    }
    
    // Only admin or template creator can delete
    if (!isAdmin && existingTemplate.createdBy !== userId) {
      return res.status(403).json({ error: 'Access denied: You can only delete your own templates' });
    }

    const success = await emailTemplateStorage.deleteEmailTemplate(id);
    if (!success) {
      return res.status(404).json({ error: 'Email template not found' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting email template:', error);
    res.status(500).json({ error: 'Failed to delete email template' });
  }
});

export default router;