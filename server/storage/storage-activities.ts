import { eq, desc, and } from 'drizzle-orm';
import { db } from '../db';
import { accountActivities } from '../../shared/schema';
import type { AccountActivity, InsertAccountActivity } from '../../shared/schema';
import { BaseStorage } from './base';

export class ActivityStorage extends BaseStorage {
  // Account Activity operations
  async getAccountActivities(): Promise<AccountActivity[]> {
    return await db.select().from(accountActivities).orderBy(desc(accountActivities.createdAt));
  }

  async getAccountActivity(id: number): Promise<AccountActivity | undefined> {
    const [activity] = await db.select().from(accountActivities).where(eq(accountActivities.id, id));
    return activity || undefined;
  }

  async getAccountActivitiesByAccount(accountId: number): Promise<AccountActivity[]> {
    const start = performance.now();
    
    // Use raw SQL for maximum performance
    const result = await this.executeRawQuery(
      'SELECT * FROM account_activities WHERE account_id = $1 ORDER BY created_at DESC LIMIT 100',
      [accountId]
    );
    
    const end = performance.now();
    console.log(`getAccountActivitiesByAccount(${accountId}) took ${end - start}ms`);
    return result as AccountActivity[];
  }

  async createAccountActivity(insertActivity: InsertAccountActivity): Promise<AccountActivity> {
    const [activity] = await db.insert(accountActivities).values(insertActivity).returning();
    return activity;
  }

  async updateAccountActivity(id: number, updateData: Partial<InsertAccountActivity>): Promise<AccountActivity | undefined> {
    const [activity] = await db.update(accountActivities)
      .set({ ...updateData })
      .where(eq(accountActivities.id, id))
      .returning();
    return activity || undefined;
  }

  async deleteAccountActivity(id: number): Promise<boolean> {
    const [activity] = await db.delete(accountActivities)
      .where(eq(accountActivities.id, id))
      .returning();
    return !!activity;
  }
}