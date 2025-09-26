import express from 'express';
import { storage } from '../storage/index';
import { z } from 'zod';
import { 
  insertProposalTemplateSchema, 
  updateProposalTemplateSchema,
  insertProposalComponentSchema,
  updateProposalComponentSchema,
  insertProposalSchema,
  updateProposalSchema,
  insertProposalComponentInstanceSchema,
  updateProposalComponentInstanceSchema,
  insertProposalActivityLogSchema
} from '@shared/schema';

const router = express.Router();

// =================================
// PROPOSAL TEMPLATE ROUTES
// =================================

/**
 * @swagger
 * /api/proposals/templates:
 *   get:
 *     tags: [Proposal Templates]
 *     summary: Get all proposal templates
 *     description: Retrieve all proposal templates with optional filtering
 *     parameters:
 *       - in: query
 *         name: industry
 *         schema:
 *           type: string
 *         description: Filter by industry
 *       - in: query
 *         name: templateType
 *         schema:
 *           type: string
 *           enum: [standard, technical, creative, financial]
 *         description: Filter by template type
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: string
 *           enum: [true, false, all]
 *           default: true
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: List of proposal templates
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ProposalTemplate'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get proposal template statistics
router.get('/templates/statistics', async (req, res) => {
  try {
    const stats = await storage.proposalTemplates.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching proposal template statistics:', error);
    res.status(500).json({ message: 'Failed to fetch template statistics' });
  }
});

router.get('/templates', async (req, res) => {
  try {
    const { industry, templateType, isActive = 'true' } = req.query;
    
    const filters: any = {};
    if (industry) filters.industry = industry as string;
    if (templateType) filters.templateType = templateType as string;
    if (isActive !== 'all') filters.isActive = isActive === 'true';

    const templates = await storage.proposalTemplates.getAll(filters);
    res.json(templates);
  } catch (error) {
    console.error('Error fetching proposal templates:', error);
    res.status(500).json({ message: 'Failed to fetch proposal templates' });
  }
});

// Get proposal template by ID
router.get('/templates/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid template ID' });
    }

    const template = await storage.proposalTemplates.getById(id);
    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json(template);
  } catch (error) {
    console.error('Error fetching proposal template:', error);
    res.status(500).json({ message: 'Failed to fetch proposal template' });
  }
});

/**
 * @swagger
 * /api/proposals/templates:
 *   post:
 *     tags: [Proposal Templates]
 *     summary: Create new proposal template
 *     description: Create a new proposal template with styling configuration
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, templateType, industry]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Standard Business Proposal"
 *               description:
 *                 type: string
 *                 example: "A comprehensive business proposal template"
 *               templateType:
 *                 type: string
 *                 enum: [standard, technical, creative, financial]
 *                 example: "standard"
 *               industry:
 *                 type: string
 *                 example: "technology"
 *               stylingConfig:
 *                 type: object
 *                 properties:
 *                   primaryColor:
 *                     type: string
 *                     example: "#2563eb"
 *                   secondaryColor:
 *                     type: string
 *                     example: "#64748b"
 *                   fontFamily:
 *                     type: string
 *                     example: "Inter"
 *                   fontSize:
 *                     type: string
 *                     example: "14px"
 *     responses:
 *       201:
 *         description: Template created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProposalTemplate'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/templates', async (req, res) => {
  try {
    const validatedData = insertProposalTemplateSchema.parse({
      ...req.body,
      createdBy: 1 // Default to user ID 1 for testing
    });

    const template = await storage.proposalTemplates.create(validatedData);
    
    // Note: Template creation doesn't require proposal-specific activity logging

    res.status(201).json(template);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    console.error('Error creating proposal template:', error);
    res.status(500).json({ message: 'Failed to create proposal template' });
  }
});

// Update proposal template
router.put('/templates/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid template ID' });
    }

    const validatedData = updateProposalTemplateSchema.parse(req.body);
    const template = await storage.proposalTemplates.update(id, validatedData);

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json(template);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    console.error('Error updating proposal template:', error);
    res.status(500).json({ message: 'Failed to update proposal template' });
  }
});

// Delete proposal template
router.delete('/templates/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid template ID' });
    }

    const success = await storage.proposalTemplates.delete(id);
    if (!success) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    console.error('Error deleting proposal template:', error);
    res.status(500).json({ message: 'Failed to delete proposal template' });
  }
});

// =================================
// PROPOSAL COMPONENT ROUTES
// =================================

// Get components for a template (returns grid sections count, not separate components)
router.get('/templates/:templateId/components', async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);
    if (isNaN(templateId)) {
      return res.status(400).json({ message: 'Invalid template ID' });
    }

    // Get the template and return its gridSections as components
    const template = await storage.proposalTemplates.getById(templateId);
    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Convert gridSections to component format for compatibility
    const components = (template.gridSections || []).map((section, index) => ({
      id: section.id || index,
      type: section.type,
      content: section.content,
      style: section.style,
      templateId: templateId
    }));

    res.json(components);
  } catch (error) {
    console.error('Error fetching proposal components:', error);
    res.status(500).json({ message: 'Failed to fetch proposal components' });
  }
});

// Create new proposal component
router.post('/templates/:templateId/components', async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);
    if (isNaN(templateId)) {
      return res.status(400).json({ message: 'Invalid template ID' });
    }

    const validatedData = insertProposalComponentSchema.parse({
      ...req.body,
      templateId
    });

    const component = await storage.proposalComponents.create(validatedData);
    res.status(201).json(component);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    console.error('Error creating proposal component:', error);
    res.status(500).json({ message: 'Failed to create proposal component' });
  }
});

// Update proposal component
router.put('/components/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid component ID' });
    }

    const validatedData = updateProposalComponentSchema.parse(req.body);
    const component = await storage.proposalComponents.update(id, validatedData);

    if (!component) {
      return res.status(404).json({ message: 'Component not found' });
    }

    res.json(component);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    console.error('Error updating proposal component:', error);
    res.status(500).json({ message: 'Failed to update proposal component' });
  }
});

// Delete proposal component
router.delete('/components/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid component ID' });
    }

    const success = await storage.proposalComponents.delete(id);
    if (!success) {
      return res.status(404).json({ message: 'Component not found' });
    }

    res.json({ message: 'Component deleted successfully' });
  } catch (error) {
    console.error('Error deleting proposal component:', error);
    res.status(500).json({ message: 'Failed to delete proposal component' });
  }
});

// =================================
// PROPOSAL ROUTES
// =================================

// Get leads for proposal creation
router.get('/leads-for-proposals', async (req, res) => {
  try {
    const leads = await storage.proposals.getLeadsForProposals();
    res.json(leads);
  } catch (error) {
    console.error('Error fetching leads for proposals:', error);
    res.status(500).json({ message: 'Failed to fetch leads for proposals' });
  }
});

// Check proposal organization for a lead
router.get('/organization/:leadId', async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    if (isNaN(leadId)) {
      return res.status(400).json({ message: 'Invalid lead ID' });
    }

    const organization = await storage.proposals.getProposalOrganization(leadId);
    res.json(organization);
  } catch (error) {
    console.error('Error checking proposal organization:', error);
    res.status(500).json({ message: 'Failed to check proposal organization' });
  }
});

// Save proposal organization
router.post('/organize', async (req, res) => {
  try {
    const { leadId, components } = req.body;
    
    if (!leadId || !components) {
      return res.status(400).json({ message: 'Lead ID and components are required' });
    }

    const organization = await storage.proposals.saveProposalOrganization(leadId, components);
    res.status(201).json(organization);
  } catch (error) {
    console.error('Error saving proposal organization:', error);
    res.status(500).json({ message: 'Failed to save proposal organization' });
  }
});

// Create proposal version
router.post('/create-version', async (req, res) => {
  try {
    const { leadId } = req.body;
    
    if (!leadId) {
      return res.status(400).json({ message: 'Lead ID is required' });
    }

    const proposal = await storage.proposals.createProposalVersion(leadId, 1);
    res.status(201).json(proposal);
  } catch (error) {
    console.error('Error creating proposal version:', error);
    res.status(500).json({ message: 'Failed to create proposal version' });
  }
});

// Get all proposals
router.get('/', async (req, res) => {
  try {
    const { leadId, accountId, status, createdBy } = req.query;
    
    const filters: any = {};
    if (leadId) filters.leadId = parseInt(leadId as string);
    if (accountId) filters.accountId = parseInt(accountId as string);
    if (status) filters.status = status as string;
    if (createdBy) filters.createdBy = parseInt(createdBy as string);

    const proposals = await storage.proposals.getAll(filters);
    res.json(proposals);
  } catch (error) {
    console.error('Error fetching proposals:', error);
    res.status(500).json({ message: 'Failed to fetch proposals' });
  }
});

// =================================
// PROPOSAL STATISTICS ROUTES
// =================================

/**
 * @swagger
 * /api/proposals/statistics:
 *   get:
 *     tags: [Proposals]
 *     summary: Get proposal statistics
 *     description: Retrieve proposal statistics including counts by status
 *     responses:
 *       200:
 *         description: Proposal statistics
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProposalStatistics'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/statistics', async (req, res) => {
  try {
    const stats = await storage.proposals.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching proposal statistics:', error);
    res.status(500).json({ message: 'Failed to fetch proposal statistics' });
  }
});

/**
 * @swagger
 * /api/proposals/{id}:
 *   get:
 *     tags: [Proposals]
 *     summary: Get proposal by ID
 *     description: Retrieve a specific proposal by its ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Proposal ID
 *     responses:
 *       200:
 *         description: Proposal details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Proposal'
 *       400:
 *         description: Invalid proposal ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Proposal not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid proposal ID' });
    }

    const proposal = await storage.proposals.getById(id);
    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    res.json(proposal);
  } catch (error) {
    console.error('Error fetching proposal:', error);
    res.status(500).json({ message: 'Failed to fetch proposal' });
  }
});

/**
 * @swagger
 * /api/proposals:
 *   post:
 *     tags: [Proposals]
 *     summary: Create new proposal
 *     description: Create a new proposal from a template
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, leadId, templateId]
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Software Development Proposal"
 *               leadId:
 *                 type: integer
 *                 example: 5
 *               quoteId:
 *                 type: integer
 *                 example: 3
 *               templateId:
 *                 type: integer
 *                 example: 1
 *               metadata:
 *                 type: object
 *                 properties:
 *                   customerName:
 *                     type: string
 *                     example: "Acme Corporation"
 *                   customerEmail:
 *                     type: string
 *                     example: "contact@acme.com"
 *     responses:
 *       201:
 *         description: Proposal created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Proposal'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', async (req, res) => {
  try {
    const validatedData = insertProposalSchema.parse({
      ...req.body,
      createdBy: 1 // Default to user ID 1 for testing
    });

    const proposal = await storage.proposals.create(validatedData);
    
    // Log activity
    await storage.proposalActivityLog.create({
      proposalId: proposal.id,
      activityType: 'created',
      description: `Proposal "${proposal.title}" created`,
      userId: 1,
      metadata: { templateId: proposal.templateId }
    });

    res.status(201).json(proposal);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    console.error('Error creating proposal:', error);
    res.status(500).json({ message: 'Failed to create proposal' });
  }
});

// Update proposal
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid proposal ID' });
    }

    const validatedData = updateProposalSchema.parse(req.body);
    const proposal = await storage.proposals.update(id, validatedData);

    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    // Log activity
    await storage.proposalActivityLog.create({
      proposalId: id,
      activityType: 'updated',
      description: `Proposal "${proposal.title}" updated`,
      userId: 1
    });

    res.json(proposal);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    console.error('Error updating proposal:', error);
    res.status(500).json({ message: 'Failed to update proposal' });
  }
});

// Delete proposal
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid proposal ID' });
    }

    const success = await storage.proposals.delete(id);
    if (!success) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    res.json({ message: 'Proposal deleted successfully' });
  } catch (error) {
    console.error('Error deleting proposal:', error);
    res.status(500).json({ message: 'Failed to delete proposal' });
  }
});



// Get proposal activity log
router.get('/:id/activity', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid proposal ID' });
    }

    const activities = await storage.proposalActivityLog.getByProposalId(id);
    res.json(activities);
  } catch (error) {
    console.error('Error fetching proposal activity:', error);
    res.status(500).json({ message: 'Failed to fetch proposal activity' });
  }
});

export default router;