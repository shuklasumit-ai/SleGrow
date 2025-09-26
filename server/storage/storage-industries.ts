import { eq } from "drizzle-orm";
import { db } from "../db";
import { industries, type Industry, type InsertIndustry, type UpdateIndustry } from "../../shared/schema.js";
import { BaseStorage } from "./base";

export class IndustriesStorage extends BaseStorage {
  async getAllIndustries(): Promise<Industry[]> {
    return await db.select().from(industries)
      .where(eq(industries.isActive, true))
      .orderBy(industries.name);
  }

  async getIndustryById(id: number): Promise<Industry | undefined> {
    const [industry] = await db.select().from(industries).where(eq(industries.id, id));
    return industry;
  }

  async getIndustryByCode(code: string): Promise<Industry | undefined> {
    const [industry] = await db.select().from(industries).where(eq(industries.code, code));
    return industry;
  }

  async createIndustry(insertIndustry: InsertIndustry): Promise<Industry> {
    const [industry] = await db
      .insert(industries)
      .values(insertIndustry)
      .returning();
    return industry;
  }

  async updateIndustry(id: number, updateIndustry: UpdateIndustry): Promise<Industry | undefined> {
    const [industry] = await db
      .update(industries)
      .set({ ...updateIndustry, updatedAt: new Date() })
      .where(eq(industries.id, id))
      .returning();
    return industry;
  }

  async deleteIndustry(id: number): Promise<boolean> {
    // Soft delete - set isActive to false
    const [industry] = await db
      .update(industries)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(industries.id, id))
      .returning();
    return !!industry;
  }

  async searchIndustries(query: string): Promise<Industry[]> {
    return await db.select().from(industries)
      .where(eq(industries.isActive, true))
      .then(industries => industries.filter(industry => 
        industry.name.toLowerCase().includes(query.toLowerCase()) ||
        industry.code.toLowerCase().includes(query.toLowerCase()) ||
        industry.description?.toLowerCase().includes(query.toLowerCase())
      ));
  }

  async getIndustriesByIds(ids: number[]): Promise<Industry[]> {
    return await db.select().from(industries)
      .where(eq(industries.isActive, true))
      .then(industries => industries.filter(industry => ids.includes(industry.id)));
  }
}