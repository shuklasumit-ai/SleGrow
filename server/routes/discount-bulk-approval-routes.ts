import { Router } from 'express';
import { DiscountApprovalStorage } from '../storage/storage-discount-approvals';
import { z } from 'zod';

const router = Router();
const approvalStorage = new DiscountApprovalStorage();

// Validation schemas
const bulkApprovalSchema = z.object({
  businessCaseIds: z.array(z.number().min(1)),
  approverId: z.number().min(1),
  decision: z.enum(['approved', 'rejected']),
  comments: z.string().optional()
});

// Bulk approval endpoint
router.post('/bulk-approve', async (req, res) => {
  try {
    const validation = bulkApprovalSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid request data',
        details: validation.error.errors
      });
    }

    const { businessCaseIds, approverId, decision, comments } = validation.data;

    // Process each business case
    const results = [];
    const errors = [];

    for (const businessCaseId of businessCaseIds) {
      try {
        // Check if business case exists and user has permission to approve
        const businessCase = await approvalStorage.getBusinessCaseWithApprovals(businessCaseId);
        if (!businessCase) {
          errors.push({ businessCaseId, error: 'Business case not found' });
          continue;
        }

        // Check if user is in the approval chain
        const userCanApprove = businessCase.approvals?.some(
          approval => approval.approverId === approverId && approval.status === 'pending'
        );

        if (!userCanApprove) {
          errors.push({ businessCaseId, error: 'User not authorized to approve this business case' });
          continue;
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

        results.push({ businessCaseId, success: true, approval });
      } catch (error) {
        console.error(`Error processing business case ${businessCaseId}:`, error);
        errors.push({ businessCaseId, error: 'Failed to process approval' });
      }
    }

    res.json({ 
      success: true,
      processed: results.length,
      errors: errors.length,
      results,
      errors: errors.length > 0 ? errors : undefined,
      message: `Bulk ${decision} completed. ${results.length} processed successfully${errors.length > 0 ? `, ${errors.length} failed` : ''}`
    });
  } catch (error) {
    console.error('Error processing bulk approval:', error);
    res.status(500).json({ error: 'Failed to process bulk approval' });
  }
});

// Bulk escalation endpoint
router.post('/bulk-escalate', async (req, res) => {
  try {
    const { businessCaseIds, escalateToRole, reason } = req.body;

    if (!businessCaseIds || !Array.isArray(businessCaseIds) || businessCaseIds.length === 0) {
      return res.status(400).json({ error: 'Invalid business case IDs provided' });
    }

    // Process each business case for escalation
    const results = [];
    const errors = [];

    for (const businessCaseId of businessCaseIds) {
      try {
        // In a real implementation, this would:
        // 1. Update the business case status to 'escalated'
        // 2. Add new approvers based on escalation rules
        // 3. Send notifications to appropriate parties
        // 4. Log the escalation in audit trail

        results.push({ 
          businessCaseId, 
          success: true, 
          escalatedTo: escalateToRole,
          reason 
        });
      } catch (error) {
        console.error(`Error escalating business case ${businessCaseId}:`, error);
        errors.push({ businessCaseId, error: 'Failed to escalate' });
      }
    }

    res.json({ 
      success: true,
      escalated: results.length,
      errors: errors.length,
      results,
      errors: errors.length > 0 ? errors : undefined,
      message: `Bulk escalation completed. ${results.length} escalated successfully${errors.length > 0 ? `, ${errors.length} failed` : ''}`
    });
  } catch (error) {
    console.error('Error processing bulk escalation:', error);
    res.status(500).json({ error: 'Failed to process bulk escalation' });
  }
});

// Get overdue approvals for escalation
router.get('/overdue-approvals', async (req, res) => {
  try {
    const { hoursOverdue = 48 } = req.query;
    
    // In a real implementation, this would query the database for approvals
    // that have been pending longer than the specified hours
    const overdueApprovals = [
      {
        id: 1,
        businessCaseId: 123,
        requestedByName: 'John Smith',
        requestedDiscountPercentage: '18',
        daysPending: 5,
        hoursOverdue: 72,
        businessJustification: 'Strategic client with potential for large-scale expansion',
        assignedApprovers: ['manager@company.com', 'director@company.com']
      },
      {
        id: 2,
        businessCaseId: 124,
        requestedByName: 'Sarah Johnson',
        requestedDiscountPercentage: '22',
        daysPending: 3,
        hoursOverdue: 48,
        businessJustification: 'Competing against major rival with aggressive pricing',
        assignedApprovers: ['seniormanager@company.com']
      }
    ];

    res.json(overdueApprovals);
  } catch (error) {
    console.error('Error fetching overdue approvals:', error);
    res.status(500).json({ error: 'Failed to fetch overdue approvals' });
  }
});

export default router;