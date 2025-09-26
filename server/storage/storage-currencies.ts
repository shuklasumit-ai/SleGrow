import { db } from "../db";
import { currencies } from "../../shared/schema.js";
import type { InsertCurrency, UpdateCurrency, Currency } from "../../shared/schema.js";
import { eq, desc } from "drizzle-orm";

export class CurrencyStorage {
  // Get all currencies
  async getAllCurrencies(): Promise<Currency[]> {
    return await db
      .select()
      .from(currencies)
      .where(eq(currencies.isActive, true))
      .orderBy(desc(currencies.isDefault), currencies.name);
  }

  // Get currency by ID
  async getCurrencyById(id: number): Promise<Currency | null> {
    const [currency] = await db
      .select()
      .from(currencies)
      .where(eq(currencies.id, id))
      .limit(1);
    
    return currency || null;
  }

  // Get currency by code
  async getCurrencyByCode(code: string): Promise<Currency | null> {
    const [currency] = await db
      .select()
      .from(currencies)
      .where(eq(currencies.code, code.toUpperCase()))
      .limit(1);
    
    return currency || null;
  }

  // Get default currency
  async getDefaultCurrency(): Promise<Currency | null> {
    const [currency] = await db
      .select()
      .from(currencies)
      .where(eq(currencies.isDefault, true))
      .limit(1);
    
    return currency || null;
  }

  // Create currency
  async createCurrency(currencyData: InsertCurrency): Promise<Currency> {
    // If this is being set as default, unset all other defaults first
    if (currencyData.isDefault) {
      await db
        .update(currencies)
        .set({ isDefault: false })
        .where(eq(currencies.isDefault, true));
    }

    const [currency] = await db
      .insert(currencies)
      .values({
        ...currencyData,
        code: currencyData.code.toUpperCase(),
      })
      .returning();
    
    return currency;
  }

  // Update currency
  async updateCurrency(id: number, updateData: UpdateCurrency): Promise<Currency | null> {
    // If this is being set as default, unset all other defaults first
    if (updateData.isDefault) {
      await db
        .update(currencies)
        .set({ isDefault: false })
        .where(eq(currencies.isDefault, true));
    }

    const [currency] = await db
      .update(currencies)
      .set({
        ...updateData,
        code: updateData.code ? updateData.code.toUpperCase() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(currencies.id, id))
      .returning();
    
    return currency || null;
  }

  // Soft delete currency (set isActive to false)
  async deleteCurrency(id: number): Promise<boolean> {
    // Check if this is the default currency
    const currency = await this.getCurrencyById(id);
    if (currency?.isDefault) {
      throw new Error("Cannot delete the default currency. Set another currency as default first.");
    }

    const [updated] = await db
      .update(currencies)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(currencies.id, id))
      .returning();
    
    return !!updated;
  }

  // Set default currency
  async setDefaultCurrency(id: number): Promise<Currency | null> {
    // First, unset all defaults
    await db
      .update(currencies)
      .set({ isDefault: false })
      .where(eq(currencies.isDefault, true));

    // Set the new default
    const [currency] = await db
      .update(currencies)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(eq(currencies.id, id))
      .returning();
    
    return currency || null;
  }

  // Get currency statistics
  async getCurrencyStats(): Promise<{ total: number; active: number; defaultCurrency: string | null }> {
    const allCurrencies = await db.select().from(currencies);
    const activeCurrencies = allCurrencies.filter(c => c.isActive);
    const defaultCurrency = allCurrencies.find(c => c.isDefault);

    return {
      total: allCurrencies.length,
      active: activeCurrencies.length,
      defaultCurrency: defaultCurrency?.code || null,
    };
  }
}

export const currencyStorage = new CurrencyStorage();