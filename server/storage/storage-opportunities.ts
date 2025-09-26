import { eq, desc, and } from 'drizzle-orm';
import { db } from '../db';
import { opportunities } from '../../shared/schema';
import type { Opportunity, InsertOpportunity } from '../../shared/schema';
import { BaseStorage } from './base';

export class OpportunityStorage extends BaseStorage {
  // Opportunity operations
  async getOpportunities(): Promise<Opportunity[]> {
    return await db.select().from(opportunities).orderBy(desc(opportunities.createdAt));
  }

  async getOpportunity(id: number): Promise<Opportunity | undefined> {
    const [opportunity] = await db.select().from(opportunities).where(eq(opportunities.id, id));
    return opportunity || undefined;
  }

  async getOpportunitiesByAccount(accountId: number): Promise<Opportunity[]> {
    const start = performance.now();
    
    // Use raw SQL for maximum performance
    const result = await this.executeRawQuery(
      'SELECT * FROM opportunities WHERE account_id = $1 ORDER BY created_at DESC LIMIT 100',
      [accountId]
    );
    
    const end = performance.now();
    console.log(`getOpportunitiesByAccount(${accountId}) took ${end - start}ms`);
    return result as Opportunity[];
  }

  async createOpportunity(insertOpportunity: InsertOpportunity): Promise<Opportunity> {
    const [opportunity] = await db.insert(opportunities).values(insertOpportunity).returning();
    return opportunity;
  }

  async updateOpportunity(id: number, updateData: Partial<InsertOpportunity>): Promise<Opportunity | undefined> {
    const [opportunity] = await db.update(opportunities)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(opportunities.id, id))
      .returning();
    return opportunity || undefined;
  }

  async deleteOpportunity(id: number): Promise<boolean> {
    const [opportunity] = await db.delete(opportunities)
      .where(eq(opportunities.id, id))
      .returning();
    return !!opportunity;
  }
}