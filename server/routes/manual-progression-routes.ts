import { Router } from "express";
import { storage } from "../storage";
import { 
  insertManualProgressionConfigSchema,
  updateManualProgressionConfigSchema,
  insertManualProgressionPhaseSchema,
  updateManualProgressionPhaseSchema,
  insertManualProgressionStageRequirementSchema,
  updateManualProgressionStageRequirementSchema,
  insertManualProgressionActivityScoringSchema,
  updateManualProgressionActivityScoringSchema,
  insertManualProgressionActivitiesSchema,
  updateManualProgressionActivitiesSchema,
  insertManualProgressionLeadTrackingSchema,
  updateManualProgressionLeadTrackingSchema,
  insertManualProgressionActivityLogSchema
} from "../../shared/schema";

const router = Router();

// ===============================
// Manual Progression Configuration Routes
// ===============================

// GET /api/manual-progression/config - Get manual progression configuration
router.get("/config", async (req, res) => {
  try {
    const config = await storage.manualProgression.getManualProgressionConfig();
    res.json(config);
  } catch (error) {
    console.error("Error fetching manual progression config:", error);
    res.status(500).json({ error: "Failed to fetch manual progression config" });
  }
});

// POST /api/manual-progression/config - Create or update manual progression configuration
router.post("/config", async (req, res) => {
  try {
    const existingConfig = await storage.manualProgression.getManualProgressionConfig();
    
    if (existingConfig) {
      // Update existing config
      const validatedData = updateManualProgressionConfigSchema.parse({
        ...req.body,
        updatedBy: (req as any).user?.id || 1
      });
      const updatedConfig = await storage.manualProgression.updateManualProgressionConfig(validatedData);
      res.json(updatedConfig);
    } else {
      // Create new config
      const validatedData = insertManualProgressionConfigSchema.parse({
        ...req.body,
        createdBy: (req as any).user?.id || 1
      });
      const newConfig = await storage.manualProgression.createManualProgressionConfig(validatedData);
      res.status(201).json(newConfig);
    }
  } catch (error) {
    console.error("Error saving manual progression config:", error);
    res.status(500).json({ error: "Failed to save manual progression config" });
  }
});

// ===============================
// Manual Progression Phases Routes
// ===============================

// GET /api/manual-progression/phases - Get all manual progression phases
router.get("/phases", async (req, res) => {
  try {
    const phases = await storage.manualProgression.getManualProgressionPhases();
    res.json(phases);
  } catch (error) {
    console.error("Error fetching manual progression phases:", error);
    res.status(500).json({ error: "Failed to fetch manual progression phases" });
  }
});

// GET /api/manual-progression/available-phases - Get available phases from configured flow
router.get("/available-phases", async (req, res) => {
  try {
    const phases = await storage.leadProgression.getLeadProgressionPhases();
    res.json(phases);
  } catch (error) {
    console.error("Error fetching available phases:", error);
    res.status(500).json({ error: "Failed to fetch available phases" });
  }
});

// POST /api/manual-progression/phases - Create manual progression phase
router.post("/phases", async (req, res) => {
  try {
    const validatedData = insertManualProgressionPhaseSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    const newPhase = await storage.manualProgression.createManualProgressionPhase(validatedData);
    res.status(201).json(newPhase);
  } catch (error) {
    console.error("Error creating manual progression phase:", error);
    res.status(500).json({ error: "Failed to create manual progression phase" });
  }
});

// PUT /api/manual-progression/phases/:id - Update manual progression phase
router.put("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateManualProgressionPhaseSchema.parse({
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    });
    const updatedPhase = await storage.manualProgression.updateManualProgressionPhase(id, validatedData);
    res.json(updatedPhase);
  } catch (error) {
    console.error("Error updating manual progression phase:", error);
    res.status(500).json({ error: "Failed to update manual progression phase" });
  }
});

// DELETE /api/manual-progression/phases/:id - Delete manual progression phase
router.delete("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.manualProgression.deleteManualProgressionPhase(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting manual progression phase:", error);
    res.status(500).json({ error: "Failed to delete manual progression phase" });
  }
});

// GET /api/manual-progression/phases/:id - Get specific manual progression phase
router.get("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const phase = await storage.manualProgression.getManualProgressionPhaseById(id);
    
    if (!phase) {
      return res.status(404).json({ error: "Manual progression phase not found" });
    }
    
    res.json(phase);
  } catch (error) {
    console.error("Error fetching manual progression phase:", error);
    res.status(500).json({ error: "Failed to fetch manual progression phase" });
  }
});

// POST /api/manual-progression/phases - Create new manual progression phase
router.post("/phases", async (req, res) => {
  try {
    const validatedData = insertManualProgressionPhaseSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    
    const phase = await storage.manualProgression.createManualProgressionPhase(validatedData);
    res.status(201).json(phase);
  } catch (error) {
    console.error("Error creating manual progression phase:", error);
    res.status(500).json({ error: "Failed to create manual progression phase" });
  }
});

// PUT /api/manual-progression/phases/:id - Update manual progression phase
router.put("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateManualProgressionPhaseSchema.parse({
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    });
    
    const phase = await storage.manualProgression.updateManualProgressionPhase(id, validatedData);
    res.json(phase);
  } catch (error) {
    console.error("Error updating manual progression phase:", error);
    res.status(500).json({ error: "Failed to update manual progression phase" });
  }
});

// DELETE /api/manual-progression/phases/:id - Delete manual progression phase
router.delete("/phases/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = await storage.manualProgression.deleteManualProgressionPhase(id);
    
    if (!success) {
      return res.status(404).json({ error: "Manual progression phase not found" });
    }
    
    res.json({ message: "Manual progression phase deleted successfully" });
  } catch (error) {
    console.error("Error deleting manual progression phase:", error);
    res.status(500).json({ error: "Failed to delete manual progression phase" });
  }
});

// ===============================
// Manual Progression Stage Requirements Routes
// ===============================

// GET /api/manual-progression/stage-requirements - Get stage requirements
router.get("/stage-requirements", async (req, res) => {
  try {
    const manualPhaseId = req.query.manualPhaseId ? parseInt(req.query.manualPhaseId as string) : undefined;
    const requirements = await storage.manualProgression.getManualProgressionStageRequirements(manualPhaseId);
    res.json(requirements);
  } catch (error) {
    console.error("Error fetching manual progression stage requirements:", error);
    res.status(500).json({ error: "Failed to fetch manual progression stage requirements" });
  }
});

// POST /api/manual-progression/stage-requirements - Create stage requirement
router.post("/stage-requirements", async (req, res) => {
  try {
    const validatedData = insertManualProgressionStageRequirementSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    
    const requirement = await storage.manualProgression.createManualProgressionStageRequirement(validatedData);
    res.status(201).json(requirement);
  } catch (error) {
    console.error("Error creating manual progression stage requirement:", error);
    res.status(500).json({ error: "Failed to create manual progression stage requirement" });
  }
});

// PUT /api/manual-progression/stage-requirements/:id - Update stage requirement
router.put("/stage-requirements/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateManualProgressionStageRequirementSchema.parse({
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    });
    
    const requirement = await storage.manualProgression.updateManualProgressionStageRequirement(id, validatedData);
    res.json(requirement);
  } catch (error) {
    console.error("Error updating manual progression stage requirement:", error);
    res.status(500).json({ error: "Failed to update manual progression stage requirement" });
  }
});

// DELETE /api/manual-progression/stage-requirements/:id - Delete stage requirement
router.delete("/stage-requirements/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = await storage.manualProgression.deleteManualProgressionStageRequirement(id);
    
    if (!success) {
      return res.status(404).json({ error: "Manual progression stage requirement not found" });
    }
    
    res.json({ message: "Manual progression stage requirement deleted successfully" });
  } catch (error) {
    console.error("Error deleting manual progression stage requirement:", error);
    res.status(500).json({ error: "Failed to delete manual progression stage requirement" });
  }
});

// ===============================
// Manual Progression Activity Scoring Routes
// ===============================

// GET /api/manual-progression/activity-scoring - Get activity scoring configuration
router.get("/activity-scoring", async (req, res) => {
  try {
    const scoring = await storage.manualProgression.getManualProgressionActivityScoring();
    res.json(scoring);
  } catch (error) {
    console.error("Error fetching manual progression activity scoring:", error);
    res.status(500).json({ error: "Failed to fetch manual progression activity scoring" });
  }
});

// GET /api/manual-progression/activity-scoring/:id - Get specific activity scoring
router.get("/activity-scoring/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const scoring = await storage.manualProgression.getManualProgressionActivityScoringById(id);
    
    if (!scoring) {
      return res.status(404).json({ error: "Manual progression activity scoring not found" });
    }
    
    res.json(scoring);
  } catch (error) {
    console.error("Error fetching manual progression activity scoring:", error);
    res.status(500).json({ error: "Failed to fetch manual progression activity scoring" });
  }
});

// POST /api/manual-progression/activity-scoring - Create activity scoring
router.post("/activity-scoring", async (req, res) => {
  try {
    const validatedData = insertManualProgressionActivityScoringSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    
    const scoring = await storage.manualProgression.createManualProgressionActivityScoring(validatedData);
    res.status(201).json(scoring);
  } catch (error) {
    console.error("Error creating manual progression activity scoring:", error);
    res.status(500).json({ error: "Failed to create manual progression activity scoring" });
  }
});

// PUT /api/manual-progression/activity-scoring/:id - Update activity scoring
router.put("/activity-scoring/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateManualProgressionActivityScoringSchema.parse({
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    });
    
    const scoring = await storage.manualProgression.updateManualProgressionActivityScoring(id, validatedData);
    res.json(scoring);
  } catch (error) {
    console.error("Error updating manual progression activity scoring:", error);
    res.status(500).json({ error: "Failed to update manual progression activity scoring" });
  }
});

// DELETE /api/manual-progression/activity-scoring/:id - Delete activity scoring
router.delete("/activity-scoring/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = await storage.manualProgression.deleteManualProgressionActivityScoring(id);
    
    if (!success) {
      return res.status(404).json({ error: "Manual progression activity scoring not found" });
    }
    
    res.json({ message: "Manual progression activity scoring deleted successfully" });
  } catch (error) {
    console.error("Error deleting manual progression activity scoring:", error);
    res.status(500).json({ error: "Failed to delete manual progression activity scoring" });
  }
});

// ===============================
// Manual Progression Lead Tracking Routes
// ===============================

// GET /api/manual-progression/lead-tracking - Get lead tracking data
router.get("/lead-tracking", async (req, res) => {
  try {
    const leadId = req.query.leadId ? parseInt(req.query.leadId as string) : undefined;
    const tracking = await storage.manualProgression.getManualProgressionLeadTracking(leadId);
    res.json(tracking);
  } catch (error) {
    console.error("Error fetching manual progression lead tracking:", error);
    res.status(500).json({ error: "Failed to fetch manual progression lead tracking" });
  }
});

// POST /api/manual-progression/lead-tracking - Create lead tracking
router.post("/lead-tracking", async (req, res) => {
  try {
    const validatedData = insertManualProgressionLeadTrackingSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    
    const tracking = await storage.manualProgression.createManualProgressionLeadTracking(validatedData);
    res.status(201).json(tracking);
  } catch (error) {
    console.error("Error creating manual progression lead tracking:", error);
    res.status(500).json({ error: "Failed to create manual progression lead tracking" });
  }
});

// PUT /api/manual-progression/lead-tracking/:id - Update lead tracking
router.put("/lead-tracking/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateManualProgressionLeadTrackingSchema.parse({
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    });
    
    const tracking = await storage.manualProgression.updateManualProgressionLeadTracking(id, validatedData);
    res.json(tracking);
  } catch (error) {
    console.error("Error updating manual progression lead tracking:", error);
    res.status(500).json({ error: "Failed to update manual progression lead tracking" });
  }
});

// ===============================
// Manual Progression Score Updates
// ===============================

// POST /api/manual-progression/update-scores - Update lead scores after activity completion
router.post("/update-scores", async (req, res) => {
  try {
    const { leadId, activityPoints } = req.body;
    
    if (!leadId || activityPoints === undefined) {
      return res.status(400).json({ error: "leadId and activityPoints are required" });
    }
    
    await storage.manualProgression.updateManualProgressionScoresForLead(leadId, activityPoints);
    res.json({ message: "Manual progression scores updated successfully" });
  } catch (error) {
    console.error("Error updating manual progression scores:", error);
    res.status(500).json({ error: "Failed to update manual progression scores" });
  }
});

// ===============================
// Manual Progression Activity Log Routes
// ===============================

// GET /api/manual-progression/activity-log - Get activity logs
router.get("/activity-log", async (req, res) => {
  try {
    const leadTrackingId = req.query.leadTrackingId ? parseInt(req.query.leadTrackingId as string) : undefined;
    const logs = await storage.manualProgression.getManualProgressionActivityLog(leadTrackingId);
    res.json(logs);
  } catch (error) {
    console.error("Error fetching manual progression activity log:", error);
    res.status(500).json({ error: "Failed to fetch manual progression activity log" });
  }
});

// POST /api/manual-progression/activity-log - Create activity log entry
router.post("/activity-log", async (req, res) => {
  try {
    const validatedData = insertManualProgressionActivityLogSchema.parse({
      ...req.body,
      completedBy: (req as any).user?.id || 1
    });
    
    const log = await storage.manualProgression.createManualProgressionActivityLog(validatedData);
    
    // Update manual progression scores after activity completion
    try {
      // Get the lead ID from the lead tracking data
      const leadTracking = await storage.manualProgression.getManualProgressionLeadTrackingById(validatedData.leadTrackingId);
      if (leadTracking && leadTracking.leadId) {
        await storage.manualProgression.updateManualProgressionScoresForLead(leadTracking.leadId, validatedData.pointsAwarded || 0);
        console.log(`Updated manual progression scores for lead ${leadTracking.leadId} with ${validatedData.pointsAwarded || 0} points`);
      }
    } catch (scoreUpdateError) {
      // Don't fail the activity log creation if score update fails
      console.warn("Failed to update manual progression scores after activity log creation:", scoreUpdateError);
    }
    
    res.status(201).json(log);
  } catch (error) {
    console.error("Error creating manual progression activity log:", error);
    res.status(500).json({ error: "Failed to create manual progression activity log" });
  }
});

// ===============================
// Manual Progression Activities Routes
// ===============================

// GET /api/manual-progression/activities - Get all manual activities
router.get("/activities", async (req, res) => {
  try {
    const activities = await storage.manualProgression.getManualProgressionActivities();
    res.json(activities);
  } catch (error) {
    console.error("Error fetching manual progression activities:", error);
    res.status(500).json({ error: "Failed to fetch manual progression activities" });
  }
});

// POST /api/manual-progression/activities - Create manual activity
router.post("/activities", async (req, res) => {
  try {
    const validatedData = insertManualProgressionActivitiesSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    
    const activity = await storage.manualProgression.createManualProgressionActivity(validatedData);
    res.status(201).json(activity);
  } catch (error) {
    console.error("Error creating manual progression activity:", error);
    res.status(500).json({ error: "Failed to create manual progression activity" });
  }
});

// PUT /api/manual-progression/activities/:id - Update manual activity
router.put("/activities/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateManualProgressionActivitiesSchema.parse({
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    });
    
    const activity = await storage.manualProgression.updateManualProgressionActivity(id, validatedData);
    res.json(activity);
  } catch (error) {
    console.error("Error updating manual progression activity:", error);
    res.status(500).json({ error: "Failed to update manual progression activity" });
  }
});

// DELETE /api/manual-progression/activities/:id - Delete manual activity
router.delete("/activities/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = await storage.manualProgression.deleteManualProgressionActivity(id);
    
    if (!success) {
      return res.status(404).json({ error: "Manual progression activity not found" });
    }
    
    res.json({ message: "Manual progression activity deleted successfully" });
  } catch (error) {
    console.error("Error deleting manual progression activity:", error);
    res.status(500).json({ error: "Failed to delete manual progression activity" });
  }
});

// ===============================
// Manual Progression Action Results Routes
// ===============================

// GET /api/manual-progression/action-results - Get all manual action results
router.get("/action-results", async (req, res) => {
  try {
    const actionResults = await storage.manualProgression.getManualProgressionActionResults();
    res.json(actionResults);
  } catch (error) {
    console.error("Error fetching manual progression action results:", error);
    res.status(500).json({ error: "Failed to fetch manual progression action results" });
  }
});

// POST /api/manual-progression/action-results - Create manual action result
router.post("/action-results", async (req, res) => {
  try {
    const validatedData = {
      ...req.body,
      createdBy: (req as any).user?.id || 1
    };
    
    const actionResult = await storage.manualProgression.createManualProgressionActionResult(validatedData);
    res.status(201).json(actionResult);
  } catch (error) {
    console.error("Error creating manual progression action result:", error);
    res.status(500).json({ error: "Failed to create manual progression action result" });
  }
});

// PUT /api/manual-progression/action-results/:id - Update manual action result
router.put("/action-results/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = {
      ...req.body,
      updatedBy: (req as any).user?.id || 1
    };
    
    const actionResult = await storage.manualProgression.updateManualProgressionActionResult(id, validatedData);
    res.json(actionResult);
  } catch (error) {
    console.error("Error updating manual progression action result:", error);
    res.status(500).json({ error: "Failed to update manual progression action result" });
  }
});

// DELETE /api/manual-progression/action-results/:id - Delete manual action result
router.delete("/action-results/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = await storage.manualProgression.deleteManualProgressionActionResult(id);
    
    if (!success) {
      return res.status(404).json({ error: "Manual progression action result not found" });
    }
    
    res.json({ message: "Manual progression action result deleted successfully" });
  } catch (error) {
    console.error("Error deleting manual progression action result:", error);
    res.status(500).json({ error: "Failed to delete manual progression action result" });
  }
});

// ===============================
// Manual Progression Statistics Routes
// ===============================

// GET /api/manual-progression/stats - Get manual progression statistics
router.get("/stats", async (req, res) => {
  try {
    const stats = await storage.manualProgression.getManualProgressionStats();
    res.json(stats);
  } catch (error) {
    console.error("Error fetching manual progression stats:", error);
    res.status(500).json({ error: "Failed to fetch manual progression stats" });
  }
});

// GET /api/manual-progression/available-phases - Get available phases for manual progression
router.get("/available-phases", async (req, res) => {
  try {
    const phases = await storage.manualProgression.getAvailablePhasesForManualProgression();
    res.json(phases);
  } catch (error) {
    console.error("Error fetching available phases:", error);
    res.status(500).json({ error: "Failed to fetch available phases" });
  }
});

// POST /api/manual-progression/start - Start manual progression for a lead
router.post("/start", async (req, res) => {
  try {
    const { leadId, status = 'active' } = req.body;
    
    if (!leadId) {
      return res.status(400).json({ error: "Lead ID is required" });
    }

    // Check if manual progression is already started for this lead
    const existingTracking = await storage.manualProgression.getManualProgressionLeadTracking(leadId);
    
    if (existingTracking && existingTracking.length > 0) {
      return res.status(400).json({ error: "Manual progression already started for this lead" });
    }

    // Get the first manual progression phase to start with
    const manualPhases = await storage.manualProgression.getManualProgressionPhases();
    
    if (manualPhases.length === 0) {
      return res.status(400).json({ error: "No manual progression phases configured" });
    }

    // Sort phases by sort order and get the first one
    const firstPhase = manualPhases.sort((a, b) => (a.phase?.sortOrder || 0) - (b.phase?.sortOrder || 0))[0];
    
    // Create the initial lead tracking record
    const trackingData = {
      leadId: parseInt(leadId),
      currentPhaseId: firstPhase.id,
      currentStageId: null, // Will be set when user manually progresses stages
      status,
      totalPoints: 0,
      createdBy: (req as any).user?.id || 1
    };

    const tracking = await storage.manualProgression.createManualProgressionLeadTracking(trackingData);
    
    res.status(201).json({
      message: "Manual progression started successfully",
      tracking,
      startedPhase: firstPhase
    });
  } catch (error) {
    console.error("Error starting manual progression:", error);
    res.status(500).json({ error: "Failed to start manual progression" });
  }
});

// ===============================
// Utility Routes
// ===============================

// GET /api/manual-progression/available-phases - Get available phases for manual progression
router.get("/available-phases", async (req, res) => {
  try {
    const phases = await storage.manualProgression.getAvailablePhasesForManualProgression();
    res.json(phases);
  } catch (error) {
    console.error("Error fetching available phases:", error);
    res.status(500).json({ error: "Failed to fetch available phases" });
  }
});

// GET /api/manual-progression/available-stages - Get available stages for manual progression
router.get("/available-stages", async (req, res) => {
  try {
    const stages = await storage.manualProgression.getAvailableStagesForManualProgression();
    res.json(stages);
  } catch (error) {
    console.error("Error fetching available stages:", error);
    res.status(500).json({ error: "Failed to fetch available stages" });
  }
});

// GET /api/manual-progression/available-activity-types - Get available activity types for scoring
router.get("/available-activity-types", async (req, res) => {
  try {
    const activityTypes = await storage.manualProgression.getAvailableActivityTypesForScoring();
    res.json(activityTypes);
  } catch (error) {
    console.error("Error fetching available activity types:", error);
    res.status(500).json({ error: "Failed to fetch available activity types" });
  }
});

export default router;