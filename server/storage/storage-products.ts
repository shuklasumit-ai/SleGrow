import { eq, desc, ilike, and, or, count, gte, lte, sql } from 'drizzle-orm';
import { db } from '../db';
import { products, productTypes, productPrices, currencies, type Product, type InsertProduct, type UpdateProduct } from '../../shared/schema.js';
import { BaseStorage } from './base';

export class ProductStorage extends BaseStorage {
  
  // Generate unique SKU for product
  private generateProductSKU(name: string, productTypeCode?: string): string {
    // Create SKU from product type code + name + timestamp
    const nameCode = name
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .substring(0, 6);
    
    const typePrefix = productTypeCode ? productTypeCode.substring(0, 3) : 'PRD';
    const timestamp = Date.now().toString().slice(-4);
    
    return `${typePrefix}-${nameCode}-${timestamp}`;
  }

  async getProducts(filters?: {
    search?: string;
    status?: string;
    productTypeId?: number;
    priceRange?: { min?: number; max?: number };
    dateRange?: { start?: Date; end?: Date };
    isPhysical?: boolean;
  }): Promise<Product[]> {
    let query = db
      .select({
        ...products,
        productTypeName: productTypes.name,
        productTypeCode: productTypes.code,
      })
      .from(products)
      .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
      .where(eq(products.isActive, true));

    // Apply filters
    const conditions = [eq(products.isActive, true)];

    if (filters?.search) {
      conditions.push(
        or(
          ilike(products.name, `%${filters.search}%`),
          ilike(products.sku, `%${filters.search}%`),
          ilike(products.description, `%${filters.search}%`)
        )
      );
    }

    if (filters?.status) {
      conditions.push(eq(products.status, filters.status));
    }

    if (filters?.productTypeId) {
      conditions.push(eq(products.productTypeId, filters.productTypeId));
    }

    if (filters?.priceRange?.min) {
      conditions.push(gte(products.sellingPrice, filters.priceRange.min)); // Whole amounts
    }

    if (filters?.priceRange?.max) {
      conditions.push(lte(products.sellingPrice, filters.priceRange.max)); // Whole amounts
    }

    if (filters?.dateRange?.start) {
      conditions.push(gte(products.createdAt, filters.dateRange.start));
    }

    if (filters?.dateRange?.end) {
      conditions.push(lte(products.createdAt, filters.dateRange.end));
    }

    if (filters?.isPhysical !== undefined) {
      conditions.push(eq(products.isPhysical, filters.isPhysical));
    }

    return db
      .select({
        ...products,
        productTypeName: productTypes.name,
        productTypeCode: productTypes.code,
      })
      .from(products)
      .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
      .where(and(...conditions))
      .orderBy(desc(products.createdAt));
  }

  async getProductsWithAllPrices(filters?: {
    search?: string;
    status?: string;
    productTypeId?: number;
    isPhysical?: boolean;
  }): Promise<any[]> {
    // First get all active products
    const conditions = [eq(products.isActive, true)];

    if (filters?.search) {
      conditions.push(
        or(
          ilike(products.name, `%${filters.search}%`),
          ilike(products.sku, `%${filters.search}%`),
          ilike(products.description, `%${filters.search}%`)
        )
      );
    }

    if (filters?.status) {
      conditions.push(eq(products.status, filters.status));
    }

    if (filters?.productTypeId) {
      conditions.push(eq(products.productTypeId, filters.productTypeId));
    }

    if (filters?.isPhysical !== undefined) {
      conditions.push(eq(products.isPhysical, filters.isPhysical));
    }

    const allProducts = await db
      .select({
        ...products,
        productTypeName: productTypes.name,
        productTypeCode: productTypes.code,
      })
      .from(products)
      .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
      .where(and(...conditions))
      .orderBy(desc(products.createdAt));

    // Get all pricing information for all products
    const allPrices = await db
      .select({
        productId: productPrices.productId,
        currencyId: productPrices.currencyId,
        currencyCode: currencies.code,
        sellingPrice: productPrices.sellingPrice,
        purchasePrice: productPrices.purchasePrice,
        minSellingPrice: productPrices.minSellingPrice,
      })
      .from(productPrices)
      .leftJoin(currencies, eq(productPrices.currencyId, currencies.id))
      .where(eq(productPrices.isActive, true));

    // Group prices by product ID and currency code
    const pricesByProduct = new Map();
    allPrices.forEach(price => {
      if (!pricesByProduct.has(price.productId)) {
        pricesByProduct.set(price.productId, {});
      }
      pricesByProduct.get(price.productId)[price.currencyCode] = {
        currencyId: price.currencyId,
        sellingPrice: price.sellingPrice,
        purchasePrice: price.purchasePrice,
        minSellingPrice: price.minSellingPrice,
      };
    });

    // Combine products with their pricing information
    return allProducts.map(product => ({
      ...product,
      prices: pricesByProduct.get(product.id) || {}
    }));
  }

  async getProduct(id: number): Promise<Product | null> {
    const [result] = await db
      .select({
        ...products,
        productTypeName: productTypes.name,
        productTypeCode: productTypes.code,
      })
      .from(products)
      .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
      .where(and(eq(products.id, id), eq(products.isActive, true)));
    
    return result || null;
  }

  async getProductBySKU(sku: string): Promise<Product | null> {
    const [result] = await db
      .select()
      .from(products)
      .where(and(eq(products.sku, sku), eq(products.isActive, true)));
    
    return result || null;
  }

  async getProductsWithPricing(currencyId: number): Promise<Array<{
    id: number;
    name: string;
    sku: string;
    category?: string;
    description?: string;
    hasPricingInCurrency: boolean;
    price?: number;
    currencySymbol?: string;
  }>> {
    // Get all active products with their product type names
    const allProducts = await db
      .select({
        id: products.id,
        name: products.name,
        sku: products.sku,
        description: products.description,
        productTypeName: productTypes.name,
      })
      .from(products)
      .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
      .where(eq(products.isActive, true))
      .orderBy(products.name);

    // Get pricing information for the specific currency
    const productPricingData = await db
      .select({
        productId: productPrices.productId,
        sellingPrice: productPrices.sellingPrice,
        currencySymbol: currencies.symbol,
      })
      .from(productPrices)
      .leftJoin(currencies, eq(productPrices.currencyId, currencies.id))
      .where(and(
        eq(productPrices.currencyId, currencyId),
        eq(productPrices.isActive, true)
      ));

    // Create a map for quick price lookup
    const pricingMap = new Map();
    productPricingData.forEach(item => {
      pricingMap.set(item.productId, {
        price: item.sellingPrice,
        currencySymbol: item.currencySymbol
      });
    });

    // Combine products with pricing information
    return allProducts.map(product => {
      const pricingInfo = pricingMap.get(product.id);
      return {
        id: product.id,
        name: product.name,
        sku: product.sku,
        category: product.productTypeName || undefined,
        description: product.description || undefined,
        hasPricingInCurrency: !!pricingInfo,
        price: pricingInfo?.price || undefined,
        currencySymbol: pricingInfo?.currencySymbol || undefined,
      };
    });
  }

  async createProduct(data: InsertProduct): Promise<Product> {
    // Generate SKU if not provided
    let sku = data.sku;
    if (!sku) {
      // Get product type code for SKU generation
      let productTypeCode;
      if (data.productTypeId) {
        const [productType] = await db
          .select({ code: productTypes.code })
          .from(productTypes)
          .where(eq(productTypes.id, data.productTypeId));
        productTypeCode = productType?.code;
      }
      sku = this.generateProductSKU(data.name, productTypeCode);
    }

    // Store prices as whole amounts (no cent conversion)
    const productData = {
      ...data,
      sku,
      purchasePrice: data.purchasePrice || null,
      sellingPrice: data.sellingPrice,
      minSellingPrice: data.minSellingPrice || null,
      weight: data.weight || null,
      updatedAt: new Date(),
    };

    const [result] = await db.insert(products).values(productData).returning();
    return result;
  }

  async updateProduct(id: number, data: UpdateProduct): Promise<Product | null> {
    // Store prices as whole amounts (no cent conversion)
    const updateData = {
      ...data,
      purchasePrice: data.purchasePrice !== undefined ? data.purchasePrice : undefined,
      sellingPrice: data.sellingPrice !== undefined ? data.sellingPrice : undefined,
      minSellingPrice: data.minSellingPrice !== undefined ? data.minSellingPrice : undefined,
      updatedAt: new Date(),
    };

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    const [result] = await db
      .update(products)
      .set(updateData)
      .where(and(eq(products.id, id), eq(products.isActive, true)))
      .returning();
    
    return result || null;
  }

  async deleteProduct(id: number): Promise<boolean> {
    // Soft delete - mark as inactive
    const [result] = await db
      .update(products)
      .set({
        isActive: false,
        status: 'discontinued',
        discontinuedDate: new Date(),
        updatedAt: new Date()
      })
      .where(and(eq(products.id, id), eq(products.isActive, true)))
      .returning();
    
    return !!result;
  }

  async updateInventory(id: number, quantity: number, operation: 'add' | 'subtract' | 'set' = 'set'): Promise<Product | null> {
    if (operation === 'set') {
      return this.updateProduct(id, { 
        inventory: quantity, 
        lastStockUpdate: new Date() 
      });
    }

    // For add/subtract operations, we need to get current inventory first
    const currentProduct = await this.getProduct(id);
    if (!currentProduct) return null;

    const currentInventory = currentProduct.inventory || 0;
    let newInventory: number;

    if (operation === 'add') {
      newInventory = currentInventory + quantity;
    } else {
      newInventory = Math.max(0, currentInventory - quantity); // Don't go negative
    }

    return this.updateProduct(id, { 
      inventory: newInventory, 
      lastStockUpdate: new Date() 
    });
  }

  async getProductStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    lowStock: number;
    outOfStock: number;
    byStatus: Record<string, number>;
  }> {
    const [totalResult] = await db
      .select({ count: count() })
      .from(products);

    const [activeResult] = await db
      .select({ count: count() })
      .from(products)
      .where(and(eq(products.isActive, true), eq(products.status, 'active')));

    const [inactiveResult] = await db
      .select({ count: count() })
      .from(products)
      .where(or(eq(products.isActive, false), eq(products.status, 'inactive')));

    const [lowStockResult] = await db
      .select({ count: count() })
      .from(products)
      .where(and(
        eq(products.isActive, true),
        eq(products.isPhysical, true),
        lte(products.inventory, 10),
        gte(products.inventory, 1)
      ));

    const [outOfStockResult] = await db
      .select({ count: count() })
      .from(products)
      .where(and(
        eq(products.isActive, true),
        eq(products.isPhysical, true),
        eq(products.inventory, 0)
      ));

    // Get status breakdown
    const statusResults = await db
      .select({
        status: products.status,
        count: count()
      })
      .from(products)
      .where(eq(products.isActive, true))
      .groupBy(products.status);

    const byStatus = statusResults.reduce((acc, item) => {
      acc[item.status || 'unknown'] = item.count;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: totalResult.count,
      active: activeResult.count,
      inactive: inactiveResult.count,
      lowStock: lowStockResult.count,
      outOfStock: outOfStockResult.count,
      byStatus,
    };
  }

  async searchProducts(searchTerm: string): Promise<Product[]> {
    return this.getProducts({ search: searchTerm });
  }
}