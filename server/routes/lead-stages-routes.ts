import express from "express";
import { leadStageStorage } from "../storage/storage-lead-stages";
import { insertLeadStageSchema, updateLeadStageSchema } from "../../shared/schema.js";
import { z } from "zod";

const router = express.Router();

// Get all lead stages
router.get("/", async (req, res) => {
  try {
    const search = req.query.search as string | undefined;
    const endStages = req.query.endStages === 'true';
    const leadStages = await leadStageStorage.getAllLeadStages(search, endStages);
    res.json(leadStages);
  } catch (error) {
    console.error("Error fetching lead stages:", error);
    res.status(500).json({ error: "Failed to fetch lead stages" });
  }
});

// Get lead stage statistics
router.get("/stats", async (req, res) => {
  try {
    const stats = await leadStageStorage.getLeadStageStats();
    res.json(stats);
  } catch (error) {
    console.error("Error fetching lead stage stats:", error);
    res.status(500).json({ error: "Failed to fetch lead stage statistics" });
  }
});

// Get lead stage by ID
router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid lead stage ID" });
    }

    const leadStage = await leadStageStorage.getLeadStageById(id);
    if (!leadStage) {
      return res.status(404).json({ error: "Lead stage not found" });
    }

    res.json(leadStage);
  } catch (error) {
    console.error("Error fetching lead stage:", error);
    res.status(500).json({ error: "Failed to fetch lead stage" });
  }
});

// Create new lead stage
router.post("/", async (req, res) => {
  try {
    const validatedData = insertLeadStageSchema.parse(req.body);
    const leadStage = await leadStageStorage.createLeadStage(validatedData);
    res.status(201).json(leadStage);
  } catch (error) {
    console.error("Error creating lead stage:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: error.errors 
      });
    }
    if (error instanceof Error && error.message.includes("already exists")) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: "Failed to create lead stage" });
  }
});

// Update lead stage
router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid lead stage ID" });
    }

    const validatedData = updateLeadStageSchema.parse(req.body);
    const leadStage = await leadStageStorage.updateLeadStage(id, validatedData);
    res.json(leadStage);
  } catch (error) {
    console.error("Error updating lead stage:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: error.errors 
      });
    }
    if (error instanceof Error && error.message.includes("not found")) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: "Failed to update lead stage" });
  }
});

// Delete lead stage (soft delete)
router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid lead stage ID" });
    }

    await leadStageStorage.deleteLeadStage(id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting lead stage:", error);
    if (error instanceof Error && error.message.includes("not found")) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: "Failed to delete lead stage" });
  }
});

// Reorder lead stages
router.post("/reorder", async (req, res) => {
  try {
    const { orderedIds } = req.body;
    if (!Array.isArray(orderedIds) || orderedIds.some(id => typeof id !== 'number')) {
      return res.status(400).json({ error: "Invalid ordered IDs format" });
    }

    await leadStageStorage.reorderLeadStages(orderedIds);
    res.status(204).send();
  } catch (error) {
    console.error("Error reordering lead stages:", error);
    res.status(500).json({ error: "Failed to reorder lead stages" });
  }
});

// Update required activities for a lead stage
router.put("/:id/required-activities", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid lead stage ID" });
    }

    const { requiredActivities } = req.body;
    
    // Validate that requiredActivities is an array of numbers
    if (!Array.isArray(requiredActivities) || !requiredActivities.every(id => typeof id === 'number')) {
      return res.status(400).json({ error: "Required activities must be an array of activity IDs" });
    }

    const updatedStage = await leadStageStorage.updateRequiredActivities(id, requiredActivities);
    if (!updatedStage) {
      return res.status(404).json({ error: "Lead stage not found" });
    }

    res.json(updatedStage);
  } catch (error) {
    console.error("Error updating required activities:", error);
    res.status(500).json({ error: "Failed to update required activities" });
  }
});

export default router;