import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { productPrices, currencies, products, productTypes, type InsertProductPrice, type UpdateProductPrice, type ProductPrice } from "../../shared/schema.js";

export interface IProductPriceStorage {
  // Get all prices for a product
  getProductPrices(productId: number): Promise<ProductPrice[]>;
  
  // Get price for a specific product and currency
  getProductPrice(productId: number, currencyId: number): Promise<ProductPrice | undefined>;
  
  // Create a new product price
  createProductPrice(data: InsertProductPrice): Promise<ProductPrice>;
  
  // Update an existing product price
  updateProductPrice(id: number, data: UpdateProductPrice): Promise<ProductPrice>;
  
  // Delete a product price
  deleteProductPrice(id: number): Promise<boolean>;
  
  // Bulk create/update prices for a product
  upsertProductPrices(productId: number, prices: Omit<InsertProductPrice, 'productId'>[]): Promise<ProductPrice[]>;
  
  // Get prices with currency information
  getProductPricesWithCurrency(productId: number): Promise<(ProductPrice & { currencyCode: string; currencySymbol: string })[]>;

  // Get comprehensive price list with product details
  getPriceList(): Promise<(ProductPrice & { 
    productName: string; 
    productSku: string; 
    categoryName?: string; 
    currencyCode: string; 
    currencySymbol: string;
  })[]>;
}

export class ProductPriceStorage implements IProductPriceStorage {
  async getProductPrices(productId: number): Promise<ProductPrice[]> {
    return await db
      .select()
      .from(productPrices)
      .where(eq(productPrices.productId, productId));
  }

  async getProductPrice(productId: number, currencyId: number): Promise<ProductPrice | undefined> {
    const [result] = await db
      .select()
      .from(productPrices)
      .where(
        and(
          eq(productPrices.productId, productId),
          eq(productPrices.currencyId, currencyId)
        )
      );
    
    return result || undefined;
  }

  async createProductPrice(data: InsertProductPrice): Promise<ProductPrice> {
    const [result] = await db
      .insert(productPrices)
      .values(data)
      .returning();
    
    return result;
  }

  async updateProductPrice(id: number, data: UpdateProductPrice): Promise<ProductPrice> {
    const [result] = await db
      .update(productPrices)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(productPrices.id, id))
      .returning();
    
    return result;
  }

  async deleteProductPrice(id: number): Promise<boolean> {
    const result = await db
      .delete(productPrices)
      .where(eq(productPrices.id, id));
    
    return result.rowCount > 0;
  }

  async upsertProductPrices(
    productId: number, 
    prices: Omit<InsertProductPrice, 'productId'>[]
  ): Promise<ProductPrice[]> {
    const results: ProductPrice[] = [];
    
    for (const priceData of prices) {
      const existingPrice = await this.getProductPrice(productId, priceData.currencyId);
      
      if (existingPrice) {
        // Update existing price
        const updated = await this.updateProductPrice(existingPrice.id, {
          purchasePrice: priceData.purchasePrice,
          sellingPrice: priceData.sellingPrice,
          minSellingPrice: priceData.minSellingPrice,
          priceValidFrom: priceData.priceValidFrom,
          priceValidTo: priceData.priceValidTo,
          isActive: priceData.isActive,
          updatedBy: priceData.updatedBy || priceData.createdBy,
        });
        results.push(updated);
      } else {
        // Create new price
        const created = await this.createProductPrice({
          productId,
          ...priceData,
        });
        results.push(created);
      }
    }
    
    return results;
  }

  async getProductPricesWithCurrency(
    productId: number
  ): Promise<(ProductPrice & { currencyCode: string; currencySymbol: string })[]> {
    const result = await db
      .select({
        id: productPrices.id,
        productId: productPrices.productId,
        currencyId: productPrices.currencyId,
        purchasePrice: productPrices.purchasePrice,
        sellingPrice: productPrices.sellingPrice,
        minSellingPrice: productPrices.minSellingPrice,
        priceValidFrom: productPrices.priceValidFrom,
        priceValidTo: productPrices.priceValidTo,
        isActive: productPrices.isActive,
        createdBy: productPrices.createdBy,
        updatedBy: productPrices.updatedBy,
        createdAt: productPrices.createdAt,
        updatedAt: productPrices.updatedAt,
        currencyCode: currencies.code,
        currencySymbol: currencies.symbol,
      })
      .from(productPrices)
      .leftJoin(currencies, eq(productPrices.currencyId, currencies.id))
      .where(eq(productPrices.productId, productId))
      .orderBy(currencies.isDefault, currencies.code);
      
    return result as (ProductPrice & { currencyCode: string; currencySymbol: string })[];
  }

  async getPriceList(): Promise<(ProductPrice & { 
    productName: string; 
    productSku: string; 
    categoryName?: string; 
    currencyCode: string; 
    currencySymbol: string;
  })[]> {
    const result = await db
      .select({
        id: productPrices.id,
        productId: productPrices.productId,
        currencyId: productPrices.currencyId,
        purchasePrice: productPrices.purchasePrice,
        sellingPrice: productPrices.sellingPrice,
        minSellingPrice: productPrices.minSellingPrice,
        priceValidFrom: productPrices.priceValidFrom,
        priceValidTo: productPrices.priceValidTo,
        isActive: productPrices.isActive,
        createdBy: productPrices.createdBy,
        updatedBy: productPrices.updatedBy,
        createdAt: productPrices.createdAt,
        updatedAt: productPrices.updatedAt,
        productName: products.name,
        productSku: products.sku,
        categoryName: productTypes.name,
        currencyCode: currencies.code,
        currencySymbol: currencies.symbol,
      })
      .from(productPrices)
      .leftJoin(products, eq(productPrices.productId, products.id))
      .leftJoin(currencies, eq(productPrices.currencyId, currencies.id))
      .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
      .orderBy(products.name, currencies.isDefault, currencies.code);
      
    return result as (ProductPrice & { 
      productName: string; 
      productSku: string; 
      categoryName?: string; 
      currencyCode: string; 
      currencySymbol: string;
    })[];
  }
}

export const productPriceStorage = new ProductPriceStorage();