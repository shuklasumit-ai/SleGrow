import express from "express";
import { z } from "zod";
import { leadAssignmentStorage } from "../storage/storage-lead-assignment";
import { 
  insertLeadAssignmentRuleSchema, 
  updateLeadAssignmentRuleSchema,
} from "../../shared/schema.js";

const router = express.Router();

// Get all assignment rules
router.get("/", async (req, res) => {
  try {
    const rules = await leadAssignmentStorage.getAssignmentRules();
    res.json(rules);
  } catch (error) {
    console.error("Error fetching assignment rules:", error);
    res.status(500).json({ error: "Failed to fetch assignment rules" });
  }
});

// Get assignment rule by ID
router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid rule ID" });
    }

    const rule = await leadAssignmentStorage.getAssignmentRule(id);
    if (!rule) {
      return res.status(404).json({ error: "Assignment rule not found" });
    }

    res.json(rule);
  } catch (error) {
    console.error("Error fetching assignment rule:", error);
    res.status(500).json({ error: "Failed to fetch assignment rule" });
  }
});

// Create assignment rule
router.post("/", async (req, res) => {
  try {
    const { conditions, ...ruleData } = req.body;
    
    // Validate the rule data
    const validatedData = insertLeadAssignmentRuleSchema.parse({
      ...ruleData,
      createdBy: 1, // TODO: Get from authenticated user
    });

    // Validate conditions
    if (!conditions || !Array.isArray(conditions) || conditions.length === 0) {
      return res.status(400).json({ error: "At least one condition is required" });
    }

    // Create the rule
    const rule = await leadAssignmentStorage.createAssignmentRule({
      ...validatedData,
      conditions,
    });

    res.status(201).json(rule);
  } catch (error) {
    console.error("Error creating assignment rule:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: error.errors 
      });
    }
    res.status(500).json({ error: "Failed to create assignment rule" });
  }
});

// Update assignment rule
router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid rule ID" });
    }

    // Validate the update data
    const validatedData = updateLeadAssignmentRuleSchema.parse(req.body);

    const rule = await leadAssignmentStorage.updateAssignmentRule(id, validatedData);
    if (!rule) {
      return res.status(404).json({ error: "Assignment rule not found" });
    }

    res.json(rule);
  } catch (error) {
    console.error("Error updating assignment rule:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: error.errors 
      });
    }
    res.status(500).json({ error: "Failed to update assignment rule" });
  }
});

// Delete assignment rule
router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid rule ID" });
    }

    const deleted = await leadAssignmentStorage.deleteAssignmentRule(id);
    if (!deleted) {
      return res.status(404).json({ error: "Assignment rule not found" });
    }

    res.status(204).send();
  } catch (error) {
    console.error("Error deleting assignment rule:", error);
    res.status(500).json({ error: "Failed to delete assignment rule" });
  }
});

// Get assignment history for a lead
router.get("/history/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    if (isNaN(leadId)) {
      return res.status(400).json({ error: "Invalid lead ID" });
    }

    const history = await leadAssignmentStorage.getAssignmentHistory(leadId);
    res.json(history);
  } catch (error) {
    console.error("Error fetching assignment history:", error);
    res.status(500).json({ error: "Failed to fetch assignment history" });
  }
});

// Get all assignment history
router.get("/history", async (req, res) => {
  try {
    const history = await leadAssignmentStorage.getAssignmentHistory();
    res.json(history);
  } catch (error) {
    console.error("Error fetching assignment history:", error);
    res.status(500).json({ error: "Failed to fetch assignment history" });
  }
});

// Manually assign lead
router.post("/assign", async (req, res) => {
  try {
    const { leadId, assignToUserId, assignedBy } = req.body;

    if (!leadId || !assignToUserId) {
      return res.status(400).json({ error: "Lead ID and user ID are required" });
    }

    const success = await leadAssignmentStorage.assignLead(
      leadId,
      assignToUserId,
      undefined, // No rule ID for manual assignment
      assignedBy || 1 // TODO: Get from authenticated user
    );

    if (!success) {
      return res.status(400).json({ error: "Failed to assign lead" });
    }

    res.json({ success: true, message: "Lead assigned successfully" });
  } catch (error) {
    console.error("Error assigning lead:", error);
    res.status(500).json({ error: "Failed to assign lead" });
  }
});

// Check if any assignment rules exist in the system
router.get("/rules/exists", async (req, res) => {
  try {
    const activeRules = await leadAssignmentStorage.getActiveRulesCount();
    res.json({ 
      hasRules: activeRules > 0,
      count: activeRules 
    });
  } catch (error) {
    console.error("Error checking assignment rules:", error);
    res.status(500).json({ error: "Failed to check assignment rules" });
  }
});

// Evaluate rules for a lead (test endpoint)
router.post("/evaluate", async (req, res) => {
  try {
    const leadData = req.body;
    
    if (!leadData) {
      return res.status(400).json({ error: "Lead data is required" });
    }

    const matchingRuleId = await leadAssignmentStorage.evaluateRulesForLead(leadData);
    
    if (matchingRuleId) {
      const assignmentTarget = await leadAssignmentStorage.getAssignmentTarget(matchingRuleId);
      res.json({ 
        ruleId: matchingRuleId, 
        assignmentTarget,
        message: "Rule matched"
      });
    } else {
      res.json({ 
        ruleId: null, 
        assignmentTarget: null, 
        message: "No matching rules found"
      });
    }
  } catch (error) {
    console.error("Error evaluating rules:", error);
    res.status(500).json({ error: "Failed to evaluate rules" });
  }
});

export default router;