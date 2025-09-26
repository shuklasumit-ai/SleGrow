import { eq, desc, ilike, and } from 'drizzle-orm';
import { db } from '../db';
import { activityTypes } from '../../shared/schema';
import type { ActivityType, InsertActivityType, UpdateActivityType } from '../../shared/schema';
import { BaseStorage } from './base';

export class ActivityTypeStorage extends BaseStorage {
  async getAllActivityTypes(): Promise<ActivityType[]> {
    return await db.select().from(activityTypes).orderBy(desc(activityTypes.createdAt));
  }

  async getActivityTypeById(id: number): Promise<ActivityType | undefined> {
    const [activityType] = await db.select().from(activityTypes).where(eq(activityTypes.id, id));
    return activityType || undefined;
  }

  async getActivityTypeByCode(code: string): Promise<ActivityType | undefined> {
    const [activityType] = await db.select().from(activityTypes).where(eq(activityTypes.code, code));
    return activityType || undefined;
  }

  async createActivityType(insertActivityType: InsertActivityType): Promise<ActivityType> {
    // Generate code from name
    const code = insertActivityType.name.toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .substring(0, 10);
    
    const [activityType] = await db.insert(activityTypes).values({
      ...insertActivityType,
      code,
    }).returning();
    return activityType;
  }

  async updateActivityType(id: number, updateActivityType: UpdateActivityType): Promise<ActivityType | undefined> {
    // Check if this is a system-defined activity type
    const [existingActivityType] = await db.select().from(activityTypes).where(eq(activityTypes.id, id));
    if (!existingActivityType) {
      return undefined;
    }
    
    if (existingActivityType.isSystemDefined) {
      throw new Error('System-defined activity types cannot be modified');
    }

    const [activityType] = await db.update(activityTypes)
      .set({
        ...updateActivityType,
        updatedAt: new Date(),
      })
      .where(eq(activityTypes.id, id))
      .returning();
    return activityType || undefined;
  }

  async deleteActivityType(id: number): Promise<boolean> {
    // Check if this is a system-defined activity type
    const [existingActivityType] = await db.select().from(activityTypes).where(eq(activityTypes.id, id));
    if (!existingActivityType) {
      return false;
    }
    
    if (existingActivityType.isSystemDefined) {
      throw new Error('System-defined activity types cannot be deleted');
    }

    // Instead of actual deletion, mark as inactive
    const [activityType] = await db.update(activityTypes)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(activityTypes.id, id))
      .returning();
    
    return !!activityType;
  }

  async searchActivityTypes(query: string): Promise<ActivityType[]> {
    return await db.select().from(activityTypes)
      .where(
        and(
          eq(activityTypes.isActive, true),
          ilike(activityTypes.name, `%${query}%`)
        )
      )
      .orderBy(activityTypes.name);
  }

  async getActivityTypeStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    system: number;
    user: number;
  }> {
    const allActivityTypes = await db.select().from(activityTypes);
    
    return {
      total: allActivityTypes.length,
      active: allActivityTypes.filter(at => at.isActive).length,
      inactive: allActivityTypes.filter(at => !at.isActive).length,
      system: allActivityTypes.filter(at => at.isSystemDefined).length,
      user: allActivityTypes.filter(at => !at.isSystemDefined).length,
    };
  }
}