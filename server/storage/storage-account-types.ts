import { eq } from "drizzle-orm";
import { db } from "../db";
import { accountTypes, type AccountType, type InsertAccountType, type UpdateAccountType } from "../../shared/schema.js";
import { BaseStorage } from "./base";

export class AccountTypesStorage extends BaseStorage {
  async getAllAccountTypes(): Promise<AccountType[]> {
    return await db.select().from(accountTypes).where(eq(accountTypes.isActive, true));
  }

  async getAccountTypeById(id: number): Promise<AccountType | undefined> {
    const [accountType] = await db.select().from(accountTypes).where(eq(accountTypes.id, id));
    return accountType;
  }

  async getAccountTypeByCode(code: string): Promise<AccountType | undefined> {
    const [accountType] = await db.select().from(accountTypes).where(eq(accountTypes.code, code));
    return accountType;
  }

  async createAccountType(insertAccountType: InsertAccountType): Promise<AccountType> {
    const [accountType] = await db
      .insert(accountTypes)
      .values(insertAccountType)
      .returning();
    return accountType;
  }

  async updateAccountType(id: number, updateAccountType: UpdateAccountType): Promise<AccountType | undefined> {
    const [accountType] = await db
      .update(accountTypes)
      .set({ ...updateAccountType, updatedAt: new Date() })
      .where(eq(accountTypes.id, id))
      .returning();
    return accountType;
  }

  async deleteAccountType(id: number): Promise<boolean> {
    // Soft delete - set isActive to false
    const [accountType] = await db
      .update(accountTypes)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(accountTypes.id, id))
      .returning();
    return !!accountType;
  }

  async searchAccountTypes(query: string): Promise<AccountType[]> {
    return await db.select().from(accountTypes)
      .where(eq(accountTypes.isActive, true))
      .then(types => types.filter(type => 
        type.name.toLowerCase().includes(query.toLowerCase()) ||
        type.code.toLowerCase().includes(query.toLowerCase()) ||
        type.description?.toLowerCase().includes(query.toLowerCase())
      ));
  }
}