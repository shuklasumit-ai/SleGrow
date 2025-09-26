import { db } from "../db";
import { eq, and, desc, asc, count, sum, isNotNull, max, lte } from "drizzle-orm";
import {
  manualProgressionConfig,
  manualProgressionPhases,
  manualProgressionStageRequirements,
  manualProgressionActivityScoring,
  manualProgressionLeadTracking,
  manualProgressionActivities,
  manualProgressionActivityLog,
  leadProgressionPhases,
  leadStages,
  activityTypes,
  activityTemplates,
  activityTemplateActions,
  leads,
  users,
  leadCustomActivities,
  systemPhaseConfig,
  InsertManualProgressionConfig,
  UpdateManualProgressionConfig,
  InsertManualProgressionPhase,
  UpdateManualProgressionPhase,
  InsertManualProgressionStageRequirement,
  UpdateManualProgressionStageRequirement,
  InsertManualProgressionActivityScoring,
  UpdateManualProgressionActivityScoring,
  InsertManualProgressionLeadTracking,
  UpdateManualProgressionLeadTracking,
  InsertManualProgressionActivities,
  UpdateManualProgressionActivities,
  InsertManualProgressionActivityLog,
} from "../../shared/schema";

export class ManualProgressionStorage {
  // ===============================
  // Manual Progression Configuration
  // ===============================

  async getManualProgressionConfig(): Promise<any> {
    const result = await db.select().from(manualProgressionConfig).limit(1);
    return result[0] || null;
  }

  async createManualProgressionConfig(data: InsertManualProgressionConfig): Promise<any> {
    const result = await db.insert(manualProgressionConfig).values(data).returning();
    return result[0];
  }

  async updateManualProgressionConfig(data: UpdateManualProgressionConfig): Promise<any> {
    const result = await db
      .update(manualProgressionConfig)
      .set({ ...data, updatedAt: new Date() })
      .returning();
    return result[0];
  }

  // ===============================
  // Manual Progression Phases
  // ===============================

  async getManualProgressionPhases(): Promise<any[]> {
    return await db
      .select({
        id: manualProgressionPhases.id,
        phaseId: manualProgressionPhases.phaseId,
        requiredPointsToPass: manualProgressionPhases.requiredPointsToPass,
        isActive: manualProgressionPhases.isActive,
        sortOrder: manualProgressionPhases.sortOrder,
        createdBy: manualProgressionPhases.createdBy,
        updatedBy: manualProgressionPhases.updatedBy,
        createdAt: manualProgressionPhases.createdAt,
        updatedAt: manualProgressionPhases.updatedAt,
        phase: {
          id: leadProgressionPhases.id,
          name: leadProgressionPhases.name,
          code: leadProgressionPhases.code,
          description: leadProgressionPhases.description,
          color: leadProgressionPhases.color,
          sortOrder: leadProgressionPhases.sortOrder,
        },
      })
      .from(manualProgressionPhases)
      .leftJoin(leadProgressionPhases, eq(manualProgressionPhases.phaseId, leadProgressionPhases.id))
      .orderBy(manualProgressionPhases.sortOrder);
  }

  async getManualProgressionPhaseById(id: number): Promise<any> {
    const result = await db
      .select({
        id: manualProgressionPhases.id,
        phaseId: manualProgressionPhases.phaseId,
        requiredPointsToPass: manualProgressionPhases.requiredPointsToPass,
        isActive: manualProgressionPhases.isActive,
        sortOrder: manualProgressionPhases.sortOrder,
        createdBy: manualProgressionPhases.createdBy,
        updatedBy: manualProgressionPhases.updatedBy,
        createdAt: manualProgressionPhases.createdAt,
        updatedAt: manualProgressionPhases.updatedAt,
        phase: {
          id: leadProgressionPhases.id,
          name: leadProgressionPhases.name,
          code: leadProgressionPhases.code,
          description: leadProgressionPhases.description,
          color: leadProgressionPhases.color,
        },
      })
      .from(manualProgressionPhases)
      .leftJoin(leadProgressionPhases, eq(manualProgressionPhases.phaseId, leadProgressionPhases.id))
      .where(eq(manualProgressionPhases.id, id))
      .limit(1);
    return result[0] || null;
  }

  async createManualProgressionPhase(data: InsertManualProgressionPhase): Promise<any> {
    const result = await db.insert(manualProgressionPhases).values(data).returning();
    return result[0];
  }

  async updateManualProgressionPhase(id: number, data: UpdateManualProgressionPhase): Promise<any> {
    const result = await db
      .update(manualProgressionPhases)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(manualProgressionPhases.id, id))
      .returning();
    return result[0];
  }

  async deleteManualProgressionPhase(id: number): Promise<boolean> {
    const result = await db
      .delete(manualProgressionPhases)
      .where(eq(manualProgressionPhases.id, id))
      .returning();
    return result.length > 0;
  }

  // ===============================
  // Manual Progression Stage Requirements
  // ===============================

  async getManualProgressionStageRequirements(manualPhaseId?: number): Promise<any[]> {
    let query = db
      .select({
        id: manualProgressionStageRequirements.id,
        manualPhaseId: manualProgressionStageRequirements.manualPhaseId,
        leadStageId: manualProgressionStageRequirements.leadStageId,
        requirementType: manualProgressionStageRequirements.requirementType,
        requiredPoints: manualProgressionStageRequirements.requiredPoints,
        requiredActivityTypeId: manualProgressionStageRequirements.requiredActivityTypeId,
        requiresActivityCompletion: manualProgressionStageRequirements.requiresActivityCompletion,
        isActive: manualProgressionStageRequirements.isActive,
        sortOrder: manualProgressionStageRequirements.sortOrder,
        createdBy: manualProgressionStageRequirements.createdBy,
        updatedBy: manualProgressionStageRequirements.updatedBy,
        createdAt: manualProgressionStageRequirements.createdAt,
        updatedAt: manualProgressionStageRequirements.updatedAt,
        leadStage: {
          id: leadStages.id,
          name: leadStages.name,
          code: leadStages.code,
          description: leadStages.description,
          color: leadStages.color,
        },
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          code: activityTypes.code,
        },
      })
      .from(manualProgressionStageRequirements)
      .leftJoin(leadStages, eq(manualProgressionStageRequirements.leadStageId, leadStages.id))
      .leftJoin(activityTypes, eq(manualProgressionStageRequirements.requiredActivityTypeId, activityTypes.id))
      .orderBy(manualProgressionStageRequirements.sortOrder);

    if (manualPhaseId) {
      return await query.where(eq(manualProgressionStageRequirements.manualPhaseId, manualPhaseId));
    }

    return await query;
  }

  async createManualProgressionStageRequirement(data: InsertManualProgressionStageRequirement): Promise<any> {
    const result = await db.insert(manualProgressionStageRequirements).values(data).returning();
    return result[0];
  }

  async updateManualProgressionStageRequirement(id: number, data: UpdateManualProgressionStageRequirement): Promise<any> {
    const result = await db
      .update(manualProgressionStageRequirements)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(manualProgressionStageRequirements.id, id))
      .returning();
    return result[0];
  }

  async deleteManualProgressionStageRequirement(id: number): Promise<boolean> {
    const result = await db
      .delete(manualProgressionStageRequirements)
      .where(eq(manualProgressionStageRequirements.id, id))
      .returning();
    return result.length > 0;
  }

  // ===============================
  // Manual Progression Activity Scoring
  // ===============================

  async getManualProgressionActivityScoring(): Promise<any[]> {
    // Get activity types with their default templates and calculate total points using the correct formula
    const activityTypesWithTemplates = await db
      .select({
        id: activityTypes.id,
        name: activityTypes.name,
        code: activityTypes.code,
        description: activityTypes.description,
        color: activityTypes.color,
        icon: activityTypes.icon,
        isActive: activityTypes.isActive,
        templateId: activityTemplates.id,
        templateName: activityTemplates.name,
        isDefault: activityTemplates.isDefault,
      })
      .from(activityTypes)
      .leftJoin(
        activityTemplates, 
        and(
          eq(activityTypes.id, activityTemplates.activityTypeId),
          eq(activityTemplates.isActive, true),
          eq(activityTemplates.isDefault, true)
        )
      )
      .where(eq(activityTypes.isActive, true))
      .orderBy(activityTypes.name);

    // For each activity type, calculate points using the Activity Templates formula
    const activitiesWithPoints = await Promise.all(
      activityTypesWithTemplates.map(async (activityType) => {
        let totalPoints = 0;
        
        if (activityType.templateId) {
          // Get template actions for point calculation
          const templateActions = await db
            .select({
              id: activityTemplateActions.id,
              name: activityTemplateActions.name,
              actionType: activityTemplateActions.actionType,
              points: activityTemplateActions.points,
            })
            .from(activityTemplateActions)
            .where(eq(activityTemplateActions.templateId, activityType.templateId));

          // Calculate total points: Sum of Process actions + Max of Outcome actions
          const processActions = templateActions.filter(action => action.actionType === 'process');
          const outcomeActions = templateActions.filter(action => action.actionType === 'outcome');
          
          const processPoints = processActions.reduce((sum, action) => sum + (action.points || 0), 0);
          const maxOutcomePoints = outcomeActions.length > 0 
            ? Math.max(...outcomeActions.map(action => action.points || 0))
            : 0;
          
          totalPoints = processPoints + maxOutcomePoints;
        }

        return {
          id: activityType.id, // Use activityType.id as the scoring ID for compatibility
          activityTypeId: activityType.id,
          pointsPerActivity: totalPoints, // Keep for backward compatibility
          totalPoints: totalPoints, // New field with correct calculation
          maxActivitiesPerDay: null,
          bonusMultiplier: "1.0",
          isActive: activityType.isActive,
          activityType: {
            id: activityType.id,
            name: activityType.name,
            code: activityType.code,
            description: activityType.description,
            color: activityType.color,
            icon: activityType.icon,
          },
          templateId: activityType.templateId,
          templateName: activityType.templateName,
        };
      })
    );

    return activitiesWithPoints;
  }

  async getManualProgressionActivityScoringById(id: number): Promise<any> {
    const result = await db
      .select({
        id: manualProgressionActivityScoring.id,
        activityTypeId: manualProgressionActivityScoring.activityTypeId,
        pointsPerActivity: manualProgressionActivityScoring.pointsPerActivity,
        maxActivitiesPerDay: manualProgressionActivityScoring.maxActivitiesPerDay,
        bonusMultiplier: manualProgressionActivityScoring.bonusMultiplier,
        isActive: manualProgressionActivityScoring.isActive,
        createdBy: manualProgressionActivityScoring.createdBy,
        updatedBy: manualProgressionActivityScoring.updatedBy,
        createdAt: manualProgressionActivityScoring.createdAt,
        updatedAt: manualProgressionActivityScoring.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          code: activityTypes.code,
          description: activityTypes.description,
          color: activityTypes.color,
          icon: activityTypes.icon,
        },
      })
      .from(manualProgressionActivityScoring)
      .leftJoin(activityTypes, eq(manualProgressionActivityScoring.activityTypeId, activityTypes.id))
      .where(eq(manualProgressionActivityScoring.id, id))
      .limit(1);
    return result[0] || null;
  }

  async createManualProgressionActivityScoring(data: InsertManualProgressionActivityScoring): Promise<any> {
    const result = await db.insert(manualProgressionActivityScoring).values(data).returning();
    return result[0];
  }

  async updateManualProgressionActivityScoring(id: number, data: UpdateManualProgressionActivityScoring): Promise<any> {
    const result = await db
      .update(manualProgressionActivityScoring)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(manualProgressionActivityScoring.id, id))
      .returning();
    return result[0];
  }

  async deleteManualProgressionActivityScoring(id: number): Promise<boolean> {
    const result = await db
      .delete(manualProgressionActivityScoring)
      .where(eq(manualProgressionActivityScoring.id, id))
      .returning();
    return result.length > 0;
  }

  // ===============================
  // Manual Progression Activities
  // ===============================

  async getManualProgressionActivities(): Promise<any[]> {
    return await db
      .select({
        id: manualProgressionActivities.id,
        name: manualProgressionActivities.name,
        description: manualProgressionActivities.description,
        activityTypeId: manualProgressionActivities.activityTypeId,
        phaseId: manualProgressionActivities.phaseId,
        stageId: manualProgressionActivities.stageId,
        pointsValue: manualProgressionActivities.pointsValue,
        isRequired: manualProgressionActivities.isRequired,
        isActive: manualProgressionActivities.isActive,
        sortOrder: manualProgressionActivities.sortOrder,
        createdBy: manualProgressionActivities.createdBy,
        updatedBy: manualProgressionActivities.updatedBy,
        createdAt: manualProgressionActivities.createdAt,
        updatedAt: manualProgressionActivities.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          code: activityTypes.code,
          description: activityTypes.description,
          color: activityTypes.color,
          icon: activityTypes.icon,
        },
        phase: {
          id: leadProgressionPhases.id,
          name: leadProgressionPhases.name,
          code: leadProgressionPhases.code,
          color: leadProgressionPhases.color,
        },
        stage: {
          id: leadStages.id,
          name: leadStages.name,
          code: leadStages.code,
          color: leadStages.color,
        },
      })
      .from(manualProgressionActivities)
      .leftJoin(activityTypes, eq(manualProgressionActivities.activityTypeId, activityTypes.id))
      .leftJoin(leadProgressionPhases, eq(manualProgressionActivities.phaseId, leadProgressionPhases.id))
      .leftJoin(leadStages, eq(manualProgressionActivities.stageId, leadStages.id))
      .where(eq(manualProgressionActivities.isActive, true))
      .orderBy(manualProgressionActivities.sortOrder, manualProgressionActivities.name);
  }

  async getManualProgressionActivityById(id: number): Promise<any> {
    const result = await db
      .select({
        id: manualProgressionActivities.id,
        name: manualProgressionActivities.name,
        description: manualProgressionActivities.description,
        activityTypeId: manualProgressionActivities.activityTypeId,
        phaseId: manualProgressionActivities.phaseId,
        stageId: manualProgressionActivities.stageId,
        pointsValue: manualProgressionActivities.pointsValue,
        isRequired: manualProgressionActivities.isRequired,
        isActive: manualProgressionActivities.isActive,
        sortOrder: manualProgressionActivities.sortOrder,
        createdBy: manualProgressionActivities.createdBy,
        updatedBy: manualProgressionActivities.updatedBy,
        createdAt: manualProgressionActivities.createdAt,
        updatedAt: manualProgressionActivities.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          code: activityTypes.code,
          description: activityTypes.description,
          color: activityTypes.color,
          icon: activityTypes.icon,
        },
      })
      .from(manualProgressionActivities)
      .leftJoin(activityTypes, eq(manualProgressionActivities.activityTypeId, activityTypes.id))
      .where(eq(manualProgressionActivities.id, id))
      .limit(1);
    return result[0] || null;
  }

  async createManualProgressionActivity(data: InsertManualProgressionActivities): Promise<any> {
    const result = await db.insert(manualProgressionActivities).values(data).returning();
    return result[0];
  }

  async updateManualProgressionActivity(id: number, data: UpdateManualProgressionActivities): Promise<any> {
    const result = await db
      .update(manualProgressionActivities)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(manualProgressionActivities.id, id))
      .returning();
    return result[0];
  }

  async deleteManualProgressionActivity(id: number): Promise<boolean> {
    const result = await db
      .update(manualProgressionActivities)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(manualProgressionActivities.id, id))
      .returning();
    return result.length > 0;
  }

  // Hard delete method for complete removal
  async hardDeleteManualProgressionActivity(id: number): Promise<boolean> {
    const result = await db
      .delete(manualProgressionActivities)
      .where(eq(manualProgressionActivities.id, id))
      .returning();
    return result.length > 0;
  }

  // ===============================
  // Manual Progression Lead Tracking
  // ===============================

  async getManualProgressionLeadTracking(leadId?: number): Promise<any[]> {
    let query = db
      .select({
        id: manualProgressionLeadTracking.id,
        leadId: manualProgressionLeadTracking.leadId,
        currentPhaseId: manualProgressionLeadTracking.currentPhaseId,
        currentStageId: manualProgressionLeadTracking.currentStageId,
        totalPoints: manualProgressionLeadTracking.totalPoints,
        currentPhasePoints: manualProgressionLeadTracking.currentPhasePoints,
        lastActivityDate: manualProgressionLeadTracking.lastActivityDate,
        progressionStartedAt: manualProgressionLeadTracking.progressionStartedAt,
        status: manualProgressionLeadTracking.status,
        createdBy: manualProgressionLeadTracking.createdBy,
        updatedBy: manualProgressionLeadTracking.updatedBy,
        createdAt: manualProgressionLeadTracking.createdAt,
        updatedAt: manualProgressionLeadTracking.updatedAt,
        lead: {
          id: leads.id,
          name: leads.name,
          email: leads.email,
          company: leads.company,
        },
        currentPhase: {
          id: leadProgressionPhases.id,
          name: leadProgressionPhases.name,
          code: leadProgressionPhases.code,
          color: leadProgressionPhases.color,
        },
        currentStage: {
          id: leadStages.id,
          name: leadStages.name,
          code: leadStages.code,
          color: leadStages.color,
        },
      })
      .from(manualProgressionLeadTracking)
      .leftJoin(leads, eq(manualProgressionLeadTracking.leadId, leads.id))
      .leftJoin(leadProgressionPhases, eq(manualProgressionLeadTracking.currentPhaseId, leadProgressionPhases.id))
      .leftJoin(leadStages, eq(manualProgressionLeadTracking.currentStageId, leadStages.id))
      .orderBy(desc(manualProgressionLeadTracking.lastActivityDate));

    if (leadId) {
      return await query.where(eq(manualProgressionLeadTracking.leadId, leadId));
    }

    return await query;
  }

  async getManualProgressionLeadTrackingById(id: number): Promise<any> {
    const result = await db
      .select({
        id: manualProgressionLeadTracking.id,
        leadId: manualProgressionLeadTracking.leadId,
        currentPhaseId: manualProgressionLeadTracking.currentPhaseId,
        currentStageId: manualProgressionLeadTracking.currentStageId,
        totalPoints: manualProgressionLeadTracking.totalPoints,
        currentPhasePoints: manualProgressionLeadTracking.currentPhasePoints,
        lastActivityDate: manualProgressionLeadTracking.lastActivityDate,
        progressionStartedAt: manualProgressionLeadTracking.progressionStartedAt,
        status: manualProgressionLeadTracking.status,
        createdBy: manualProgressionLeadTracking.createdBy,
        updatedBy: manualProgressionLeadTracking.updatedBy,
        createdAt: manualProgressionLeadTracking.createdAt,
        updatedAt: manualProgressionLeadTracking.updatedAt,
      })
      .from(manualProgressionLeadTracking)
      .where(eq(manualProgressionLeadTracking.id, id))
      .limit(1);
    return result[0] || null;
  }

  async getManualProgressionLeadTrackingByLeadId(leadId: number): Promise<any> {
    const result = await db
      .select({
        id: manualProgressionLeadTracking.id,
        leadId: manualProgressionLeadTracking.leadId,
        currentPhaseId: manualProgressionLeadTracking.currentPhaseId,
        currentStageId: manualProgressionLeadTracking.currentStageId,
        totalPoints: manualProgressionLeadTracking.totalPoints,
        currentPhasePoints: manualProgressionLeadTracking.currentPhasePoints,
        lastActivityDate: manualProgressionLeadTracking.lastActivityDate,
        progressionStartedAt: manualProgressionLeadTracking.progressionStartedAt,
        status: manualProgressionLeadTracking.status,
        createdBy: manualProgressionLeadTracking.createdBy,
        updatedBy: manualProgressionLeadTracking.updatedBy,
        createdAt: manualProgressionLeadTracking.createdAt,
        updatedAt: manualProgressionLeadTracking.updatedAt,
      })
      .from(manualProgressionLeadTracking)
      .where(and(
        eq(manualProgressionLeadTracking.leadId, leadId),
        eq(manualProgressionLeadTracking.status, 'active')
      ))
      .limit(1);
    return result[0] || null;
  }

  async createManualProgressionLeadTracking(data: InsertManualProgressionLeadTracking): Promise<any> {
    const result = await db.insert(manualProgressionLeadTracking).values(data).returning();
    return result[0];
  }

  async updateManualProgressionLeadTracking(id: number, data: UpdateManualProgressionLeadTracking): Promise<any> {
    const result = await db
      .update(manualProgressionLeadTracking)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(manualProgressionLeadTracking.id, id))
      .returning();
    return result[0];
  }

  // ===============================
  // Manual Progression Activity Log
  // ===============================

  async getManualProgressionActivityLog(leadTrackingId?: number): Promise<any[]> {
    let query = db
      .select({
        id: manualProgressionActivityLog.id,
        leadTrackingId: manualProgressionActivityLog.leadTrackingId,
        activityTypeId: manualProgressionActivityLog.activityTypeId,
        activityName: manualProgressionActivityLog.activityName,
        description: manualProgressionActivityLog.description,
        pointsAwarded: manualProgressionActivityLog.pointsAwarded,
        activityDate: manualProgressionActivityLog.activityDate,
        outcome: manualProgressionActivityLog.outcome,
        notes: manualProgressionActivityLog.notes,
        completedBy: manualProgressionActivityLog.completedBy,
        createdAt: manualProgressionActivityLog.createdAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          code: activityTypes.code,
          color: activityTypes.color,
          icon: activityTypes.icon,
        },
        completedByUser: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(manualProgressionActivityLog)
      .leftJoin(activityTypes, eq(manualProgressionActivityLog.activityTypeId, activityTypes.id))
      .leftJoin(users, eq(manualProgressionActivityLog.completedBy, users.id))
      .orderBy(desc(manualProgressionActivityLog.activityDate));

    if (leadTrackingId) {
      return await query.where(eq(manualProgressionActivityLog.leadTrackingId, leadTrackingId));
    }

    return await query;
  }

  async createManualProgressionActivityLog(data: InsertManualProgressionActivityLog): Promise<any> {
    const result = await db.insert(manualProgressionActivityLog).values(data).returning();
    return result[0];
  }

  // ===============================
  // Manual Progression Score Updates
  // ===============================

  async updateManualProgressionScoresForLead(leadId: number, activityPoints: number): Promise<void> {
    console.log(`Updating manual progression scores for lead ${leadId} with ${activityPoints} points`);

    // Get current manual progression tracking for this lead
    const currentTracking = await db
      .select()
      .from(manualProgressionLeadTracking)
      .where(and(
        eq(manualProgressionLeadTracking.leadId, leadId),
        eq(manualProgressionLeadTracking.status, 'active')
      ))
      .limit(1);

    if (currentTracking.length === 0) {
      console.log(`No active manual progression tracking found for lead ${leadId}`);
      return;
    }

    const tracking = currentTracking[0];
    const newTotalPoints = (tracking.totalPoints || 0) + activityPoints;
    const newPhasePoints = (tracking.currentPhasePoints || 0) + activityPoints;

    console.log(`Updating scores: Total ${tracking.totalPoints} -> ${newTotalPoints}, Phase ${tracking.currentPhasePoints} -> ${newPhasePoints}`);

    // Update tracking with new scores
    await db
      .update(manualProgressionLeadTracking)
      .set({
        totalPoints: newTotalPoints,
        currentPhasePoints: newPhasePoints,
        lastActivityDate: new Date(),
        updatedAt: new Date()
      })
      .where(eq(manualProgressionLeadTracking.id, tracking.id));

    console.log(`Manual progression scores updated for lead ${leadId}`);

    // TODO: Check for stage/phase advancement based on configured thresholds
    await this.checkForManualProgressionAdvancement(leadId, tracking.id, newTotalPoints, newPhasePoints);
  }

  async checkForManualProgressionAdvancement(leadId: number, trackingId: number, totalPoints: number, phasePoints: number): Promise<void> {
    console.log(`Checking advancement for lead ${leadId}: Total=${totalPoints}, Phase=${phasePoints}`);
    
    // Get current tracking data
    const tracking = await db
      .select({
        currentPhaseId: manualProgressionLeadTracking.currentPhaseId,
        currentStageId: manualProgressionLeadTracking.currentStageId,
      })
      .from(manualProgressionLeadTracking)
      .where(eq(manualProgressionLeadTracking.id, trackingId))
      .limit(1);

    if (tracking.length === 0) return;

    // Check for stage advancement within current phase
    const stageRequirements = await db
      .select({
        leadStageId: manualProgressionStageRequirements.leadStageId,
        requiredPoints: manualProgressionStageRequirements.requiredPoints,
        stage: {
          name: leadStages.name,
          code: leadStages.code,
        }
      })
      .from(manualProgressionStageRequirements)
      .leftJoin(leadStages, eq(manualProgressionStageRequirements.leadStageId, leadStages.id))
      .where(lte(manualProgressionStageRequirements.requiredPoints, phasePoints))
      .orderBy(desc(manualProgressionStageRequirements.requiredPoints))
      .limit(1);

    if (stageRequirements.length > 0 && stageRequirements[0].leadStageId !== tracking[0].currentStageId) {
      console.log(`Advancing to stage: ${stageRequirements[0].stage?.name} (${stageRequirements[0].requiredPoints} points)`);
      
      await db
        .update(manualProgressionLeadTracking)
        .set({
          currentStageId: stageRequirements[0].leadStageId,
          updatedAt: new Date()
        })
        .where(eq(manualProgressionLeadTracking.id, trackingId));
    }

    // Check for phase advancement
    const phaseRequirements = await db
      .select({
        phaseId: manualProgressionPhases.phaseId,
        requiredPointsToPass: manualProgressionPhases.requiredPointsToPass,
        phase: {
          name: leadProgressionPhases.name,
          code: leadProgressionPhases.code,
        }
      })
      .from(manualProgressionPhases)
      .leftJoin(leadProgressionPhases, eq(manualProgressionPhases.phaseId, leadProgressionPhases.id))
      .where(lte(manualProgressionPhases.requiredPointsToPass, totalPoints))
      .orderBy(desc(manualProgressionPhases.requiredPointsToPass))
      .limit(1);

    if (phaseRequirements.length > 0 && phaseRequirements[0].phaseId !== tracking[0].currentPhaseId) {
      console.log(`Advancing to phase: ${phaseRequirements[0].phase?.name} (${phaseRequirements[0].requiredPointsToPass} points)`);
      
      await db
        .update(manualProgressionLeadTracking)
        .set({
          currentPhaseId: phaseRequirements[0].phaseId,
          currentPhasePoints: 0, // Reset phase points when advancing
          updatedAt: new Date()
        })
        .where(eq(manualProgressionLeadTracking.id, trackingId));
    }
  }

  // ===============================
  // Manual Progression Statistics
  // ===============================

  async getManualProgressionStats(): Promise<any> {
    // Get system phase configuration to determine which phases to count
    const systemPhaseConfigData = await db.select().from(systemPhaseConfig)
      .where(eq(systemPhaseConfig.isActive, true))
      .limit(1);
    
    let phasesCountPromise;
    if (systemPhaseConfigData[0]?.phaseUsageMode === 'custom_phases') {
      // Only count phases that correspond to custom (non-system-default) phases
      phasesCountPromise = db.select({ count: count() })
        .from(manualProgressionPhases)
        .leftJoin(leadProgressionPhases, eq(manualProgressionPhases.phaseId, leadProgressionPhases.id))
        .where(eq(leadProgressionPhases.isSystemDefault, false));
    } else {
      // Count all phases (default behavior)
      phasesCountPromise = db.select({ count: count() }).from(manualProgressionPhases);
    }
    
    const [configData, phasesCount, activeLeadsCount, totalActivities] = await Promise.all([
      this.getManualProgressionConfig(),
      phasesCountPromise,
      db.select({ count: count() }).from(manualProgressionLeadTracking).where(eq(manualProgressionLeadTracking.status, 'active')),
      db.select({ count: count() }).from(manualProgressionActivityLog),
    ]);

    return {
      isEnabled: configData?.isEnabled || false,
      totalPhases: phasesCount[0]?.count || 0,
      activeLeads: activeLeadsCount[0]?.count || 0,
      totalActivities: totalActivities[0]?.count || 0,
      config: configData,
    };
  }

  // ===============================
  // Development Helper Methods
  // ===============================

  // Reset all manual progression data for a lead (development only)
  async resetManualProgressionForLead(leadId: number): Promise<void> {
    // Delete in proper order to maintain referential integrity
    
    // 1. First get the tracking IDs for this lead
    const trackingRecords = await db.select({ id: manualProgressionLeadTracking.id })
      .from(manualProgressionLeadTracking)
      .where(eq(manualProgressionLeadTracking.leadId, leadId));
    
    // 2. Delete manual progression activity logs using tracking IDs
    for (const record of trackingRecords) {
      await db.delete(manualProgressionActivityLog)
        .where(eq(manualProgressionActivityLog.leadTrackingId, record.id));
    }
    
    // 3. Delete lead custom activities (these are stored separately)
    await db.delete(leadCustomActivities)
      .where(eq(leadCustomActivities.leadId, leadId));
    
    // 4. Delete manual progression lead tracking records
    await db.delete(manualProgressionLeadTracking)
      .where(eq(manualProgressionLeadTracking.leadId, leadId));
    
    console.log(`Reset all manual progression data for lead ${leadId}, including custom activities`);
  }

  // ===============================
  // Utility Methods
  // ===============================

  async getAvailablePhasesForManualProgression(): Promise<any[]> {
    return await db
      .select({
        id: leadProgressionPhases.id,
        name: leadProgressionPhases.name,
        code: leadProgressionPhases.code,
        description: leadProgressionPhases.description,
        color: leadProgressionPhases.color,
        sortOrder: leadProgressionPhases.sortOrder,
      })
      .from(leadProgressionPhases)
      .where(eq(leadProgressionPhases.isActive, true))
      .orderBy(leadProgressionPhases.sortOrder);
  }

  async getAvailableStagesForManualProgression(): Promise<any[]> {
    return await db
      .select({
        id: leadStages.id,
        name: leadStages.name,
        code: leadStages.code,
        description: leadStages.description,
        color: leadStages.color,
        sortOrder: leadStages.sortOrder,
      })
      .from(leadStages)
      .where(eq(leadStages.isActive, true))
      .orderBy(leadStages.sortOrder);
  }

  async getAvailableActivityTypesForScoring(): Promise<any[]> {
    return await db
      .select({
        id: activityTypes.id,
        name: activityTypes.name,
        code: activityTypes.code,
        description: activityTypes.description,
        color: activityTypes.color,
        icon: activityTypes.icon,
      })
      .from(activityTypes)
      .where(eq(activityTypes.isActive, true))
      .orderBy(activityTypes.name);
  }

  // ===============================
  // Manual Progression Action Results - New Methods
  // ===============================

  async getManualProgressionActionResults(): Promise<any[]> {
    // Get all actions from active default activity templates
    const templateActions = await db
      .select({
        id: activityTemplateActions.id,
        templateId: activityTemplateActions.templateId,
        name: activityTemplateActions.name,
        description: activityTemplateActions.description,
        points: activityTemplateActions.points,
        actionType: activityTemplateActions.actionType,
        sortOrder: activityTemplateActions.sortOrder,
        createdAt: activityTemplateActions.createdAt,
        updatedAt: activityTemplateActions.updatedAt,
        templateName: activityTemplates.name,
        activityTypeId: activityTemplates.activityTypeId,
        activityTypeName: activityTypes.name,
        activityTypeColor: activityTypes.color,
      })
      .from(activityTemplateActions)
      .leftJoin(activityTemplates, eq(activityTemplateActions.templateId, activityTemplates.id))
      .leftJoin(activityTypes, eq(activityTemplates.activityTypeId, activityTypes.id))
      .where(
        and(
          eq(activityTemplates.isActive, true),
          eq(activityTemplates.isDefault, true)
        )
      )
      .orderBy(activityTemplateActions.sortOrder, activityTemplateActions.name);

    // Transform to match expected format
    return templateActions.map(action => ({
      id: action.id,
      activityId: action.activityTypeId, // Using activity type ID as activity ID
      name: action.name,
      description: action.description,
      points: action.points,
      resultType: action.actionType, // "process" or "outcome"
      isActive: true,
      sortOrder: action.sortOrder,
      createdAt: action.createdAt,
      updatedAt: action.updatedAt,
      activity: {
        id: action.activityTypeId,
        name: action.activityTypeName,
        activityType: {
          name: action.activityTypeName,
          color: action.activityTypeColor,
        },
      },
      template: {
        id: action.templateId,
        name: action.templateName,
      },
    }));
  }

  async createManualProgressionActionResult(data: any): Promise<any> {
    // Return mock data for now - will be implemented with proper database table later
    return {
      id: Date.now(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: null
    };
  }

  async updateManualProgressionActionResult(id: number, data: any): Promise<any> {
    // Return mock data for now - will be implemented with proper database table later
    return {
      id,
      ...data,
      updatedAt: new Date().toISOString()
    };
  }

  async deleteManualProgressionActionResult(id: number): Promise<boolean> {
    // Return true for now - will be implemented with proper database table later
    return true;
  }
}