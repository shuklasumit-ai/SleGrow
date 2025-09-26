import { Router } from 'express';
import { DiscountApprovalStorage } from '../storage/storage-discount-approvals';
import { z } from 'zod';

const router = Router();
const approvalStorage = new DiscountApprovalStorage();

// Validation schemas
const approvalDecisionSchema = z.object({
  approverId: z.number().min(1),
  decision: z.enum(['approved', 'rejected']),
  comments: z.string().optional()
});

// Get business cases for approval dashboard
router.get('/business-cases', async (req, res) => {
  try {
    const businessCases = await approvalStorage.getBusinessCases();
    res.json(businessCases);
  } catch (error) {
    console.error('Error fetching business cases:', error);
    res.status(500).json({ error: 'Failed to fetch business cases' });
  }
});

// Get business cases pending approval for a specific user
router.get('/business-cases/pending-approvals/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (!userId) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const pendingApprovals = await approvalStorage.getPendingApprovalsForUser(userId);
    res.json(pendingApprovals);
  } catch (error) {
    console.error('Error fetching pending approvals:', error);
    res.status(500).json({ error: 'Failed to fetch pending approvals' });
  }
});

// Get business cases for a specific quote
router.get('/business-cases/quote/:quoteId', async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (!quoteId) {
      return res.status(400).json({ error: 'Invalid quote ID' });
    }

    const businessCases = await approvalStorage.getBusinessCasesByQuote(quoteId);
    res.json(businessCases);
  } catch (error) {
    console.error('Error fetching quote business cases:', error);
    res.status(500).json({ error: 'Failed to fetch quote business cases' });
  }
});

// Get business case details with approval chain
router.get('/business-cases/:businessCaseId', async (req, res) => {
  try {
    const businessCaseId = parseInt(req.params.businessCaseId);
    if (!businessCaseId) {
      return res.status(400).json({ error: 'Invalid business case ID' });
    }

    const businessCase = await approvalStorage.getBusinessCaseWithApprovals(businessCaseId);
    if (!businessCase) {
      return res.status(404).json({ error: 'Business case not found' });
    }

    res.json(businessCase);
  } catch (error) {
    console.error('Error fetching business case details:', error);
    res.status(500).json({ error: 'Failed to fetch business case details' });
  }
});

// Submit approval decision
router.post('/business-cases/:businessCaseId/approve', async (req, res) => {
  try {
    const businessCaseId = parseInt(req.params.businessCaseId);
    if (!businessCaseId) {
      return res.status(400).json({ error: 'Invalid business case ID' });
    }

    const validation = approvalDecisionSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid request data',
        details: validation.error.errors
      });
    }

    const { approverId, decision, comments } = validation.data;

    // Check if business case exists and user has permission to approve
    const businessCase = await approvalStorage.getBusinessCaseWithApprovals(businessCaseId);
    if (!businessCase) {
      return res.status(404).json({ error: 'Business case not found' });
    }

    // Check if user is in the approval chain
    const userCanApprove = businessCase.approvals?.some(
      approval => approval.approverId === approverId && approval.status === 'pending'
    );

    if (!userCanApprove) {
      return res.status(403).json({ error: 'User not authorized to approve this business case' });
    }

    // Record the approval decision
    const approval = await approvalStorage.recordApprovalDecision({
      businessCaseId,
      approverId,
      decision,
      comments
    });

    // Update business case status if all required approvals are received
    await approvalStorage.updateBusinessCaseStatus(businessCaseId);

    res.json({ 
      success: true, 
      approval,
      message: 'Approval decision recorded successfully'
    });
  } catch (error) {
    console.error('Error recording approval decision:', error);
    res.status(500).json({ error: 'Failed to record approval decision' });
  }
});

// Get approval matrix configuration
router.get('/approval-matrix', async (req, res) => {
  try {
    const matrix = await approvalStorage.getApprovalMatrix();
    res.json(matrix);
  } catch (error) {
    console.error('Error fetching approval matrix:', error);
    res.status(500).json({ error: 'Failed to fetch approval matrix' });
  }
});

// Create approval matrix rule
router.post('/approval-matrix', async (req, res) => {
  try {
    const rule = await approvalStorage.createApprovalMatrixRule(req.body);
    res.status(201).json(rule);
  } catch (error) {
    console.error('Error creating approval matrix rule:', error);
    res.status(500).json({ error: 'Failed to create approval matrix rule' });
  }
});

// Update approval matrix rule
router.put('/approval-matrix/:ruleId', async (req, res) => {
  try {
    const ruleId = parseInt(req.params.ruleId);
    if (!ruleId) {
      return res.status(400).json({ error: 'Invalid rule ID' });
    }

    const rule = await approvalStorage.updateApprovalMatrixRule(ruleId, req.body);
    res.json(rule);
  } catch (error) {
    console.error('Error updating approval matrix rule:', error);
    res.status(500).json({ error: 'Failed to update approval matrix rule' });
  }
});

// Delete approval matrix rule
router.delete('/approval-matrix/:ruleId', async (req, res) => {
  try {
    const ruleId = parseInt(req.params.ruleId);
    if (!ruleId) {
      return res.status(400).json({ error: 'Invalid rule ID' });
    }

    await approvalStorage.deleteApprovalMatrixRule(ruleId);
    res.json({ success: true, message: 'Approval matrix rule deleted successfully' });
  } catch (error) {
    console.error('Error deleting approval matrix rule:', error);
    res.status(500).json({ error: 'Failed to delete approval matrix rule' });
  }
});

// Get usage logs
router.get('/usage-logs', async (req, res) => {
  try {
    const { userId, startDate, endDate, limit = 50 } = req.query;
    
    const logs = await approvalStorage.getDiscountUsageLogs({
      userId: userId ? parseInt(userId as string) : undefined,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: parseInt(limit as string)
    });
    
    res.json(logs);
  } catch (error) {
    console.error('Error fetching usage logs:', error);
    res.status(500).json({ error: 'Failed to fetch usage logs' });
  }
});

export default router;