import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '../db';
import { leadCustomActivities, activityTypes, activityTemplates, users } from '../../shared/schema';
import type { LeadCustomActivity, InsertLeadCustomActivity, UpdateLeadCustomActivity } from '../../shared/schema';
import { BaseStorage } from './base-storage';
import { ActivityTemplateStorage } from './storage-activity-templates';

export class LeadCustomActivityStorage extends BaseStorage {
  // Get all custom activities for a specific lead
  async getLeadCustomActivities(leadId: number): Promise<(LeadCustomActivity & { 
    activityType: any; 
    template?: any; 
  })[]> {
    const activities = await db
      .select()
      .from(leadCustomActivities)
      .where(eq(leadCustomActivities.leadId, leadId))
      .orderBy(desc(leadCustomActivities.createdAt));
    
    // Get related data separately
    const result = [];
    for (const activity of activities) {
      // Get activity type
      let activityType = null;
      if (activity.activityTypeId) {
        const [type] = await db
          .select()
          .from(activityTypes)
          .where(eq(activityTypes.id, activity.activityTypeId));
        if (type) {
          activityType = {
            id: type.id,
            name: type.name,
            code: type.code,
            color: type.color,
            icon: type.icon,
          };
        }
      }

      // Get template with full structure
      let template = null;
      if (activity.templateId) {
        const activityTemplateStorage = new ActivityTemplateStorage();
        template = await activityTemplateStorage.getTemplateWithActions(activity.templateId);
      }

      result.push({
        ...activity,
        activityType,
        template
      });
    }

    return result;
  }

  // Get a specific custom activity by ID
  async getLeadCustomActivity(id: number): Promise<LeadCustomActivity | undefined> {
    const [activity] = await db
      .select()
      .from(leadCustomActivities)
      .where(eq(leadCustomActivities.id, id));
    return activity || undefined;
  }

  // Create a new custom activity
  async createLeadCustomActivity(insertActivity: InsertLeadCustomActivity): Promise<LeadCustomActivity> {
    const [activity] = await db
      .insert(leadCustomActivities)
      .values({
        ...insertActivity,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return activity;
  }

  // Update a custom activity
  async updateLeadCustomActivity(id: number, updateActivity: UpdateLeadCustomActivity): Promise<LeadCustomActivity | undefined> {
    const [activity] = await db
      .update(leadCustomActivities)
      .set({
        ...updateActivity,
        updatedAt: new Date(),
      })
      .where(eq(leadCustomActivities.id, id))
      .returning();
    return activity || undefined;
  }

  // Delete a custom activity
  async deleteLeadCustomActivity(id: number): Promise<boolean> {
    const result = await db
      .delete(leadCustomActivities)
      .where(eq(leadCustomActivities.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Mark activity as completed
  async completeLeadCustomActivity(id: number, completedBy: number, notes?: string): Promise<LeadCustomActivity | undefined> {
    const [activity] = await db
      .update(leadCustomActivities)
      .set({
        status: 'completed',
        completedAt: new Date(),
        notes: notes,
        updatedAt: new Date(),
      })
      .where(eq(leadCustomActivities.id, id))
      .returning();
    return activity || undefined;
  }

  // Get activity statistics for a lead
  async getLeadCustomActivityStats(leadId: number): Promise<{
    total: number;
    pending: number;
    completed: number;
    inProgress: number;
  }> {
    const activities = await db
      .select({ status: leadCustomActivities.status })
      .from(leadCustomActivities)
      .where(eq(leadCustomActivities.leadId, leadId));

    return {
      total: activities.length,
      pending: activities.filter(a => a.status === 'pending').length,
      completed: activities.filter(a => a.status === 'completed').length,
      inProgress: activities.filter(a => a.status === 'in_progress').length,
    };
  }
}