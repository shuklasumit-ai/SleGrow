import express from 'express';
import { storage } from '../storage';
import { z } from 'zod';

export const leadAssignmentHistoryRouter = express.Router();

// Get assignment history for a specific lead
leadAssignmentHistoryRouter.get('/:leadId/assignment-history', async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    
    if (isNaN(leadId)) {
      return res.status(400).json({ error: 'Invalid lead ID' });
    }

    // Get assignment history with user names
    const history = await storage.leadAssignment.getAssignmentHistoryWithNames(leadId);
    
    res.json(history);
  } catch (error) {
    console.error('Error getting assignment history:', error);
    res.status(500).json({ error: 'Failed to get assignment history' });
  }
});

// Create assignment history entry (used when manually assigning leads)
leadAssignmentHistoryRouter.post('/:leadId/assign', async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    
    if (isNaN(leadId)) {
      return res.status(400).json({ error: 'Invalid lead ID' });
    }

    const assignmentSchema = z.object({
      assignedTo: z.number().optional(),
      reason: z.string().optional(),
      assignedBy: z.number(),
    });

    const validated = assignmentSchema.parse(req.body);
    
    // Get current lead to check previous assignment
    const currentLead = await storage.getLead(leadId);
    if (!currentLead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    // Use the assignment logic from storage
    const success = await storage.leadAssignment.assignLead(
      leadId,
      validated.assignedTo,
      undefined, // no rule ID for manual assignment
      validated.assignedBy,
      validated.reason
    );

    if (success) {
      // Get updated assignment history
      const history = await storage.leadAssignment.getAssignmentHistoryWithNames(leadId);
      res.json({ success: true, history });
    } else {
      res.status(500).json({ error: 'Failed to assign lead' });
    }
  } catch (error) {
    console.error('Error assigning lead:', error);
    res.status(500).json({ error: 'Failed to assign lead' });
  }
});