import { db } from "../db";
import { leadStages, type InsertLeadStage, type UpdateLeadStage, type LeadStage } from "../../shared/schema.js";
import { eq, ilike, and, sql, desc, ne } from "drizzle-orm";

export class LeadStageStorage {
  // Get all lead stages with optional search and end stage filter
  async getAllLeadStages(search?: string, endStagesOnly?: boolean): Promise<LeadStage[]> {
    const conditions = [];
    
    if (search) {
      conditions.push(ilike(leadStages.name, `%${search}%`));
    }
    
    if (endStagesOnly) {
      conditions.push(eq(leadStages.isEndStage, true));
    }

    const stages = await db
      .select()
      .from(leadStages)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(leadStages.sortOrder, leadStages.name);

    // Parse JSON requiredActivities field
    return stages.map(stage => ({
      ...stage,
      requiredActivities: stage.requiredActivities 
        ? (typeof stage.requiredActivities === 'string' 
            ? JSON.parse(stage.requiredActivities) 
            : stage.requiredActivities)
        : []
    }));
  }

  // Get lead stage by ID
  async getLeadStageById(id: number): Promise<LeadStage | undefined> {
    const result = await db
      .select()
      .from(leadStages)
      .where(eq(leadStages.id, id))
      .limit(1);
    
    if (result[0]) {
      return {
        ...result[0],
        requiredActivities: result[0].requiredActivities 
          ? (typeof result[0].requiredActivities === 'string' 
              ? JSON.parse(result[0].requiredActivities) 
              : result[0].requiredActivities)
          : []
      };
    }
    
    return undefined;
  }

  // Get lead stage by code
  async getLeadStageByCode(code: string): Promise<LeadStage | undefined> {
    const result = await db
      .select()
      .from(leadStages)
      .where(eq(leadStages.code, code))
      .limit(1);
    
    return result[0];
  }

  // Create new lead stage
  async createLeadStage(data: InsertLeadStage): Promise<LeadStage> {
    // Generate code from name (uppercase, spaces to underscores, limit to 10 chars)
    const code = data.name
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 10);

    // Check if code already exists
    const existingCode = await this.getLeadStageByCode(code);
    if (existingCode) {
      throw new Error(`Code "${code}" already exists. Please use a different name.`);
    }

    // Business rule: Only one begin stage allowed
    if (data.isBeginStage) {
      const existingBeginStage = await db
        .select()
        .from(leadStages)
        .where(eq(leadStages.isBeginStage, true))
        .limit(1);
      
      if (existingBeginStage.length > 0) {
        throw new Error(`Only one begin stage is allowed. "${existingBeginStage[0].name}" is already set as the begin stage.`);
      }
    }

    // Get next sort order
    const maxSortOrder = await db
      .select({ maxSort: sql`COALESCE(MAX(${leadStages.sortOrder}), 0)` })
      .from(leadStages);
    
    const nextSortOrder = (maxSortOrder[0]?.maxSort as number || 0) + 1;

    const result = await db
      .insert(leadStages)
      .values({
        ...data,
        code,
        sortOrder: nextSortOrder,
      })
      .returning();

    return result[0];
  }

  // Update lead stage
  async updateLeadStage(id: number, data: UpdateLeadStage): Promise<LeadStage> {
    // Business rule: Only one begin stage allowed
    if (data.isBeginStage) {
      const existingBeginStage = await db
        .select()
        .from(leadStages)
        .where(and(
          eq(leadStages.isBeginStage, true), 
          ne(leadStages.id, id) // Exclude current stage being updated
        ))
        .limit(1);
      
      if (existingBeginStage.length > 0) {
        throw new Error(`Only one begin stage is allowed. "${existingBeginStage[0].name}" is already set as the begin stage.`);
      }
    }

    const result = await db
      .update(leadStages)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(leadStages.id, id))
      .returning();

    if (result.length === 0) {
      throw new Error(`Lead stage with ID ${id} not found`);
    }

    return result[0];
  }

  // Hard delete lead stage (permanently remove from database)
  async deleteLeadStage(id: number): Promise<void> {
    const result = await db
      .delete(leadStages)
      .where(eq(leadStages.id, id))
      .returning();

    if (result.length === 0) {
      throw new Error(`Lead stage with ID ${id} not found`);
    }
  }

  // Get lead stage statistics (only counts existing stages since we use hard deletes)
  async getLeadStageStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const stats = await db
      .select({
        total: sql`COUNT(*)`,
        active: sql`COUNT(CASE WHEN ${leadStages.isActive} = true THEN 1 END)`,
        inactive: sql`COUNT(CASE WHEN ${leadStages.isActive} = false THEN 1 END)`,
      })
      .from(leadStages);

    return {
      total: Number(stats[0]?.total || 0),
      active: Number(stats[0]?.active || 0),
      inactive: Number(stats[0]?.inactive || 0),
    };
  }

  // Reorder lead stages
  async reorderLeadStages(orderedIds: number[]): Promise<void> {
    const updates = orderedIds.map((id, index) => 
      db.update(leadStages)
        .set({ sortOrder: index + 1, updatedAt: new Date() })
        .where(eq(leadStages.id, id))
    );

    await Promise.all(updates);
  }

  // Update required activities for a lead stage
  async updateRequiredActivities(id: number, requiredActivities: number[]): Promise<LeadStage | undefined> {
    const result = await db
      .update(leadStages)
      .set({ 
        requiredActivities: JSON.stringify(requiredActivities),
        updatedAt: new Date() 
      })
      .where(eq(leadStages.id, id))
      .returning();
    
    return result[0];
  }
}

export const leadStageStorage = new LeadStageStorage();