import { Router } from "express";
import { ApprovalStorage } from "../storage/storage-approvals";
import { authenticateToken } from "../utils/auth";

const router = Router();
const approvalStorage = new ApprovalStorage();

// Get all approval types
router.get("/types", authenticateToken, async (req, res) => {
  try {
    const types = await approvalStorage.getApprovalTypes();
    res.json(types);
  } catch (error) {
    console.error('Error fetching approval types:', error);
    res.status(500).json({ error: "Failed to fetch approval types" });
  }
});

// Create approval type
router.post("/types", authenticateToken, async (req, res) => {
  try {
    const type = await approvalStorage.createApprovalType(req.body);
    res.status(201).json(type);
  } catch (error) {
    console.error('Error creating approval type:', error);
    res.status(500).json({ error: "Failed to create approval type" });
  }
});

// Update approval type
router.put("/types/:id", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const type = await approvalStorage.updateApprovalType(id, req.body);
    res.json(type);
  } catch (error) {
    console.error('Error updating approval type:', error);
    res.status(500).json({ error: "Failed to update approval type" });
  }
});

// Delete approval type
router.delete("/types/:id", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await approvalStorage.deleteApprovalType(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting approval type:', error);
    res.status(500).json({ error: "Failed to delete approval type" });
  }
});

// Get approval rules for a type
router.get("/types/:typeId/rules", authenticateToken, async (req, res) => {
  try {
    const typeId = parseInt(req.params.typeId);
    const rules = await approvalStorage.getApprovalRules(typeId);
    res.json(rules);
  } catch (error) {
    console.error('Error fetching approval rules:', error);
    res.status(500).json({ error: "Failed to fetch approval rules" });
  }
});

// Get all approval rules
router.get("/rules", authenticateToken, async (req, res) => {
  try {
    const rules = await approvalStorage.getApprovalRules();
    res.json(rules);
  } catch (error) {
    console.error('Error fetching approval rules:', error);
    res.status(500).json({ error: "Failed to fetch approval rules" });
  }
});

// Create approval rule with levels
router.post("/rules", authenticateToken, async (req, res) => {
  try {
    const { approvalLevels, ...ruleData } = req.body;
    const finalRuleData = {
      ...ruleData,
      createdBy: req.user.id
    };
    
    // Create the rule
    const rule = await approvalStorage.createApprovalRule(finalRuleData);
    
    // Create approval levels if provided
    if (approvalLevels && Array.isArray(approvalLevels) && approvalLevels.length > 0) {
      console.log('Creating approval levels:', approvalLevels);
      for (const levelData of approvalLevels) {
        const levelInfo = {
          ruleId: rule.id,
          level: levelData.level,
          approverType: levelData.approverType,
          approverUserId: levelData.approverUserId || null,
          approverRoleId: levelData.approverRoleId || null,
          approverTeamId: levelData.approverTeamId || null,
          requiresAllApprovers: false,
          escalationTimeHours: levelData.escalationTimeHours || 24
        };
        await approvalStorage.createApprovalLevel(levelInfo);
      }
    }
    
    res.status(201).json(rule);
  } catch (error) {
    console.error('Error creating approval rule:', error);
    res.status(500).json({ error: "Failed to create approval rule" });
  }
});

// Update approval rule with levels
router.put("/rules/:id", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    console.log('Updating approval rule with ID:', id);
    console.log('Update data received:', req.body);
    
    const { approvalLevels, ...ruleData } = req.body;
    
    // Update the rule
    const rule = await approvalStorage.updateApprovalRule(id, ruleData);
    console.log('Updated rule result:', rule);
    
    // Update approval levels if provided
    if (approvalLevels && Array.isArray(approvalLevels) && approvalLevels.length > 0) {
      console.log('Updating approval levels:', approvalLevels);
      
      // Delete existing levels for this rule
      const existingLevels = await approvalStorage.getApprovalLevelsByRuleId(id);
      for (const existingLevel of existingLevels) {
        await approvalStorage.deleteApprovalLevel(existingLevel.id);
      }
      
      // Create new levels
      for (const levelData of approvalLevels) {
        const levelInfo = {
          ruleId: id,
          level: levelData.level,
          approverType: levelData.approverType,
          approverUserId: levelData.approverUserId || null,
          approverRoleId: levelData.approverRoleId || null,
          approverTeamId: levelData.approverTeamId || null,
          requiresAllApprovers: false,
          escalationTimeHours: levelData.escalationTimeHours || 24
        };
        await approvalStorage.createApprovalLevel(levelInfo);
      }
    }
    
    res.json(rule);
  } catch (error) {
    console.error('Error updating approval rule:', error);
    res.status(500).json({ error: "Failed to update approval rule" });
  }
});

// Delete approval rule (with cascading delete)
router.delete("/rules/:id", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    // Get levels count for warning
    const levels = await approvalStorage.getApprovalLevelsByRuleId(id);
    await approvalStorage.deleteApprovalRule(id);
    res.json({ success: true, deletedLevelsCount: levels.length });
  } catch (error) {
    console.error('Error deleting approval rule:', error);
    res.status(500).json({ error: "Failed to delete approval rule" });
  }
});

// Get approval levels for a rule
router.get("/rules/:ruleId/levels", authenticateToken, async (req, res) => {
  try {
    const ruleId = parseInt(req.params.ruleId);
    const levels = await approvalStorage.getApprovalLevels(ruleId);
    res.json(levels);
  } catch (error) {
    console.error('Error fetching approval levels:', error);
    res.status(500).json({ error: "Failed to fetch approval levels" });
  }
});

// Create approval level
router.post("/levels", authenticateToken, async (req, res) => {
  try {
    const level = await approvalStorage.createApprovalLevel(req.body);
    res.status(201).json(level);
  } catch (error) {
    console.error('Error creating approval level:', error);
    res.status(500).json({ error: "Failed to create approval level" });
  }
});

// Get condition types for an approval type
router.get("/types/:typeId/conditions", authenticateToken, async (req, res) => {
  try {
    const typeId = parseInt(req.params.typeId);
    const conditions = await approvalStorage.getConditionTypes(typeId);
    res.json(conditions);
  } catch (error) {
    console.error('Error fetching condition types:', error);
    res.status(500).json({ error: "Failed to fetch condition types" });
  }
});

// Create approval request
router.post("/requests", authenticateToken, async (req, res) => {
  try {
    const request = await approvalStorage.createApprovalRequest(req.body);
    res.status(201).json(request);
  } catch (error) {
    console.error('Error creating approval request:', error);
    res.status(500).json({ error: "Failed to create approval request" });
  }
});

// Evaluate approval rules for an entity
router.post("/evaluate", authenticateToken, async (req, res) => {
  try {
    const { approvalTypeId, entityData } = req.body;
    const evaluation = await approvalStorage.evaluateApprovalRules(approvalTypeId, entityData);
    res.json(evaluation);
  } catch (error) {
    console.error('Error evaluating approval rules:', error);
    res.status(500).json({ error: "Failed to evaluate approval rules" });
  }
});

// QUOTE-SPECIFIC ROUTES

// Get all quote approval requests
router.get("/quotes", authenticateToken, async (req, res) => {
  try {
    const requests = await approvalStorage.getQuoteApprovalRequests();
    res.json(requests);
  } catch (error) {
    console.error('Error fetching quote approval requests:', error);
    res.status(500).json({ error: "Failed to fetch quote approval requests" });
  }
});

// Get pending quote approvals for current user
router.get("/quotes/pending/:userId", authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const pendingApprovals = await approvalStorage.getPendingQuoteApprovalsForUser(userId);
    res.json(pendingApprovals);
  } catch (error) {
    console.error('Error fetching pending quote approvals:', error);
    res.status(500).json({ error: "Failed to fetch pending quote approvals" });
  }
});

// Respond to quote approval request
router.post("/quotes/:requestId/respond", authenticateToken, async (req, res) => {
  try {
    const requestId = parseInt(req.params.requestId);
    const { approverId, decision, comments } = req.body;
    
    const response = await approvalStorage.respondToApprovalRequest(
      requestId,
      approverId,
      decision,
      comments
    );
    
    res.json(response);
  } catch (error) {
    console.error('Error responding to quote approval:', error);
    res.status(500).json({ error: "Failed to respond to quote approval" });
  }
});

// PROPOSAL-SPECIFIC ROUTES

// Get all proposal approval requests
router.get("/proposals", authenticateToken, async (req, res) => {
  try {
    const requests = await approvalStorage.getProposalApprovalRequests();
    res.json(requests);
  } catch (error) {
    console.error('Error fetching proposal approval requests:', error);
    res.status(500).json({ error: "Failed to fetch proposal approval requests" });
  }
});

// Get pending proposal approvals for current user
router.get("/proposals/pending/:userId", authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const pendingApprovals = await approvalStorage.getPendingProposalApprovalsForUser(userId);
    res.json(pendingApprovals);
  } catch (error) {
    console.error('Error fetching pending proposal approvals:', error);
    res.status(500).json({ error: "Failed to fetch pending proposal approvals" });
  }
});

// Respond to proposal approval request
router.post("/proposals/:requestId/respond", authenticateToken, async (req, res) => {
  try {
    const requestId = parseInt(req.params.requestId);
    const { approverId, decision, comments } = req.body;
    
    const response = await approvalStorage.respondToApprovalRequest(
      requestId,
      approverId,
      decision,
      comments
    );
    
    res.json(response);
  } catch (error) {
    console.error('Error responding to proposal approval:', error);
    res.status(500).json({ error: "Failed to respond to proposal approval" });
  }
});

// Get approval request details
router.get("/requests/:id", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const request = await approvalStorage.getApprovalRequestById(id);
    
    if (!request) {
      return res.status(404).json({ error: "Approval request not found" });
    }
    
    res.json(request);
  } catch (error) {
    console.error('Error fetching approval request:', error);
    res.status(500).json({ error: "Failed to fetch approval request" });
  }
});

// Get approval responses for a request
router.get("/requests/:id/responses", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const responses = await approvalStorage.getApprovalResponses(id);
    res.json(responses);
  } catch (error) {
    console.error('Error fetching approval responses:', error);
    res.status(500).json({ error: "Failed to fetch approval responses" });
  }
});

export default router;