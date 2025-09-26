import { eq, desc, ilike, and } from 'drizzle-orm';
import { db } from '../db';
import { productTypes, type ProductType, type InsertProductType, type UpdateProductType } from '../../shared/schema.js';
import { BaseStorage } from './base';

export class ProductTypeStorage extends BaseStorage {
  
  // Generate unique code for product type
  private generateProductTypeCode(name: string): string {
    // Create code from name: remove spaces, special chars, uppercase, max 10 chars
    const baseCode = name
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .substring(0, 8);
    
    // Add timestamp suffix to ensure uniqueness
    const timestamp = Date.now().toString().slice(-3);
    return `${baseCode}${timestamp}`;
  }

  async getProductTypes(): Promise<ProductType[]> {
    return db.select().from(productTypes).where(eq(productTypes.isActive, true)).orderBy(desc(productTypes.createdAt));
  }

  async getProductType(id: number): Promise<ProductType | null> {
    const [result] = await db.select().from(productTypes).where(and(eq(productTypes.id, id), eq(productTypes.isActive, true)));
    return result || null;
  }

  async getProductTypeByCode(code: string): Promise<ProductType | null> {
    const [result] = await db.select().from(productTypes).where(and(eq(productTypes.code, code), eq(productTypes.isActive, true)));
    return result || null;
  }

  async searchProductTypes(searchTerm: string): Promise<ProductType[]> {
    return db.select()
      .from(productTypes)
      .where(
        and(
          eq(productTypes.isActive, true),
          ilike(productTypes.name, `%${searchTerm}%`)
        )
      )
      .orderBy(desc(productTypes.createdAt));
  }

  async createProductType(data: InsertProductType): Promise<ProductType> {
    // Generate unique code
    const code = this.generateProductTypeCode(data.name);
    
    const [result] = await db.insert(productTypes).values({
      ...data,
      code,
      updatedAt: new Date()
    }).returning();
    
    return result;
  }

  async updateProductType(id: number, data: UpdateProductType): Promise<ProductType | null> {
    const [result] = await db
      .update(productTypes)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(and(eq(productTypes.id, id), eq(productTypes.isActive, true)))
      .returning();
    
    return result || null;
  }

  async deleteProductType(id: number): Promise<boolean> {
    // Soft delete - mark as inactive
    const [result] = await db
      .update(productTypes)
      .set({
        isActive: false,
        updatedAt: new Date()
      })
      .where(and(eq(productTypes.id, id), eq(productTypes.isActive, true)))
      .returning();
    
    return !!result;
  }

  async getProductTypeStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const totalQuery = db.select().from(productTypes);
    const activeQuery = db.select().from(productTypes).where(eq(productTypes.isActive, true));
    const inactiveQuery = db.select().from(productTypes).where(eq(productTypes.isActive, false));

    const [totalResults, activeResults, inactiveResults] = await Promise.all([
      totalQuery,
      activeQuery, 
      inactiveQuery
    ]);

    return {
      total: totalResults.length,
      active: activeResults.length,
      inactive: inactiveResults.length
    };
  }
}