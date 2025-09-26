import { desc, eq, and, sql, ne, notInArray, sum, max } from "drizzle-orm";
import { db } from "../db.js";
import {
  leadProgressionPhases,
  leadProgressionActivities,
  leadProgressionActions,
  leadProgressionTracking,
  leadActivityExecution,
  leadActionExecution,
  leadProgressionConfig,
  leadProgressionPhaseStages,
  systemPhaseConfig,
  activityTypes,
  activityTemplates,
  activityTemplateActions,
  accountStages,
  leadStages,
  leadCustomActivities,
  InsertLeadProgressionPhase,
  UpdateLeadProgressionPhase,
  LeadProgressionPhase,
  InsertLeadProgressionActivity,
  UpdateLeadProgressionActivity,
  LeadProgressionActivity,
  InsertLeadProgressionAction,
  UpdateLeadProgressionAction,
  LeadProgressionAction,
  InsertLeadProgressionTracking,
  LeadProgressionTracking,
  InsertLeadActivityExecution,
  LeadActivityExecution,
  InsertLeadActionExecution,
  LeadActionExecution,
  InsertLeadProgressionPhaseStage,
  UpdateLeadProgressionPhaseStage,
  LeadProgressionPhaseStage,
  InsertSystemPhaseConfig,
  UpdateSystemPhaseConfig,
  SystemPhaseConfig,
} from "../../shared/schema.js";

export class LeadProgressionStorage {
  // ===============================
  // Lead Progression Phases
  // ===============================
  
  async getLeadProgressionPhases(): Promise<LeadProgressionPhase[]> {
    // Get system configuration to determine which phases to return
    const systemConfig = await this.getSystemPhaseConfig();
    
    if (systemConfig?.phaseUsageMode === 'custom_phases') {
      // Only return user-created phases (non-system-default)
      return await db.select().from(leadProgressionPhases)
        .where(and(
          eq(leadProgressionPhases.isActive, true),
          eq(leadProgressionPhases.isSystemDefault, false)
        ))
        .orderBy(leadProgressionPhases.sortOrder);
    } else {
      // Default behavior: return all active phases (system defaults + custom)
      return await db.select().from(leadProgressionPhases)
        .where(eq(leadProgressionPhases.isActive, true))
        .orderBy(leadProgressionPhases.sortOrder);
    }
  }

  async getLeadProgressionPhaseById(id: number): Promise<LeadProgressionPhase | null> {
    const result = await db.select().from(leadProgressionPhases)
      .where(eq(leadProgressionPhases.id, id))
      .limit(1);
    return result[0] || null;
  }

  async createLeadProgressionPhase(phase: InsertLeadProgressionPhase): Promise<LeadProgressionPhase> {
    const result = await db.insert(leadProgressionPhases)
      .values(phase)
      .returning();
    return result[0];
  }

  async updateLeadProgressionPhase(id: number, phase: UpdateLeadProgressionPhase): Promise<LeadProgressionPhase> {
    const result = await db.update(leadProgressionPhases)
      .set({ ...phase, updatedAt: new Date() })
      .where(eq(leadProgressionPhases.id, id))
      .returning();
    return result[0];
  }

  async deleteLeadProgressionPhase(id: number): Promise<void> {
    await db.update(leadProgressionPhases)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(leadProgressionPhases.id, id));
  }

  // ===============================
  // System Phase Configuration
  // ===============================
  
  async getSystemPhaseConfig(): Promise<SystemPhaseConfig | null> {
    const result = await db.select().from(systemPhaseConfig)
      .where(eq(systemPhaseConfig.isActive, true))
      .limit(1);
    return result[0] || null;
  }

  async createSystemPhaseConfig(config: InsertSystemPhaseConfig): Promise<SystemPhaseConfig> {
    const result = await db.insert(systemPhaseConfig)
      .values(config)
      .returning();
    return result[0];
  }

  async updateSystemPhaseConfig(id: number, config: UpdateSystemPhaseConfig): Promise<SystemPhaseConfig> {
    const result = await db.update(systemPhaseConfig)
      .set({ ...config, updatedAt: new Date() })
      .where(eq(systemPhaseConfig.id, id))
      .returning();
    return result[0];
  }

  async initializeSystemDefaultPhases(userId: number): Promise<LeadProgressionPhase[]> {
    const defaultPhases = [
      {
        name: 'Discovery Phase',
        code: 'DISCOVERY',
        description: 'Initial lead discovery and qualification phase',
        sortOrder: 1,
        color: '#10b981',
        minPointsToAdvance: 50,
        isStartingPhase: true,
        isSystemDefault: true,
        isDeletable: false,
        isActive: true,
        createdBy: userId
      },
      {
        name: 'Prospect Phase',
        code: 'PROSPECT',
        description: 'Lead prospecting and initial engagement',
        sortOrder: 2,
        color: '#3b82f6',
        minPointsToAdvance: 75,
        isStartingPhase: false,
        isSystemDefault: true,
        isDeletable: false,
        isActive: true,
        createdBy: userId
      },
      {
        name: 'Nurture Phase',
        code: 'NURTURE',
        description: 'Lead nurturing and relationship building',
        sortOrder: 3,
        color: '#f59e0b',
        minPointsToAdvance: 100,
        isStartingPhase: false,
        isSystemDefault: true,
        isDeletable: false,
        isActive: true,
        createdBy: userId
      },
      {
        name: 'Negotiation Phase',
        code: 'NEGOTIATION',
        description: 'Active negotiation and proposal phase',
        sortOrder: 4,
        color: '#ef4444',
        minPointsToAdvance: 125,
        isStartingPhase: false,
        isSystemDefault: true,
        isDeletable: false,
        isActive: true,
        createdBy: userId
      },
      {
        name: 'Closure Phase',
        code: 'CLOSURE',
        description: 'Final closure and deal completion',
        sortOrder: 5,
        color: '#8b5cf6',
        minPointsToAdvance: 0,
        isStartingPhase: false,
        isSystemDefault: true,
        isDeletable: false,
        isActive: true,
        createdBy: userId
      }
    ];

    const results = [];
    for (const phase of defaultPhases) {
      const existing = await db.select().from(leadProgressionPhases)
        .where(eq(leadProgressionPhases.code, phase.code))
        .limit(1);
      
      if (existing.length === 0) {
        const result = await db.insert(leadProgressionPhases)
          .values(phase)
          .returning();
        results.push(result[0]);
      } else {
        results.push(existing[0]);
      }
    }
    return results;
  }

  async setStartingPhase(phaseId: number): Promise<void> {
    // First, set all phases to not be starting phase
    await db.update(leadProgressionPhases)
      .set({ isStartingPhase: false, updatedAt: new Date() });
    
    // Then set the specified phase as the starting phase
    await db.update(leadProgressionPhases)
      .set({ isStartingPhase: true, updatedAt: new Date() })
      .where(eq(leadProgressionPhases.id, phaseId));
  }

  async getStartingPhase(): Promise<LeadProgressionPhase | null> {
    const result = await db.select().from(leadProgressionPhases)
      .where(and(
        eq(leadProgressionPhases.isActive, true),
        eq(leadProgressionPhases.isStartingPhase, true)
      ))
      .limit(1);
    return result[0] || null;
  }

  // ===============================
  // Lead Progression Activities
  // ===============================
  
  async getLeadProgressionActivities(phaseId?: number): Promise<any[]> {
    // Get base activities from leadProgressionActivities table
    let baseQuery = db.select({
      id: leadProgressionActivities.id,
      phaseId: leadProgressionActivities.phaseId,
      activityTypeId: leadProgressionActivities.activityTypeId,
      name: leadProgressionActivities.name,
      description: leadProgressionActivities.description,
      isMandatory: leadProgressionActivities.isMandatory,
      sortOrder: leadProgressionActivities.sortOrder,
      isIndependent: leadProgressionActivities.isIndependent,
      dependsOnActivityId: leadProgressionActivities.dependsOnActivityId,
      dependencyType: leadProgressionActivities.dependencyType,
      isActive: leadProgressionActivities.isActive,
      createdBy: leadProgressionActivities.createdBy,
      createdAt: leadProgressionActivities.createdAt,
      updatedAt: leadProgressionActivities.updatedAt,
      activityType: {
        id: activityTypes.id,
        name: activityTypes.name,
        code: activityTypes.code,
        color: activityTypes.color,
        icon: activityTypes.icon,
      }
    })
    .from(leadProgressionActivities)
    .leftJoin(activityTypes, eq(leadProgressionActivities.activityTypeId, activityTypes.id))
    .orderBy(leadProgressionActivities.sortOrder);

    if (phaseId) {
      baseQuery = baseQuery.where(and(
        eq(leadProgressionActivities.isActive, true),
        eq(leadProgressionActivities.phaseId, phaseId)
      )) as any;
    } else {
      baseQuery = baseQuery.where(eq(leadProgressionActivities.isActive, true)) as any;
    }

    const activities = await baseQuery;

    // For each activity, calculate points from Activity Templates using correct formula
    const activitiesWithPoints = [];
    for (const activity of activities) {
      let defaultPoints = 0;
      let template = null;

      if (activity.activityTypeId) {
        // Get default template for this activity type
        const defaultTemplate = await db
          .select({
            id: activityTemplates.id,
            name: activityTemplates.name,
            isDefault: activityTemplates.isDefault,
          })
          .from(activityTemplates)
          .where(
            and(
              eq(activityTemplates.activityTypeId, activity.activityTypeId),
              eq(activityTemplates.isActive, true),
              eq(activityTemplates.isDefault, true)
            )
          )
          .limit(1);

        if (defaultTemplate[0]) {
          template = defaultTemplate[0];

          // Calculate points using correct formula: Sum of Process + Max Outcome
          // Get process actions (sum all)
          const processPointsResult = await db
            .select({
              totalProcessPoints: sum(activityTemplateActions.points),
            })
            .from(activityTemplateActions)
            .where(
              and(
                eq(activityTemplateActions.templateId, template.id),
                eq(activityTemplateActions.actionType, "process")
              )
            );
          
          // Get outcome actions (max single)
          const outcomePointsResult = await db
            .select({
              maxOutcomePoints: activityTemplateActions.points,
            })
            .from(activityTemplateActions)
            .where(
              and(
                eq(activityTemplateActions.templateId, template.id),
                eq(activityTemplateActions.actionType, "outcome")
              )
            )
            .orderBy(desc(activityTemplateActions.points))
            .limit(1);
          
          const processPoints = Number(processPointsResult[0]?.totalProcessPoints) || 0;
          const maxOutcomePoints = Number(outcomePointsResult[0]?.maxOutcomePoints) || 0;
          
          // Total = Sum of Process + Max Outcome
          defaultPoints = processPoints + maxOutcomePoints;
        }
      }

      activitiesWithPoints.push({
        ...activity,
        defaultPoints,
        template,
      });
    }

    return activitiesWithPoints;
  }

  async getLeadProgressionActivityById(id: number): Promise<LeadProgressionActivity | null> {
    const result = await db.select().from(leadProgressionActivities)
      .where(eq(leadProgressionActivities.id, id))
      .limit(1);
    return result[0] || null;
  }

  async createLeadProgressionActivity(activity: InsertLeadProgressionActivity): Promise<LeadProgressionActivity> {
    const result = await db.insert(leadProgressionActivities)
      .values(activity)
      .returning();
    return result[0];
  }

  async updateLeadProgressionActivity(id: number, activity: UpdateLeadProgressionActivity): Promise<LeadProgressionActivity> {
    const result = await db.update(leadProgressionActivities)
      .set({ ...activity, updatedAt: new Date() })
      .where(eq(leadProgressionActivities.id, id))
      .returning();
    return result[0];
  }

  async deleteLeadProgressionActivity(id: number): Promise<void> {
    await db.update(leadProgressionActivities)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(leadProgressionActivities.id, id));
  }

  // Get activities with their dependency status for a specific lead
  async getActivitiesWithDependencyStatus(leadId: number, phaseId?: number): Promise<any[]> {
    const activities = await this.getLeadProgressionActivities(phaseId);
    
    // Get completed activities for this lead
    const completedActivities = await db.select({
      activityId: leadActivityExecution.activityId
    })
    .from(leadActivityExecution)
    .where(and(
      eq(leadActivityExecution.leadId, leadId),
      eq(leadActivityExecution.status, 'completed')
    ));
    
    const completedActivityIds = new Set(completedActivities.map(a => a.activityId));
    
    // Add dependency status to each activity and include dependency activity details
    const enrichedActivities = [];
    for (const activity of activities) {
      let canStart = true;
      let dependencyStatus = 'none'; // 'none', 'met', 'pending'
      let dependsOnActivity = null;
      
      if (!activity.isIndependent && activity.dependsOnActivityId) {
        const dependencyMet = completedActivityIds.has(activity.dependsOnActivityId);
        canStart = dependencyMet;
        dependencyStatus = dependencyMet ? 'met' : 'pending';
        
        // Fetch dependency activity details
        console.log(`Looking for dependency activity with ID: ${activity.dependsOnActivityId}`);
        const dependencyResult = await db.select({
          name: leadProgressionActivities.name,
          phase: {
            name: leadProgressionPhases.name,
          }
        })
        .from(leadProgressionActivities)
        .leftJoin(leadProgressionPhases, eq(leadProgressionActivities.phaseId, leadProgressionPhases.id))
        .where(eq(leadProgressionActivities.id, activity.dependsOnActivityId))
        .limit(1);
        
        console.log(`Dependency query result:`, dependencyResult);
        
        if (dependencyResult.length > 0) {
          dependsOnActivity = dependencyResult[0];
          console.log(`Found dependency activity:`, dependsOnActivity);
        } else {
          console.log('No dependency activity found');
        }
      }
      
      enrichedActivities.push({
        ...activity,
        canStart,
        dependencyStatus,
        isCompleted: completedActivityIds.has(activity.id),
        dependsOnActivity
      });
    }
    
    return enrichedActivities;
  }

  // Check if a specific activity can be started for a lead
  async canStartActivity(leadId: number, activityId: number): Promise<{ canStart: boolean; reason?: string }> {
    const activity = await this.getLeadProgressionActivityById(activityId);
    
    if (!activity) {
      return { canStart: false, reason: 'Activity not found' };
    }
    
    // Independent activities can always be started
    if (activity.isIndependent) {
      return { canStart: true };
    }
    
    // Check if dependency is met
    if (activity.dependsOnActivityId) {
      const dependencyExecution = await db.select()
        .from(leadActivityExecution)
        .where(and(
          eq(leadActivityExecution.leadId, leadId),
          eq(leadActivityExecution.activityId, activity.dependsOnActivityId),
          eq(leadActivityExecution.status, 'completed')
        ))
        .limit(1);
      
      if (dependencyExecution.length === 0) {
        // Find the dependency activity name for better error message
        const dependencyActivity = await this.getLeadProgressionActivityById(activity.dependsOnActivityId);
        return { 
          canStart: false, 
          reason: `This activity depends on "${dependencyActivity?.name || 'Unknown Activity'}" being completed first.` 
        };
      }
    }
    
    return { canStart: true };
  }

  // ===============================
  // Lead Progression Actions
  // ===============================
  
  async getLeadProgressionActions(activityId?: number): Promise<any[]> {
    // Get actions from Activity Templates (same as manual progression system)
    let templateActionsQuery = db
      .select({
        id: activityTemplateActions.id,
        activityId: activityTemplates.activityTypeId, // Map to activity type ID
        name: activityTemplateActions.name,
        description: activityTemplateActions.description,
        points: activityTemplateActions.points,
        actionType: activityTemplateActions.actionType,
        sortOrder: activityTemplateActions.sortOrder,
        isActive: activityTemplates.isActive,
        createdAt: activityTemplateActions.createdAt,
        updatedAt: activityTemplateActions.updatedAt,
        template: {
          id: activityTemplates.id,
          name: activityTemplates.name,
        },
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          color: activityTypes.color,
        },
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

    // If activityId is provided, filter by the activity type ID
    if (activityId) {
      // First get the activityTypeId for this lead progression activity
      const activity = await db
        .select({ activityTypeId: leadProgressionActivities.activityTypeId })
        .from(leadProgressionActivities)
        .where(eq(leadProgressionActivities.id, activityId))
        .limit(1);
      
      if (activity[0]) {
        templateActionsQuery = templateActionsQuery.where(
          and(
            eq(activityTemplates.isActive, true),
            eq(activityTemplates.isDefault, true),
            eq(activityTemplates.activityTypeId, activity[0].activityTypeId)
          )
        ) as any;
      } else {
        return []; // No activity found
      }
    }

    return await templateActionsQuery;
  }

  async getLeadProgressionActionById(id: number): Promise<LeadProgressionAction | null> {
    const result = await db.select().from(leadProgressionActions)
      .where(eq(leadProgressionActions.id, id))
      .limit(1);
    return result[0] || null;
  }

  async createLeadProgressionAction(action: InsertLeadProgressionAction): Promise<LeadProgressionAction> {
    const result = await db.insert(leadProgressionActions)
      .values(action)
      .returning();
    return result[0];
  }

  async updateLeadProgressionAction(id: number, action: UpdateLeadProgressionAction): Promise<LeadProgressionAction> {
    const result = await db.update(leadProgressionActions)
      .set({ ...action, updatedAt: new Date() })
      .where(eq(leadProgressionActions.id, id))
      .returning();
    return result[0];
  }

  async deleteLeadProgressionAction(id: number): Promise<void> {
    await db.update(leadProgressionActions)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(leadProgressionActions.id, id));
  }

  // ===============================
  // Lead Progression Tracking
  // ===============================
  
  async getLeadProgressionTracking(leadId: number): Promise<any[]> {
    return await db.select({
      id: leadProgressionTracking.id,
      leadId: leadProgressionTracking.leadId,
      phaseId: leadProgressionTracking.phaseId,
      currentPoints: leadProgressionTracking.currentPoints,
      totalPhaseScore: leadProgressionTracking.totalPhaseScore,
      totalLeadScore: leadProgressionTracking.totalLeadScore,
      status: leadProgressionTracking.status,
      startedAt: leadProgressionTracking.startedAt,
      completedAt: leadProgressionTracking.completedAt,
      createdBy: leadProgressionTracking.createdBy,
      createdAt: leadProgressionTracking.createdAt,
      updatedAt: leadProgressionTracking.updatedAt,
      phase: {
        id: leadProgressionPhases.id,
        name: leadProgressionPhases.name,
        code: leadProgressionPhases.code,
        description: leadProgressionPhases.description,
        sortOrder: leadProgressionPhases.sortOrder,
        color: leadProgressionPhases.color,
        minPointsToAdvance: leadProgressionPhases.minPointsToAdvance,
        isActive: leadProgressionPhases.isActive,
        createdBy: leadProgressionPhases.createdBy,
        createdAt: leadProgressionPhases.createdAt,
        updatedAt: leadProgressionPhases.updatedAt,
      }
    })
    .from(leadProgressionTracking)
    .leftJoin(leadProgressionPhases, eq(leadProgressionTracking.phaseId, leadProgressionPhases.id))
    .where(eq(leadProgressionTracking.leadId, leadId))
    .orderBy(leadProgressionPhases.sortOrder);
  }

  async getCurrentLeadPhase(leadId: number): Promise<any | null> {
    const result = await db.select({
      id: leadProgressionTracking.id,
      leadId: leadProgressionTracking.leadId,
      phaseId: leadProgressionTracking.phaseId,
      currentPoints: leadProgressionTracking.currentPoints,
      totalPhaseScore: leadProgressionTracking.totalPhaseScore,
      totalLeadScore: leadProgressionTracking.totalLeadScore,
      status: leadProgressionTracking.status,
      startedAt: leadProgressionTracking.startedAt,
      completedAt: leadProgressionTracking.completedAt,
      createdBy: leadProgressionTracking.createdBy,
      createdAt: leadProgressionTracking.createdAt,
      updatedAt: leadProgressionTracking.updatedAt,
      phase: {
        id: leadProgressionPhases.id,
        name: leadProgressionPhases.name,
        code: leadProgressionPhases.code,
        description: leadProgressionPhases.description,
        sortOrder: leadProgressionPhases.sortOrder,
        color: leadProgressionPhases.color,
        minPointsToAdvance: leadProgressionPhases.minPointsToAdvance,
        isActive: leadProgressionPhases.isActive,
        createdBy: leadProgressionPhases.createdBy,
        createdAt: leadProgressionPhases.createdAt,
        updatedAt: leadProgressionPhases.updatedAt,
      }
    })
    .from(leadProgressionTracking)
    .leftJoin(leadProgressionPhases, eq(leadProgressionTracking.phaseId, leadProgressionPhases.id))
    .where(and(
      eq(leadProgressionTracking.leadId, leadId),
      eq(leadProgressionTracking.status, 'active')
    ))
    .orderBy(desc(leadProgressionTracking.createdAt))
    .limit(1);

    return result[0] || null;
  }

  async startLeadProgressionPhase(tracking: InsertLeadProgressionTracking): Promise<LeadProgressionTracking> {
    const result = await db.insert(leadProgressionTracking)
      .values(tracking)
      .returning();
    return result[0];
  }

  async updateLeadProgressionTracking(id: number, updates: Partial<LeadProgressionTracking>): Promise<LeadProgressionTracking> {
    const result = await db.update(leadProgressionTracking)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(leadProgressionTracking.id, id))
      .returning();
    return result[0];
  }

  // Recalculate and update lead progression scores
  async recalculateLeadProgressionScores(leadId: number): Promise<void> {
    console.log(`Starting score recalculation for lead ${leadId}`);
    
    // Get current active phase tracking
    const currentPhase = await this.getCurrentLeadPhase(leadId);
    if (!currentPhase) {
      console.log(`No active phase found for lead ${leadId}`);
      return;
    }

    console.log(`Current phase for lead ${leadId}:`, currentPhase);

    // Calculate total phase score from completed activities
    const completedActivities = await db.select({
      pointsEarned: leadActivityExecution.pointsEarned
    })
    .from(leadActivityExecution)
    .where(and(
      eq(leadActivityExecution.leadId, leadId),
      eq(leadActivityExecution.phaseTrackingId, currentPhase.id),
      eq(leadActivityExecution.status, 'completed')
    ));

    console.log(`Found ${completedActivities.length} completed activities for phase:`, completedActivities);

    const totalPhaseScore = completedActivities.reduce((sum, activity) => 
      sum + (activity.pointsEarned || 0), 0);

    // Calculate total lead score across all phases
    const allCompletedActivities = await db.select({
      pointsEarned: leadActivityExecution.pointsEarned
    })
    .from(leadActivityExecution)
    .where(and(
      eq(leadActivityExecution.leadId, leadId),
      eq(leadActivityExecution.status, 'completed')
    ));

    console.log(`Found ${allCompletedActivities.length} total completed activities:`, allCompletedActivities);

    const totalLeadScore = allCompletedActivities.reduce((sum, activity) => 
      sum + (activity.pointsEarned || 0), 0);

    console.log(`Calculated scores - Phase: ${totalPhaseScore}, Total: ${totalLeadScore}`);

    // Update the tracking record with calculated scores
    await this.updateLeadProgressionTracking(currentPhase.id, {
      currentPoints: totalPhaseScore,
      totalPhaseScore: totalPhaseScore,
      totalLeadScore: totalLeadScore
    });

    console.log(`Updated lead ${leadId} scores: Phase=${totalPhaseScore}, Total=${totalLeadScore}`);
  }

  // ===============================
  // Lead Activity Execution
  // ===============================
  
  async getLeadActivityExecutions(leadId: number, phaseTrackingId?: number): Promise<any[]> {
    let query = db.select({
      id: leadActivityExecution.id,
      leadId: leadActivityExecution.leadId,
      activityId: leadActivityExecution.activityId,
      phaseTrackingId: leadActivityExecution.phaseTrackingId,
      status: leadActivityExecution.status,
      pointsEarned: leadActivityExecution.pointsEarned,
      completedBy: leadActivityExecution.completedBy,
      startedAt: leadActivityExecution.startedAt,
      completedAt: leadActivityExecution.completedAt,
      notes: leadActivityExecution.notes,
      createdAt: leadActivityExecution.createdAt,
      updatedAt: leadActivityExecution.updatedAt,
      activity: {
        id: leadProgressionActivities.id,
        phaseId: leadProgressionActivities.phaseId,
        activityTypeId: leadProgressionActivities.activityTypeId,
        name: leadProgressionActivities.name,
        description: leadProgressionActivities.description,
        isMandatory: leadProgressionActivities.isMandatory,
        sortOrder: leadProgressionActivities.sortOrder,
        isActive: leadProgressionActivities.isActive,
        createdBy: leadProgressionActivities.createdBy,
        createdAt: leadProgressionActivities.createdAt,
        updatedAt: leadProgressionActivities.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          code: activityTypes.code,
        }
      }
    })
    .from(leadActivityExecution)
    .leftJoin(leadProgressionActivities, eq(leadActivityExecution.activityId, leadProgressionActivities.id))
    .leftJoin(activityTypes, eq(leadProgressionActivities.activityTypeId, activityTypes.id))
    .orderBy(leadProgressionActivities.sortOrder);

    if (phaseTrackingId) {
      return await query.where(and(
        eq(leadActivityExecution.leadId, leadId),
        eq(leadActivityExecution.phaseTrackingId, phaseTrackingId)
      ));
    }

    return await query.where(eq(leadActivityExecution.leadId, leadId));
  }

  async createLeadActivityExecution(execution: InsertLeadActivityExecution): Promise<LeadActivityExecution> {
    const result = await db.insert(leadActivityExecution)
      .values(execution)
      .returning();
    return result[0];
  }

  async completeLeadActivity(data: {
    leadId: number;
    activityId: number;
    phaseTrackingId: number;
    status: string;
    pointsEarned: number;
    notes?: string;
    templateData?: any;
    completedBy: number;
    completedAt: Date;
  }): Promise<LeadActivityExecution> {
    // First find if there's an existing execution record
    const existingExecution = await db.select()
      .from(leadActivityExecution)
      .where(and(
        eq(leadActivityExecution.leadId, data.leadId),
        eq(leadActivityExecution.activityId, data.activityId),
        eq(leadActivityExecution.phaseTrackingId, data.phaseTrackingId)
      ))
      .limit(1);

    if (existingExecution.length > 0) {
      // Update existing execution
      const result = await db.update(leadActivityExecution)
        .set({
          status: data.status,
          pointsEarned: data.pointsEarned,
          notes: data.notes,
          completedBy: data.completedBy,
          completedAt: data.completedAt,
          updatedAt: new Date(),
        })
        .where(eq(leadActivityExecution.id, existingExecution[0].id))
        .returning();

      // Update phase tracking points
      await this.updatePhaseTrackingPoints(data.phaseTrackingId, data.pointsEarned);
      
      // Recalculate and update lead progression scores
      await this.recalculateLeadProgressionScores(data.leadId);
      
      return result[0];
    } else {
      // Create new execution
      const result = await db.insert(leadActivityExecution)
        .values({
          leadId: data.leadId,
          activityId: data.activityId,
          phaseTrackingId: data.phaseTrackingId,
          status: data.status,
          pointsEarned: data.pointsEarned,
          notes: data.notes,
          completedBy: data.completedBy,
          startedAt: new Date(),
          completedAt: data.completedAt,
        })
        .returning();

      // Update phase tracking points
      await this.updatePhaseTrackingPoints(data.phaseTrackingId, data.pointsEarned);
      
      // Recalculate and update lead progression scores
      await this.recalculateLeadProgressionScores(data.leadId);
      
      return result[0];
    }
  }

  async createLeadActionExecution(execution: InsertLeadActionExecution): Promise<LeadActionExecution> {
    const result = await db.insert(leadActionExecution)
      .values(execution)
      .returning();
    return result[0];
  }

  async updatePhaseTrackingPoints(phaseTrackingId: number, additionalPoints: number): Promise<void> {
    await db.update(leadProgressionTracking)
      .set({
        currentPoints: sql`${leadProgressionTracking.currentPoints} + ${additionalPoints}`,
        updatedAt: new Date(),
      })
      .where(eq(leadProgressionTracking.id, phaseTrackingId));
  }

  async updateLeadActivityExecution(id: number, updates: Partial<LeadActivityExecution>): Promise<LeadActivityExecution> {
    const result = await db.update(leadActivityExecution)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(leadActivityExecution.id, id))
      .returning();
    return result[0];
  }

  // ===============================
  // Lead Action Execution
  // ===============================
  
  async getLeadActionExecutions(activityExecutionId: number): Promise<any[]> {
    return await db.select({
      id: leadActionExecution.id,
      leadId: leadActionExecution.leadId,
      actionId: leadActionExecution.actionId,
      activityExecutionId: leadActionExecution.activityExecutionId,
      outcomeAchieved: leadActionExecution.outcomeAchieved,
      pointsAwarded: leadActionExecution.pointsAwarded,
      notes: leadActionExecution.notes,
      executedBy: leadActionExecution.executedBy,
      executedAt: leadActionExecution.executedAt,
      createdAt: leadActionExecution.createdAt,
      action: {
        id: leadProgressionActions.id,
        activityId: leadProgressionActions.activityId,
        name: leadProgressionActions.name,
        description: leadProgressionActions.description,
        expectedOutcome: leadProgressionActions.expectedOutcome,
        maxPoints: leadProgressionActions.maxPoints,
        negativePoints: leadProgressionActions.negativePoints,
        sortOrder: leadProgressionActions.sortOrder,
        isActive: leadProgressionActions.isActive,
        createdBy: leadProgressionActions.createdBy,
        createdAt: leadProgressionActions.createdAt,
        updatedAt: leadProgressionActions.updatedAt,
      }
    })
    .from(leadActionExecution)
    .leftJoin(leadProgressionActions, eq(leadActionExecution.actionId, leadProgressionActions.id))
    .where(eq(leadActionExecution.activityExecutionId, activityExecutionId))
    .orderBy(leadProgressionActions.sortOrder);
  }

  async getActivityExecutionDetails(executionId: number): Promise<any | null> {
    // Get the main execution record
    const execution = await db.select()
      .from(leadActivityExecution)
      .where(eq(leadActivityExecution.id, executionId))
      .limit(1);
    
    if (!execution.length) {
      return null;
    }
    
    const executionRecord = execution[0];
    
    // Get action executions for this activity execution
    const actionExecutions = await this.getLeadActionExecutions(executionId);
    
    return {
      id: executionRecord.id,
      leadId: executionRecord.leadId,
      activityId: executionRecord.activityId,
      phaseTrackingId: executionRecord.phaseTrackingId,
      status: executionRecord.status,
      pointsEarned: executionRecord.pointsEarned,
      notes: executionRecord.notes,
      completedBy: executionRecord.completedBy,
      startedAt: executionRecord.startedAt,
      completedAt: executionRecord.completedAt,

      actionExecutions: actionExecutions.map(ae => ({
        actionId: ae.actionId,
        outcomeAchieved: ae.outcomeAchieved,
        notes: ae.notes,
        pointsAwarded: ae.pointsAwarded,
        action: ae.action
      })),
      createdAt: executionRecord.createdAt,
      updatedAt: executionRecord.updatedAt
    };
  }

  // ===============================
  // Business Logic Methods
  // ===============================
  
  async canAdvanceToNextPhase(leadId: number, currentPhaseId: number): Promise<{ canAdvance: boolean, currentPoints: number, requiredPoints: number }> {
    // Get current phase tracking
    const currentTracking = await this.getCurrentLeadPhase(leadId);
    if (!currentTracking || currentTracking.phaseId !== currentPhaseId) {
      return { canAdvance: false, currentPoints: 0, requiredPoints: 0 };
    }

    const phase = currentTracking.phase;
    const currentPoints = currentTracking.currentPoints || 0;
    const requiredPoints = phase.minPointsToAdvance || 0;

    return {
      canAdvance: currentPoints >= requiredPoints,
      currentPoints,
      requiredPoints
    };
  }

  async advanceLeadToNextPhase(leadId: number, userId: number): Promise<LeadProgressionTracking | null> {
    // Get current phase
    const currentTracking = await this.getCurrentLeadPhase(leadId);
    if (!currentTracking) return null;

    // Check if can advance
    const { canAdvance } = await this.canAdvanceToNextPhase(leadId, currentTracking.phaseId);
    if (!canAdvance) return null;

    // Get next phase
    const nextPhase = await db.select().from(leadProgressionPhases)
      .where(and(
        eq(leadProgressionPhases.isActive, true),
        eq(leadProgressionPhases.sortOrder, (currentTracking.phase.sortOrder || 0) + 1)
      ))
      .limit(1);

    if (nextPhase.length === 0) return null;

    // Complete current phase
    await this.updateLeadProgressionTracking(currentTracking.id, {
      status: 'completed',
      completedAt: new Date()
    });

    // Start next phase
    return await this.startLeadProgressionPhase({
      leadId,
      phaseId: nextPhase[0].id,
      createdBy: userId
    });
  }

  async getLeadProgressionStats(): Promise<{
    totalPhases: number,
    totalActivities: number,
    totalActions: number,
    activeLeadsInProgression: number
  }> {
    const [phases, activities, actions, leads] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(leadProgressionPhases).where(eq(leadProgressionPhases.isActive, true)),
      db.select({ count: sql<number>`count(*)` }).from(leadProgressionActivities).where(eq(leadProgressionActivities.isActive, true)),
      db.select({ count: sql<number>`count(*)` }).from(leadProgressionActions).where(eq(leadProgressionActions.isActive, true)),
      db.select({ count: sql<number>`count(distinct ${leadProgressionTracking.leadId})` }).from(leadProgressionTracking).where(eq(leadProgressionTracking.status, 'active'))
    ]);

    return {
      totalPhases: Number(phases[0].count),
      totalActivities: Number(activities[0].count),
      totalActions: Number(actions[0].count),
      activeLeadsInProgression: Number(leads[0].count)
    };
  }

  // ===============================
  // Lead Progression Phase-Stage Mapping
  // ===============================

  async getPhaseStageMapping(phaseId?: number): Promise<any[]> {
    let query = db.select({
      id: leadProgressionPhaseStages.id,
      phaseId: leadProgressionPhaseStages.phaseId,
      leadStageId: leadProgressionPhaseStages.leadStageId,
      minPointsToStage: leadProgressionPhaseStages.minPointsToStage,
      sortOrder: leadProgressionPhaseStages.sortOrder,
      isActive: leadProgressionPhaseStages.isActive,
      createdBy: leadProgressionPhaseStages.createdBy,
      createdAt: leadProgressionPhaseStages.createdAt,
      updatedAt: leadProgressionPhaseStages.updatedAt,
      phase: {
        id: leadProgressionPhases.id,
        name: leadProgressionPhases.name,
        code: leadProgressionPhases.code,
        description: leadProgressionPhases.description,
        sortOrder: leadProgressionPhases.sortOrder,
        color: leadProgressionPhases.color,
      },
      leadStage: {
        id: leadStages.id,
        name: leadStages.name,
        code: leadStages.code,
        description: leadStages.description,
        color: leadStages.color,
        sortOrder: leadStages.sortOrder,
        isBeginStage: leadStages.isBeginStage,
        isEndStage: leadStages.isEndStage,
        requiredActivities: leadStages.requiredActivities,
      }
    })
    .from(leadProgressionPhaseStages)
    .leftJoin(leadProgressionPhases, eq(leadProgressionPhaseStages.phaseId, leadProgressionPhases.id))
    .leftJoin(leadStages, eq(leadProgressionPhaseStages.leadStageId, leadStages.id))
    .orderBy(leadProgressionPhases.sortOrder, leadProgressionPhaseStages.sortOrder);

    let result;
    if (phaseId) {
      result = await query.where(and(
        eq(leadProgressionPhaseStages.isActive, true),
        eq(leadProgressionPhaseStages.phaseId, phaseId)
      ));
    } else {
      result = await query.where(eq(leadProgressionPhaseStages.isActive, true));
    }

    // Parse JSON requiredActivities field
    return result.map(mapping => ({
      ...mapping,
      leadStage: mapping.leadStage ? {
        ...mapping.leadStage,
        requiredActivities: mapping.leadStage.requiredActivities 
          ? (typeof mapping.leadStage.requiredActivities === 'string' 
              ? JSON.parse(mapping.leadStage.requiredActivities) 
              : mapping.leadStage.requiredActivities)
          : []
      } : null
    }));
  }

  async getPhaseStages(phaseId: number): Promise<any[]> {
    return await db.select({
      id: leadStages.id,
      name: leadStages.name,
      code: leadStages.code,
      description: leadStages.description,
      color: leadStages.color,
      sortOrder: leadStages.sortOrder,
      isBeginStage: leadStages.isBeginStage,
      isEndStage: leadStages.isEndStage,
      isActive: leadStages.isActive,
      minPointsToStage: leadProgressionPhaseStages.minPointsToStage,
      mappingSortOrder: leadProgressionPhaseStages.sortOrder,
    })
    .from(leadProgressionPhaseStages)
    .innerJoin(leadStages, eq(leadProgressionPhaseStages.leadStageId, leadStages.id))
    .where(and(
      eq(leadProgressionPhaseStages.phaseId, phaseId),
      eq(leadProgressionPhaseStages.isActive, true),
      eq(leadStages.isActive, true)
    ))
    .orderBy(leadProgressionPhaseStages.sortOrder);
  }

  async getAvailableStagesForPhase(phaseId: number): Promise<any[]> {
    // First, get all stage IDs that are already assigned to OTHER phases
    const assignedStageIds = await db.select({
      leadStageId: leadProgressionPhaseStages.leadStageId
    })
    .from(leadProgressionPhaseStages)
    .where(and(
      eq(leadProgressionPhaseStages.isActive, true),
      ne(leadProgressionPhaseStages.phaseId, phaseId) // Exclude current phase
    ));

    const assignedIds = assignedStageIds.map(stage => stage.leadStageId);

    // Now get available stages (not assigned to other phases) with mapping info for current phase
    let whereConditions = [eq(leadStages.isActive, true)];
    
    // If there are stages assigned to other phases, exclude them
    if (assignedIds.length > 0) {
      whereConditions.push(notInArray(leadStages.id, assignedIds));
    }

    return await db.select({
      id: leadStages.id,
      name: leadStages.name,
      code: leadStages.code,
      description: leadStages.description,
      color: leadStages.color,
      sortOrder: leadStages.sortOrder,
      isBeginStage: leadStages.isBeginStage,
      isEndStage: leadStages.isEndStage,
      isActive: leadStages.isActive,
      mapping: {
        id: leadProgressionPhaseStages.id,
        sortOrder: leadProgressionPhaseStages.sortOrder,
        isActive: leadProgressionPhaseStages.isActive,
      }
    })
    .from(leadStages)
    .leftJoin(leadProgressionPhaseStages, and(
      eq(leadProgressionPhaseStages.leadStageId, leadStages.id),
      eq(leadProgressionPhaseStages.phaseId, phaseId),
      eq(leadProgressionPhaseStages.isActive, true)
    ))
    .where(and(...whereConditions))
    .orderBy(leadStages.sortOrder);
  }

  async createPhaseStageMapping(mapping: InsertLeadProgressionPhaseStage): Promise<LeadProgressionPhaseStage> {
    const result = await db.insert(leadProgressionPhaseStages)
      .values(mapping)
      .returning();
    return result[0];
  }

  async updatePhaseStageMapping(id: number, mapping: UpdateLeadProgressionPhaseStage): Promise<LeadProgressionPhaseStage> {
    const result = await db.update(leadProgressionPhaseStages)
      .set({ ...mapping, updatedAt: new Date() })
      .where(eq(leadProgressionPhaseStages.id, id))
      .returning();
    return result[0];
  }

  async deletePhaseStageMapping(id: number): Promise<void> {
    await db.update(leadProgressionPhaseStages)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(leadProgressionPhaseStages.id, id));
  }

  async removeStageFromPhase(phaseId: number, leadStageId: number): Promise<void> {
    await db.update(leadProgressionPhaseStages)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(leadProgressionPhaseStages.phaseId, phaseId),
        eq(leadProgressionPhaseStages.leadStageId, leadStageId)
      ));
  }

  async addStageToPhase(phaseId: number, leadStageId: number, sortOrder: number, userId: number, minPointsToStage: number = 0): Promise<LeadProgressionPhaseStage> {
    // First check if mapping already exists but is inactive
    const existing = await db.select()
      .from(leadProgressionPhaseStages)
      .where(and(
        eq(leadProgressionPhaseStages.phaseId, phaseId),
        eq(leadProgressionPhaseStages.leadStageId, leadStageId)
      ))
      .limit(1);

    if (existing.length > 0) {
      // Reactivate existing mapping
      return await this.updatePhaseStageMapping(existing[0].id, {
        isActive: true,
        sortOrder,
        minPointsToStage,
        updatedAt: new Date()
      });
    } else {
      // Create new mapping
      return await this.createPhaseStageMapping({
        phaseId,
        leadStageId,
        minPointsToStage,
        sortOrder,
        isActive: true,
        createdBy: userId
      });
    }
  }

  // Validation method to check if lead stages are configured before allowing phase setup
  async validateLeadStagesConfiguration(): Promise<{
    isValid: boolean,
    leadStagesCount: number,
    activeLeadStagesCount: number,
    hasBeginStage: boolean,
    hasEndStage: boolean,
    issues: string[]
  }> {
    const leadStagesResult = await db.select({
      total: sql<number>`count(*)`,
      active: sql<number>`count(*) filter (where ${leadStages.isActive} = true)`,
      beginStages: sql<number>`count(*) filter (where ${leadStages.isBeginStage} = true and ${leadStages.isActive} = true)`,
      endStages: sql<number>`count(*) filter (where ${leadStages.isEndStage} = true and ${leadStages.isActive} = true)`
    }).from(leadStages);

    const stats = leadStagesResult[0];
    const totalStages = Number(stats.total);
    const activeStages = Number(stats.active);
    const beginStages = Number(stats.beginStages);
    const endStages = Number(stats.endStages);

    const issues: string[] = [];
    let isValid = true;

    if (activeStages === 0) {
      issues.push("No active lead stages found. Please create lead stages in Master Data Setup first.");
      isValid = false;
    }

    if (activeStages < 3) {
      issues.push("At least 3 active lead stages are recommended for effective progression tracking.");
      isValid = false;
    }

    if (beginStages === 0) {
      issues.push("No begin stage defined. Please mark at least one lead stage as the beginning stage.");
      isValid = false;
    }

    if (beginStages > 1) {
      issues.push("Multiple begin stages found. Only one stage should be marked as the beginning stage.");
      isValid = false;
    }

    if (endStages === 0) {
      issues.push("No end stages defined. Please mark at least one lead stage as an end stage.");
      isValid = false;
    }

    return {
      isValid,
      leadStagesCount: totalStages,
      activeLeadStagesCount: activeStages,
      hasBeginStage: beginStages === 1,
      hasEndStage: endStages > 0,
      issues
    };
  }

  // Get all activities with dependency information for setup interface
  async getActivitiesWithDependencies(): Promise<any[]> {
    // Get activities with basic info first
    const activities = await db.select({
      id: leadProgressionActivities.id,
      phaseId: leadProgressionActivities.phaseId,
      activityTypeId: leadProgressionActivities.activityTypeId,
      name: leadProgressionActivities.name,
      description: leadProgressionActivities.description,
      isMandatory: leadProgressionActivities.isMandatory,
      sortOrder: leadProgressionActivities.sortOrder,
      isActive: leadProgressionActivities.isActive,
      isIndependent: leadProgressionActivities.isIndependent,
      dependsOnActivityId: leadProgressionActivities.dependsOnActivityId,
      dependencyType: leadProgressionActivities.dependencyType,
      createdBy: leadProgressionActivities.createdBy,
      createdAt: leadProgressionActivities.createdAt,
      updatedAt: leadProgressionActivities.updatedAt,
      activityType: {
        name: activityTypes.name,
        code: activityTypes.code,
      },
      phase: {
        name: leadProgressionPhases.name,
        code: leadProgressionPhases.code,
        color: leadProgressionPhases.color,
      }
    })
    .from(leadProgressionActivities)
    .leftJoin(activityTypes, eq(leadProgressionActivities.activityTypeId, activityTypes.id))
    .leftJoin(leadProgressionPhases, eq(leadProgressionActivities.phaseId, leadProgressionPhases.id))
    .where(eq(leadProgressionActivities.isActive, true))
    .orderBy(leadProgressionPhases.sortOrder, leadProgressionActivities.sortOrder);

    // For each activity, fetch dependency info if it exists
    const enrichedActivities = [];
    for (const activity of activities) {
      let dependsOnActivity = null;
      if (activity.dependsOnActivityId) {
        const dependencyResult = await db.select({
          name: leadProgressionActivities.name,
          phase: {
            name: leadProgressionPhases.name,
          }
        })
        .from(leadProgressionActivities)
        .leftJoin(leadProgressionPhases, eq(leadProgressionActivities.phaseId, leadProgressionPhases.id))
        .where(eq(leadProgressionActivities.id, activity.dependsOnActivityId))
        .limit(1);
        
        if (dependencyResult.length > 0) {
          dependsOnActivity = dependencyResult[0];
        }
      }

      enrichedActivities.push({
        ...activity,
        dependsOnActivity
      });
    }

    return enrichedActivities;
  }

  // Update activity dependency configuration
  async updateActivityDependency(
    activityId: number, 
    dependsOnActivityId: number | null, 
    dependencyType: string | null, 
    isIndependent: boolean
  ): Promise<void> {
    await db.update(leadProgressionActivities)
      .set({
        dependsOnActivityId,
        dependencyType,
        isIndependent,
        updatedAt: new Date()
      })
      .where(eq(leadProgressionActivities.id, activityId));
  }

  // ===============================
  // Development Helper Methods
  // ===============================

  // Reset all progression data for a lead (development only)
  async resetLeadProgression(leadId: number): Promise<void> {
    // Delete in proper order to maintain referential integrity
    
    // 1. Delete lead action executions
    await db.delete(leadActionExecution)
      .where(eq(leadActionExecution.leadId, leadId));
    
    // 2. Delete lead activity executions
    await db.delete(leadActivityExecution)
      .where(eq(leadActivityExecution.leadId, leadId));
    
    // 3. Delete lead custom activities (these are stored separately)
    await db.delete(leadCustomActivities)
      .where(eq(leadCustomActivities.leadId, leadId));
    
    // 4. Delete lead progression tracking records
    await db.delete(leadProgressionTracking)
      .where(eq(leadProgressionTracking.leadId, leadId));
    
    console.log(`Reset all configured progression data for lead ${leadId}, including custom activities`);
  }
}