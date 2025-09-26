import { eq, desc, and, or } from 'drizzle-orm';
import { db } from '../db';
import { followupTasks, activityTypes, leads, users } from '../../shared/schema';
import type { 
  FollowupTask, 
  InsertFollowupTask, 
  UpdateFollowupTask,
  CompleteFollowupTask,
  CancelFollowupTask,
  ExtendFollowupTask
} from '../../shared/schema';
import { BaseStorage } from './base';

export class FollowupTaskStorage extends BaseStorage {
  
  // Get all followup tasks with activity type and lead info
  async getAllFollowupTasks(): Promise<any[]> {
    const result = await db
      .select({
        id: followupTasks.id,
        leadId: followupTasks.leadId,
        title: followupTasks.title,
        activityTypeId: followupTasks.activityTypeId,
        plannedDate: followupTasks.plannedDate,
        priority: followupTasks.priority,
        notes: followupTasks.notes,
        status: followupTasks.status,
        completedAt: followupTasks.completedAt,
        completionComments: followupTasks.completionComments,
        cancelledAt: followupTasks.cancelledAt,
        cancellationReason: followupTasks.cancellationReason,
        originalPlannedDate: followupTasks.originalPlannedDate,
        extensionReason: followupTasks.extensionReason,
        extendedAt: followupTasks.extendedAt,
        createdBy: followupTasks.createdBy,
        createdAt: followupTasks.createdAt,
        updatedAt: followupTasks.updatedAt,
        activityTypeName: activityTypes.name,
        activityTypeColor: activityTypes.color,
        leadName: leads.leadName,
        leadEmail: leads.email,
        createdByName: users.username,
      })
      .from(followupTasks)
      .leftJoin(activityTypes, eq(followupTasks.activityTypeId, activityTypes.id))
      .leftJoin(leads, eq(followupTasks.leadId, leads.id))
      .leftJoin(users, eq(followupTasks.createdBy, users.id))
      .orderBy(desc(followupTasks.plannedDate));
    
    return result;
  }

  // Get followup tasks by lead ID
  async getFollowupTasksByLead(leadId: number): Promise<any[]> {
    const result = await db
      .select({
        id: followupTasks.id,
        leadId: followupTasks.leadId,
        title: followupTasks.title,
        activityTypeId: followupTasks.activityTypeId,
        plannedDate: followupTasks.plannedDate,
        priority: followupTasks.priority,
        notes: followupTasks.notes,
        status: followupTasks.status,
        completedAt: followupTasks.completedAt,
        completionComments: followupTasks.completionComments,
        cancelledAt: followupTasks.cancelledAt,
        cancellationReason: followupTasks.cancellationReason,
        originalPlannedDate: followupTasks.originalPlannedDate,
        extensionReason: followupTasks.extensionReason,
        extendedAt: followupTasks.extendedAt,
        createdBy: followupTasks.createdBy,
        createdAt: followupTasks.createdAt,
        updatedAt: followupTasks.updatedAt,
        activityTypeName: activityTypes.name,
        activityTypeColor: activityTypes.color,
        createdByName: users.username,
      })
      .from(followupTasks)
      .leftJoin(activityTypes, eq(followupTasks.activityTypeId, activityTypes.id))
      .leftJoin(users, eq(followupTasks.createdBy, users.id))
      .where(eq(followupTasks.leadId, leadId))
      .orderBy(desc(followupTasks.plannedDate));
    
    return result;
  }

  // Get single followup task
  async getFollowupTask(id: number): Promise<FollowupTask | undefined> {
    const [task] = await db.select().from(followupTasks).where(eq(followupTasks.id, id));
    return task || undefined;
  }

  // Create new followup task
  async createFollowupTask(data: InsertFollowupTask): Promise<FollowupTask> {
    const [task] = await db.insert(followupTasks).values(data).returning();
    return task;
  }

  // Update followup task
  async updateFollowupTask(id: number, data: UpdateFollowupTask): Promise<FollowupTask | undefined> {
    const [task] = await db
      .update(followupTasks)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(followupTasks.id, id))
      .returning();
    return task || undefined;
  }

  // Complete followup task
  async completeFollowupTask(id: number, data: CompleteFollowupTask): Promise<FollowupTask | undefined> {
    const [task] = await db
      .update(followupTasks)
      .set({
        status: 'completed',
        completedAt: new Date(),
        completionComments: data.completionComments || null,
        updatedAt: new Date(),
      })
      .where(eq(followupTasks.id, id))
      .returning();
    return task || undefined;
  }

  // Cancel followup task
  async cancelFollowupTask(id: number, data: CancelFollowupTask): Promise<FollowupTask | undefined> {
    const [task] = await db
      .update(followupTasks)
      .set({
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: data.cancellationReason,
        updatedAt: new Date(),
      })
      .where(eq(followupTasks.id, id))
      .returning();
    return task || undefined;
  }

  // Extend followup task
  async extendFollowupTask(id: number, data: ExtendFollowupTask): Promise<FollowupTask | undefined> {
    // First get the current task to store original date
    const [currentTask] = await db.select().from(followupTasks).where(eq(followupTasks.id, id));
    if (!currentTask) return undefined;

    const [task] = await db
      .update(followupTasks)
      .set({
        status: 'extended',
        originalPlannedDate: currentTask.originalPlannedDate || currentTask.plannedDate,
        plannedDate: data.newPlannedDate,
        extensionReason: data.extensionReason,
        extendedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(followupTasks.id, id))
      .returning();
    return task || undefined;
  }

  // Delete followup task
  async deleteFollowupTask(id: number): Promise<boolean> {
    const result = await db.delete(followupTasks).where(eq(followupTasks.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Get tasks by user
  async getFollowupTasksByUser(userId: number): Promise<any[]> {
    const result = await db
      .select({
        id: followupTasks.id,
        leadId: followupTasks.leadId,
        title: followupTasks.title,
        activityTypeId: followupTasks.activityTypeId,
        plannedDate: followupTasks.plannedDate,
        priority: followupTasks.priority,
        notes: followupTasks.notes,
        status: followupTasks.status,
        completedAt: followupTasks.completedAt,
        completionComments: followupTasks.completionComments,
        cancelledAt: followupTasks.cancelledAt,
        cancellationReason: followupTasks.cancellationReason,
        originalPlannedDate: followupTasks.originalPlannedDate,
        extensionReason: followupTasks.extensionReason,
        extendedAt: followupTasks.extendedAt,
        createdBy: followupTasks.createdBy,
        createdAt: followupTasks.createdAt,
        updatedAt: followupTasks.updatedAt,
        activityTypeName: activityTypes.name,
        activityTypeColor: activityTypes.color,
        leadName: leads.leadName,
        leadEmail: leads.email,
      })
      .from(followupTasks)
      .leftJoin(activityTypes, eq(followupTasks.activityTypeId, activityTypes.id))
      .leftJoin(leads, eq(followupTasks.leadId, leads.id))
      .where(eq(followupTasks.createdBy, userId))
      .orderBy(desc(followupTasks.plannedDate));
    
    return result;
  }

  // Get task statistics
  async getFollowupTaskStats(): Promise<any> {
    const totalQuery = db.select().from(followupTasks);
    const pendingQuery = db.select().from(followupTasks).where(eq(followupTasks.status, 'pending'));
    const completedQuery = db.select().from(followupTasks).where(eq(followupTasks.status, 'completed'));
    const cancelledQuery = db.select().from(followupTasks).where(eq(followupTasks.status, 'cancelled'));
    const extendedQuery = db.select().from(followupTasks).where(eq(followupTasks.status, 'extended'));

    const [total, pending, completed, cancelled, extended] = await Promise.all([
      totalQuery,
      pendingQuery,
      completedQuery,
      cancelledQuery,
      extendedQuery,
    ]);

    return {
      total: total.length,
      pending: pending.length,
      completed: completed.length,
      cancelled: cancelled.length,
      extended: extended.length,
    };
  }
}