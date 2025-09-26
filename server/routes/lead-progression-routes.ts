import { Router } from "express";
import { storage } from "../storage/index.js";
import { EmailService } from "../utils/emailService.js";
import {
  insertLeadProgressionPhaseSchema,
  updateLeadProgressionPhaseSchema,
  insertLeadProgressionActivitySchema,
  updateLeadProgressionActivitySchema,
  insertLeadProgressionActionSchema,
  updateLeadProgressionActionSchema,
  insertLeadProgressionTrackingSchema,
  insertLeadActivityExecutionSchema,
  insertLeadActionExecutionSchema,
  insertSystemPhaseConfigSchema,
  updateSystemPhaseConfigSchema,
} from "../../shared/schema.js";

const router = Router();

// ===============================
// Lead Progression Phases Routes
// ===============================

// GET /api/lead-progression/phases - Get all phases
router.get("/phases", async (req, res) => {
  try {
    const phases = await storage.leadProgression.getLeadProgressionPhases();
    res.json(phases);
  } catch (error) {
    console.error("Error fetching lead progression phases:", error);
    res.status(500).json({ error: "Failed to fetch lead progression phases" });
  }
});

// GET /api/lead-progression/phases/:id - Get phase by ID
router.get("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const phase = await storage.leadProgression.getLeadProgressionPhaseById(id);
    
    if (!phase) {
      return res.status(404).json({ error: "Phase not found" });
    }
    
    res.json(phase);
  } catch (error: any) {
    console.error("Error fetching lead progression phase:", error);
    res.status(500).json({ error: "Failed to fetch lead progression phase" });
  }
});

// GET /api/lead-progression/phases/:id/stages - Get stages for a specific phase
router.get("/phases/:id/stages", async (req, res) => {
  try {
    const phaseId = parseInt(req.params.id);
    const stages = await storage.leadProgression.getPhaseStages(phaseId);
    res.json(stages);
  } catch (error: any) {
    console.error("Error fetching phase stages:", error);
    res.status(500).json({ error: "Failed to fetch phase stages" });
  }
});

// ===============================
// Lead Stage Management Routes
// ===============================

// POST /api/leads/:id/set-stage - Set lead stage
router.post("/set-stage/:id", async (req, res) => {
  try {
    const leadId = parseInt(req.params.id);
    const { stageId, notes } = req.body;
    
    if (!stageId) {
      return res.status(400).json({ error: "Stage ID is required" });
    }

    // Update lead with stage information
    const updatedLead = await storage.updateLead(leadId, {
      currentStageId: stageId,
      stageSetAt: new Date(),
      stageSetBy: 1, // TODO: Get from authenticated user
    });

    res.json(updatedLead);
  } catch (error: any) {
    console.error("Error setting lead stage:", error);
    res.status(500).json({ error: error.message || "Failed to set lead stage" });
  }
});

// POST /api/leads/:id/close - Close lead with Won/Lost status
router.post("/close-lead/:id", async (req, res) => {
  try {
    const leadId = parseInt(req.params.id);
    const { status, reason, notes, endStageId } = req.body;
    
    if (!status || !['won', 'lost'].includes(status)) {
      return res.status(400).json({ error: "Valid closure status (won/lost) is required" });
    }

    // Update lead with closure information
    const updateData: any = {
      closureStatus: status,
      closureReason: reason,
      closureNotes: notes,
      closedAt: new Date(),
      closedBy: 1, // TODO: Get from authenticated user
    };

    if (endStageId) {
      updateData.currentStageId = endStageId;
      updateData.stageSetAt = new Date();
      updateData.stageSetBy = 1;
    }

    const updatedLead = await storage.updateLead(leadId, updateData);

    // If status is 'won' and lead has a company, check if account should become "Customer"
    if (status === 'won' && updatedLead && updatedLead.companyId) {
      // Check if this is the first won lead for this account
      const accountLeads = await storage.getLeadsByAccount(updatedLead.companyId);
      const wonLeads = accountLeads.filter((lead: any) => lead.closureStatus === 'won');
      
      if (wonLeads.length === 1) { // This is the first won lead
        // Update account stage to "Customer"
        const customerStage = await storage.accountStages.getAccountStageByCode('CUSTOMER');
        if (customerStage && updatedLead.companyId) {
          await storage.updateAccount(updatedLead.companyId, {
            accountStageId: customerStage.id
          });
        }
      }
    }

    res.json(updatedLead);
  } catch (error: any) {
    console.error("Error closing lead:", error);
    res.status(500).json({ error: error.message || "Failed to close lead" });
  }
});

// POST /api/lead-progression/phases - Create new phase
router.post("/phases", async (req, res) => {
  try {
    const validatedData = insertLeadProgressionPhaseSchema.parse(req.body);
    const phase = await storage.leadProgression.createLeadProgressionPhase({
      ...validatedData,
      createdBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(phase);
  } catch (error: any) {
    console.error("Error creating lead progression phase:", error);
    res.status(400).json({ error: error.message || "Failed to create lead progression phase" });
  }
});

// PUT /api/lead-progression/phases/:id - Update phase
router.put("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateLeadProgressionPhaseSchema.parse(req.body);
    const phase = await storage.leadProgression.updateLeadProgressionPhase(id, validatedData);
    res.json(phase);
  } catch (error: any) {
    console.error("Error updating lead progression phase:", error);
    res.status(400).json({ error: error.message || "Failed to update lead progression phase" });
  }
});

// DELETE /api/lead-progression/phases/:id - Soft delete phase
router.delete("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.leadProgression.deleteLeadProgressionPhase(id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting lead progression phase:", error);
    res.status(500).json({ error: "Failed to delete lead progression phase" });
  }
});

// ===============================
// Lead Progression Activities Routes
// ===============================

// GET /api/lead-progression/activities - Get all activities or by phase
router.get("/activities", async (req, res) => {
  try {
    const phaseId = req.query.phaseId ? parseInt(req.query.phaseId as string) : undefined;
    const activities = await storage.leadProgression.getLeadProgressionActivities(phaseId);
    res.json(activities);
  } catch (error) {
    console.error("Error fetching lead progression activities:", error);
    res.status(500).json({ error: "Failed to fetch lead progression activities" });
  }
});

// GET /api/lead-progression/activities-with-dependencies/:leadId - Get activities with dependency status for a lead
router.get("/activities-with-dependencies/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const phaseId = req.query.phaseId ? parseInt(req.query.phaseId as string) : undefined;
    const activities = await storage.leadProgression.getActivitiesWithDependencyStatus(leadId, phaseId);
    res.json(activities);
  } catch (error) {
    console.error("Error fetching activities with dependencies:", error);
    res.status(500).json({ error: "Failed to fetch activities with dependencies" });
  }
});

// GET /api/lead-progression/can-start-activity/:leadId/:activityId - Check if activity can be started
router.get("/can-start-activity/:leadId/:activityId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const activityId = parseInt(req.params.activityId);
    const result = await storage.leadProgression.canStartActivity(leadId, activityId);
    res.json(result);
  } catch (error) {
    console.error("Error checking if activity can start:", error);
    res.status(500).json({ error: "Failed to check activity start permission" });
  }
});

// POST /api/lead-progression/recalculate-scores/:leadId - Recalculate scores for a lead
router.post("/recalculate-scores/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    await storage.leadProgression.recalculateLeadProgressionScores(leadId);
    res.json({ success: true, message: "Scores recalculated successfully" });
  } catch (error) {
    console.error("Error recalculating scores:", error);
    res.status(500).json({ error: "Failed to recalculate scores" });
  }
});

// GET /api/lead-progression/activities/:id - Get activity by ID
router.get("/activities/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const activity = await storage.leadProgression.getLeadProgressionActivityById(id);
    
    if (!activity) {
      return res.status(404).json({ error: "Activity not found" });
    }
    
    res.json(activity);
  } catch (error) {
    console.error("Error fetching lead progression activity:", error);
    res.status(500).json({ error: "Failed to fetch lead progression activity" });
  }
});

// POST /api/lead-progression/activities - Create new activity
router.post("/activities", async (req, res) => {
  try {
    const validatedData = insertLeadProgressionActivitySchema.parse(req.body);
    const activity = await storage.leadProgression.createLeadProgressionActivity({
      ...validatedData,
      createdBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(activity);
  } catch (error: any) {
    console.error("Error creating lead progression activity:", error);
    res.status(400).json({ error: error.message || "Failed to create lead progression activity" });
  }
});

// PUT /api/lead-progression/activities/:id - Update activity
router.put("/activities/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateLeadProgressionActivitySchema.parse(req.body);
    const activity = await storage.leadProgression.updateLeadProgressionActivity(id, validatedData);
    res.json(activity);
  } catch (error: any) {
    console.error("Error updating lead progression activity:", error);
    res.status(400).json({ error: error.message || "Failed to update lead progression activity" });
  }
});

// DELETE /api/lead-progression/activities/:id - Soft delete activity
router.delete("/activities/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.leadProgression.deleteLeadProgressionActivity(id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting lead progression activity:", error);
    res.status(500).json({ error: "Failed to delete lead progression activity" });
  }
});

// ===============================
// Lead Progression Actions Routes
// ===============================

// GET /api/lead-progression/actions - Get all actions or by activity
router.get("/actions", async (req, res) => {
  try {
    const activityId = req.query.activityId ? parseInt(req.query.activityId as string) : undefined;
    const actions = await storage.leadProgression.getLeadProgressionActions(activityId);
    res.json(actions);
  } catch (error) {
    console.error("Error fetching lead progression actions:", error);
    res.status(500).json({ error: "Failed to fetch lead progression actions" });
  }
});

// GET /api/lead-progression/actions/:id - Get action by ID
router.get("/actions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const action = await storage.leadProgression.getLeadProgressionActionById(id);
    
    if (!action) {
      return res.status(404).json({ error: "Action not found" });
    }
    
    res.json(action);
  } catch (error) {
    console.error("Error fetching lead progression action:", error);
    res.status(500).json({ error: "Failed to fetch lead progression action" });
  }
});

// POST /api/lead-progression/actions - Create new action
router.post("/actions", async (req, res) => {
  try {
    const validatedData = insertLeadProgressionActionSchema.parse(req.body);
    const action = await storage.leadProgression.createLeadProgressionAction({
      ...validatedData,
      createdBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(action);
  } catch (error: any) {
    console.error("Error creating lead progression action:", error);
    res.status(400).json({ error: error.message || "Failed to create lead progression action" });
  }
});

// PUT /api/lead-progression/actions/:id - Update action
router.put("/actions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateLeadProgressionActionSchema.parse(req.body);
    const action = await storage.leadProgression.updateLeadProgressionAction(id, validatedData);
    res.json(action);
  } catch (error: any) {
    console.error("Error updating lead progression action:", error);
    res.status(400).json({ error: error.message || "Failed to update lead progression action" });
  }
});

// DELETE /api/lead-progression/actions/:id - Soft delete action
router.delete("/actions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.leadProgression.deleteLeadProgressionAction(id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting lead progression action:", error);
    res.status(500).json({ error: "Failed to delete lead progression action" });
  }
});

// ===============================
// Lead Tracking and Execution Routes
// ===============================

// GET /api/lead-progression/tracking/:leadId - Get lead progression tracking
router.get("/tracking/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const tracking = await storage.leadProgression.getLeadProgressionTracking(leadId);
    res.json(tracking);
  } catch (error) {
    console.error("Error fetching lead progression tracking:", error);
    res.status(500).json({ error: "Failed to fetch lead progression tracking" });
  }
});

// GET /api/lead-progression/current-phase/:leadId - Get current lead phase
router.get("/current-phase/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const currentPhase = await storage.leadProgression.getCurrentLeadPhase(leadId);
    res.json(currentPhase);
  } catch (error) {
    console.error("Error fetching current lead phase:", error);
    res.status(500).json({ error: "Failed to fetch current lead phase" });
  }
});

// POST /api/lead-progression/start-phase - Start a new phase for a lead
router.post("/start-phase", async (req, res) => {
  try {
    const validatedData = insertLeadProgressionTrackingSchema.parse(req.body);
    const tracking = await storage.leadProgression.startLeadProgressionPhase({
      ...validatedData,
      createdBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(tracking);
  } catch (error: any) {
    console.error("Error starting lead progression phase:", error);
    res.status(400).json({ error: error.message || "Failed to start lead progression phase" });
  }
});



// POST /api/lead-progression/advance/:leadId - Try to advance lead to next phase
router.post("/advance/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const userId = 1; // TODO: Get from authenticated user
    
    const result = await storage.leadProgression.advanceLeadToNextPhase(leadId, userId);
    
    if (!result) {
      return res.status(400).json({ error: "Cannot advance lead: insufficient points or already in final phase" });
    }
    
    res.json(result);
  } catch (error) {
    console.error("Error advancing lead phase:", error);
    res.status(500).json({ error: "Failed to advance lead phase" });
  }
});

// GET /api/lead-progression/can-advance/:leadId/:phaseId - Check if lead can advance
router.get("/can-advance/:leadId/:phaseId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const phaseId = parseInt(req.params.phaseId);
    
    const result = await storage.leadProgression.canAdvanceToNextPhase(leadId, phaseId);
    res.json(result);
  } catch (error) {
    console.error("Error checking lead advancement:", error);
    res.status(500).json({ error: "Failed to check lead advancement" });
  }
});

// GET /api/lead-progression/activity-executions/:leadId - Get lead activity executions
router.get("/activity-executions/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const phaseTrackingId = req.query.phaseTrackingId ? parseInt(req.query.phaseTrackingId as string) : undefined;
    
    const executions = await storage.leadProgression.getLeadActivityExecutions(leadId, phaseTrackingId);
    res.json(executions);
  } catch (error: any) {
    console.error("Error fetching lead activity executions:", error);
    res.status(500).json({ error: "Failed to fetch lead activity executions" });
  }
});

// POST /api/lead-progression/activity-executions/:leadId/complete - Complete activity for a lead
router.post("/activity-executions/:leadId/complete", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    const { activityId, phaseTrackingId, pointsEarned, notes, templateData } = req.body;
    
    // Complete the activity through configured progression
    const execution = await storage.leadProgression.completeLeadActivity({
      leadId,
      activityId,
      phaseTrackingId,
      status: 'completed',
      pointsEarned,
      notes,
      templateData,
      completedBy: 1, // TODO: Get from authenticated user
      completedAt: new Date(),
    });
    
    // Check if this lead is using manual progression and update scores
    try {
      console.log(`🔄 ACTIVITY COMPLETION: Checking manual progression for lead ${leadId}`);
      const manualTrackingData = await storage.manualProgression.getManualProgressionLeadTrackingByLeadId(leadId);
      console.log(`🔄 MANUAL TRACKING DATA:`, manualTrackingData);
      
      if (manualTrackingData && manualTrackingData.status === 'active') {
        console.log(`✅ MANUAL PROGRESSION ACTIVE: Updating scores for lead ${leadId} with ${pointsEarned} points`);
        // This lead is using manual progression, update the scores
        await storage.manualProgression.updateManualProgressionScoresForLead(leadId, pointsEarned);
        console.log(`✅ MANUAL PROGRESSION UPDATE COMPLETE: Lead ${leadId} updated with ${pointsEarned} points`);
      } else {
        console.log(`❌ NO MANUAL PROGRESSION: Lead ${leadId} not using manual progression or not active`);
      }
    } catch (manualProgressionError) {
      // Don't fail the main completion if manual progression update fails
      console.warn("❌ MANUAL PROGRESSION UPDATE FAILED:", manualProgressionError);
    }
    
    res.status(201).json(execution);
  } catch (error: any) {
    console.error("Error completing lead activity:", error);
    res.status(400).json({ error: error.message || "Failed to complete lead activity" });
  }
});

// GET /api/lead-progression/tracking/:leadId - Get lead progression tracking data
router.get("/tracking/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    
    const trackingData = await storage.leadProgression.getLeadProgressionTracking(leadId);
    res.json(trackingData);
  } catch (error: any) {
    console.error("Error fetching lead progression tracking:", error);
    res.status(500).json({ error: "Failed to fetch lead progression tracking" });
  }
});

// POST /api/lead-progression/execute-activity - Start an activity for a lead
router.post("/execute-activity", async (req, res) => {
  try {
    const validatedData = insertLeadActivityExecutionSchema.parse(req.body);
    const execution = await storage.leadProgression.createLeadActivityExecution({
      ...validatedData,
      startedAt: new Date(),
      completedBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(execution);
  } catch (error: any) {
    console.error("Error executing lead activity:", error);
    res.status(400).json({ error: error.message || "Failed to execute lead activity" });
  }
});

// POST /api/lead-progression/complete-activity - Complete an activity for a lead
router.post("/complete-activity", async (req, res) => {
  try {
    const { leadId, activityId, phaseTrackingId, pointsEarned, notes, templateData } = req.body;
    
    const execution = await storage.leadProgression.completeLeadActivity({
      leadId,
      activityId,
      phaseTrackingId,
      status: 'completed',
      pointsEarned,
      notes,
      templateData,
      completedBy: 1, // TODO: Get from authenticated user
      completedAt: new Date(),
    });
    
    res.status(201).json(execution);
  } catch (error: any) {
    console.error("Error completing lead activity:", error);
    res.status(400).json({ error: error.message || "Failed to complete lead activity" });
  }
});

// POST /api/lead-progression/execute-action - Execute an action for a lead
router.post("/execute-action", async (req, res) => {
  try {
    const validatedData = insertLeadActionExecutionSchema.parse(req.body);
    const execution = await storage.leadProgression.createLeadActionExecution({
      ...validatedData,
      executedBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(execution);
  } catch (error: any) {
    console.error("Error executing lead action:", error);
    res.status(400).json({ error: error.message || "Failed to execute lead action" });
  }
});

// PUT /api/lead-progression/activity-executions/:id - Update activity execution
router.put("/activity-executions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updates = req.body;
    
    const execution = await storage.leadProgression.updateLeadActivityExecution(id, updates);
    res.json(execution);
  } catch (error: any) {
    console.error("Error updating lead activity execution:", error);
    res.status(400).json({ error: error.message || "Failed to update lead activity execution" });
  }
});

// GET /api/lead-progression/action-executions/:activityExecutionId - Get action executions for an activity
router.get("/action-executions/:activityExecutionId", async (req, res) => {
  try {
    const activityExecutionId = parseInt(req.params.activityExecutionId);
    const executions = await storage.leadProgression.getLeadActionExecutions(activityExecutionId);
    res.json(executions);
  } catch (error) {
    console.error("Error fetching lead action executions:", error);
    res.status(500).json({ error: "Failed to fetch lead action executions" });
  }
});

// POST /api/lead-progression/execute-action - Execute an action for a lead
router.post("/execute-action", async (req, res) => {
  try {
    const validatedData = insertLeadActionExecutionSchema.parse(req.body);
    const execution = await storage.leadProgression.createLeadActionExecution({
      ...validatedData,
      executedBy: 1, // TODO: Get from authenticated user
    });
    res.status(201).json(execution);
  } catch (error: any) {
    console.error("Error executing lead action:", error);
    res.status(400).json({ error: error.message || "Failed to execute lead action" });
  }
});

// GET /api/lead-progression/stats - Get lead progression statistics
router.get("/stats", async (req, res) => {
  try {
    const stats = await storage.leadProgression.getLeadProgressionStats();
    res.json(stats);
  } catch (error) {
    console.error("Error fetching lead progression stats:", error);
    res.status(500).json({ error: "Failed to fetch lead progression stats" });
  }
});

// ===============================
// Phase-Stage Mapping Routes
// ===============================

// GET /api/lead-progression/validate-lead-stages - Validate lead stages configuration
router.get("/validate-lead-stages", async (req, res) => {
  try {
    const validation = await storage.leadProgression.validateLeadStagesConfiguration();
    res.json(validation);
  } catch (error) {
    console.error("Error validating lead stages configuration:", error);
    res.status(500).json({ error: "Failed to validate lead stages configuration" });
  }
});

// GET /api/lead-progression/phase-stages - Get all phase-stage mappings
router.get("/phase-stages", async (req, res) => {
  try {
    const phaseId = req.query.phaseId ? parseInt(req.query.phaseId as string) : undefined;
    const mappings = await storage.leadProgression.getPhaseStageMapping(phaseId);
    res.json(mappings);
  } catch (error) {
    console.error("Error fetching phase-stage mappings:", error);
    res.status(500).json({ error: "Failed to fetch phase-stage mappings" });
  }
});

// GET /api/lead-progression/phases/:phaseId/available-stages - Get available stages for a phase
router.get("/phases/:phaseId/available-stages", async (req, res) => {
  try {
    const phaseId = parseInt(req.params.phaseId);
    const stages = await storage.leadProgression.getAvailableStagesForPhase(phaseId);
    res.json(stages);
  } catch (error) {
    console.error("Error fetching available stages for phase:", error);
    res.status(500).json({ error: "Failed to fetch available stages for phase" });
  }
});

// POST /api/lead-progression/phases/:phaseId/stages/:stageId - Add stage to phase
router.post("/phases/:phaseId/stages/:stageId", async (req, res) => {
  try {
    const phaseId = parseInt(req.params.phaseId);
    const stageId = parseInt(req.params.stageId);
    const { sortOrder = 0, minPointsToStage = 0 } = req.body;
    const userId = 1; // TODO: Get from authenticated user

    const mapping = await storage.leadProgression.addStageToPhase(phaseId, stageId, sortOrder, userId, minPointsToStage);
    res.status(201).json(mapping);
  } catch (error: any) {
    console.error("Error adding stage to phase:", error);
    res.status(400).json({ error: error.message || "Failed to add stage to phase" });
  }
});

// DELETE /api/lead-progression/phases/:phaseId/stages/:stageId - Remove stage from phase
router.delete("/phases/:phaseId/stages/:stageId", async (req, res) => {
  try {
    const phaseId = parseInt(req.params.phaseId);
    const stageId = parseInt(req.params.stageId);

    await storage.leadProgression.removeStageFromPhase(phaseId, stageId);
    res.status(204).send();
  } catch (error) {
    console.error("Error removing stage from phase:", error);
    res.status(500).json({ error: "Failed to remove stage from phase" });
  }
});

// PUT /api/lead-progression/phase-stages/:id - Update phase-stage mapping
router.put("/phase-stages/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updateData = req.body;

    const mapping = await storage.leadProgression.updatePhaseStageMapping(id, updateData);
    res.json(mapping);
  } catch (error: any) {
    console.error("Error updating phase-stage mapping:", error);
    res.status(400).json({ error: error.message || "Failed to update phase-stage mapping" });
  }
});

// GET /api/lead-progression/execution-details/:id - Get activity execution details
router.get("/execution-details/:id", async (req, res) => {
  try {
    const executionId = parseInt(req.params.id);
    const executionDetails = await storage.leadProgression.getActivityExecutionDetails(executionId);
    
    if (!executionDetails) {
      return res.status(404).json({ error: "Execution details not found" });
    }
    
    res.json(executionDetails);
  } catch (error: any) {
    console.error("Error fetching execution details:", error);
    res.status(500).json({ error: "Failed to fetch execution details" });
  }
});

// POST /api/lead-progression/send-email - Send email through progression system
router.post("/send-email", async (req, res) => {
  try {
    const { leadId, recipientEmail, subject, body, activityId, trackingId } = req.body;
    
    if (!leadId || !recipientEmail || !subject || !body) {
      return res.status(400).json({ error: "Missing required fields: leadId, recipientEmail, subject, body" });
    }

    // Get lead details for context
    const lead = await storage.leads.getLeadById(leadId);
    if (!lead) {
      return res.status(404).json({ error: "Lead not found" });
    }

    // Initialize email service and send email
    const emailService = new EmailService();
    const emailResult = await emailService.sendEmail({
      to: recipientEmail,
      subject: subject,
      html: body,
      text: body.replace(/<[^>]*>/g, ''), // Strip HTML for plain text version
      metadata: {
        leadId: leadId,
        activityId: activityId,
        trackingId: trackingId,
        source: 'lead_progression'
      }
    });

    if (!emailResult.success) {
      return res.status(500).json({ 
        error: "Failed to send email", 
        details: emailResult.error 
      });
    }

    // Log email to inbox system for tracking
    try {
      await storage.email.createEmailMessage({
        subject: subject,
        sender: emailResult.fromEmail || 'crm@system.com',
        recipient: recipientEmail,
        body: body.replace(/<[^>]*>/g, ''), // Plain text version
        htmlBody: body,
        messageId: emailResult.messageId,
        isRead: true, // Mark as read since it was sent by the user
        source: 'sent',
        leadId: leadId,
        activityId: activityId,
        sentAt: new Date()
      });
    } catch (emailLogError) {
      console.warn("Failed to log email to inbox:", emailLogError);
      // Continue execution - email was sent successfully even if logging failed
    }

    res.json({
      success: true,
      messageId: emailResult.messageId,
      sentAt: new Date().toISOString(),
      message: "Email sent and logged successfully"
    });

  } catch (error: any) {
    console.error("Error sending email through progression system:", error);
    res.status(500).json({ 
      error: "Failed to send email", 
      details: error.message 
    });
  }
});

// GET /api/lead-progression/activities-with-dependencies - Get all activities with dependency information (for setup)
router.get("/activities-with-dependencies", async (req, res) => {
  try {
    const activities = await storage.leadProgression.getActivitiesWithDependencies();
    res.json(activities);
  } catch (error) {
    console.error('Error fetching activities with dependencies:', error);
    res.status(500).json({ error: 'Failed to fetch activities with dependencies' });
  }
});

// PUT /api/lead-progression/activities/:activityId/dependency - Update activity dependency configuration
router.put("/activities/:activityId/dependency", async (req, res) => {
  try {
    const { activityId } = req.params;
    const { dependsOnActivityId, dependencyType, isIndependent } = req.body;
    
    await storage.leadProgression.updateActivityDependency(
      parseInt(activityId),
      dependsOnActivityId ? parseInt(dependsOnActivityId) : null,
      dependencyType,
      isIndependent
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating activity dependency:', error);
    res.status(500).json({ error: 'Failed to update activity dependency' });
  }
});

// DELETE /api/lead-progression/activities/:activityId/dependency - Remove activity dependency
router.delete("/activities/:activityId/dependency", async (req, res) => {
  try {
    const { activityId } = req.params;
    
    await storage.leadProgression.updateActivityDependency(
      parseInt(activityId),
      null,
      null,
      false
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error removing activity dependency:', error);
    res.status(500).json({ error: 'Failed to remove activity dependency' });
  }
});

// ===============================
// Development Helper Routes (Only for development)
// ===============================

// DELETE /api/lead-progression/reset/:leadId - Reset all progression data for a lead (development only)
router.delete("/reset/:leadId", async (req, res) => {
  try {
    // Only allow in development environment
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: "This endpoint is only available in development mode" });
    }

    const leadId = parseInt(req.params.leadId);
    if (isNaN(leadId)) {
      return res.status(400).json({ error: "Invalid lead ID" });
    }

    // Delete ALL progression-related data for this lead (both configured and manual)
    await storage.leadProgression.resetLeadProgression(leadId);
    await storage.manualProgression.resetManualProgressionForLead(leadId);
    
    res.json({ message: "Lead progression data reset successfully (both configured and manual)" });
  } catch (error) {
    console.error("Error resetting lead progression:", error);
    res.status(500).json({ error: "Failed to reset lead progression data" });
  }
});

// ===============================
// System Phase Configuration Routes
// ===============================

// GET /api/lead-progression/system-config - Get system phase configuration
router.get("/system-config", async (req, res) => {
  try {
    const config = await storage.leadProgression.getSystemPhaseConfig();
    res.json(config);
  } catch (error) {
    console.error("Error fetching system phase config:", error);
    res.status(500).json({ error: "Failed to fetch system phase configuration" });
  }
});

// POST /api/lead-progression/system-config - Create or update system phase configuration
router.post("/system-config", async (req, res) => {
  try {
    const userId = 1; // TODO: Get from session/auth
    const validatedData = insertSystemPhaseConfigSchema.parse(req.body);
    
    const existingConfig = await storage.leadProgression.getSystemPhaseConfig();
    let config;
    
    if (existingConfig) {
      config = await storage.leadProgression.updateSystemPhaseConfig(existingConfig.id, {
        ...validatedData,
        updatedBy: userId
      });
    } else {
      config = await storage.leadProgression.createSystemPhaseConfig({
        ...validatedData,
        updatedBy: userId
      });
    }
    
    // If switching to system_default, initialize the default phases
    if (validatedData.phaseUsageMode === 'system_default') {
      await storage.leadProgression.initializeSystemDefaultPhases(userId);
    }
    
    res.json(config);
  } catch (error) {
    console.error("Error creating/updating system phase config:", error);
    res.status(500).json({ error: "Failed to create/update system phase configuration" });
  }
});

// POST /api/lead-progression/initialize-default-phases - Initialize system default phases
router.post("/initialize-default-phases", async (req, res) => {
  try {
    const userId = 1; // TODO: Get from session/auth
    const phases = await storage.leadProgression.initializeSystemDefaultPhases(userId);
    res.json(phases);
  } catch (error) {
    console.error("Error initializing default phases:", error);
    res.status(500).json({ error: "Failed to initialize system default phases" });
  }
});

// POST /api/lead-progression/set-starting-phase/:phaseId - Set starting phase
router.post("/set-starting-phase/:phaseId", async (req, res) => {
  try {
    const phaseId = parseInt(req.params.phaseId);
    if (isNaN(phaseId)) {
      return res.status(400).json({ error: "Invalid phase ID" });
    }
    
    await storage.leadProgression.setStartingPhase(phaseId);
    res.json({ message: "Starting phase set successfully" });
  } catch (error) {
    console.error("Error setting starting phase:", error);
    res.status(500).json({ error: "Failed to set starting phase" });
  }
});

// GET /api/lead-progression/starting-phase - Get starting phase
router.get("/starting-phase", async (req, res) => {
  try {
    const phase = await storage.leadProgression.getStartingPhase();
    res.json(phase);
  } catch (error) {
    console.error("Error fetching starting phase:", error);
    res.status(500).json({ error: "Failed to fetch starting phase" });
  }
});

export default router;