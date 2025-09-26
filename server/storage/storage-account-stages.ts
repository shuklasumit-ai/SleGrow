import { eq } from "drizzle-orm";
import { db } from "../db";
import { accountStages, type AccountStage, type InsertAccountStage, type UpdateAccountStage } from "../../shared/schema.js";
import { BaseStorage } from "./base";

export class AccountStagesStorage extends BaseStorage {
  async getAllAccountStages(): Promise<AccountStage[]> {
    return await db.select().from(accountStages)
      .where(eq(accountStages.isActive, true))
      .orderBy(accountStages.sortOrder, accountStages.name);
  }

  async getAccountStageById(id: number): Promise<AccountStage | undefined> {
    const [accountStage] = await db.select().from(accountStages).where(eq(accountStages.id, id));
    return accountStage;
  }

  async getAccountStageByCode(code: string): Promise<AccountStage | undefined> {
    const [accountStage] = await db.select().from(accountStages).where(eq(accountStages.code, code));
    return accountStage;
  }

  async createAccountStage(insertAccountStage: InsertAccountStage): Promise<AccountStage> {
    const [accountStage] = await db
      .insert(accountStages)
      .values(insertAccountStage)
      .returning();
    return accountStage;
  }

  async updateAccountStage(id: number, updateAccountStage: UpdateAccountStage): Promise<AccountStage | undefined> {
    const [accountStage] = await db
      .update(accountStages)
      .set({ ...updateAccountStage, updatedAt: new Date() })
      .where(eq(accountStages.id, id))
      .returning();
    return accountStage;
  }

  async deleteAccountStage(id: number): Promise<boolean> {
    // Soft delete - set isActive to false
    const [accountStage] = await db
      .update(accountStages)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(accountStages.id, id))
      .returning();
    return !!accountStage;
  }

  async searchAccountStages(query: string): Promise<AccountStage[]> {
    return await db.select().from(accountStages)
      .where(eq(accountStages.isActive, true))
      .then(stages => stages.filter(stage => 
        stage.name.toLowerCase().includes(query.toLowerCase()) ||
        stage.code.toLowerCase().includes(query.toLowerCase()) ||
        stage.description?.toLowerCase().includes(query.toLowerCase())
      ));
  }

  async reorderAccountStages(stageOrders: { id: number; sortOrder: number }[]): Promise<void> {
    for (const { id, sortOrder } of stageOrders) {
      await db
        .update(accountStages)
        .set({ sortOrder, updatedAt: new Date() })
        .where(eq(accountStages.id, id));
    }
  }
}