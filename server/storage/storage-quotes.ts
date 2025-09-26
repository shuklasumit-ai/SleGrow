import { db } from "../db";
import { 
  quotes, 
  quoteLineItems, 
  quoteLineItemPricingTiers,
  quoteDiscounts, 
  quoteTaxes, 
  quoteFees, 
  quoteActivityLog,
  quoteTemplates,
  products,
  currencies,
  leads,
  accounts,
  contacts,
  users
} from "@shared/schema";
import { eq, desc, and, or, isNull, sql, inArray } from "drizzle-orm";
import type { 
  InsertQuote, 
  UpdateQuote, 
  Quote,
  InsertQuoteLineItem,
  UpdateQuoteLineItem,
  QuoteLineItem,
  InsertQuoteDiscount,
  UpdateQuoteDiscount,
  InsertQuoteTax,
  UpdateQuoteTax,
  InsertQuoteFee,
  UpdateQuoteFee,
  InsertQuoteActivityLog,
  QuoteTemplate
} from "@shared/schema";

export class QuoteStorage {
  
  // =================================
  // QUOTE MANAGEMENT
  // =================================
  
  async getQuotes() {
    try {
      const result = await db
        .select()
        .from(quotes)
        .orderBy(desc(quotes.createdAt));
      
      return result;
    } catch (error) {
      console.error('Error fetching quotes:', error);
      return [];
    }
  }

  async getQuote(id: number) {
    try {
      const [result] = await db
        .select()
        .from(quotes)
        .where(eq(quotes.id, id));
      
      return result || null;
    } catch (error) {
      console.error('Error fetching quote:', error);
      return null;
    }
  }

  async getQuotesByLead(leadId: number) {
    const result = await db
      .select({
        id: quotes.id,
        quoteNumber: quotes.quoteNumber,
        title: quotes.title,
        status: quotes.status,
        grandTotal: quotes.grandTotal,
        validUntil: quotes.validUntil,
        createdAt: quotes.createdAt,
        currencySymbol: currencies.symbol,
      })
      .from(quotes)
      .leftJoin(currencies, eq(quotes.currencyId, currencies.id))
      .where(eq(quotes.leadId, leadId))
      .orderBy(desc(quotes.createdAt));
    
    return result;
  }

  async createQuote(data: InsertQuote): Promise<Quote> {
    // Generate quote number
    const quoteNumber = await this.generateQuoteNumber();
    
    const [result] = await db
      .insert(quotes)
      .values({
        ...data,
        quoteNumber,
      })
      .returning();
    
    // Log the creation activity
    await this.logQuoteActivity({
      quoteId: result.id,
      activityType: "created",
      activityDescription: `Quote ${quoteNumber} created`,
      userId: data.createdBy,
    });
    
    return result;
  }

  async createQuoteWithComponents(data: InsertQuote, components: {
    lineItems: any[];
    taxes: any[];
    fees: any[];
    totals: any;
  }): Promise<Quote> {
    // Generate quote number
    const quoteNumber = await this.generateQuoteNumber();
    
    // Create basic quote with totals
    const [quote] = await db
      .insert(quotes)
      .values({
        ...data,
        quoteNumber,
        subtotal: Math.round((components.totals.subtotal || 0) * 100), // Convert to cents
        totalDiscount: Math.round((components.totals.totalDiscount || 0) * 100),
        totalTax: Math.round((components.totals.totalTax || 0) * 100),
        totalFees: Math.round((components.totals.totalFees || 0) * 100),
        grandTotal: Math.round((components.totals.grandTotal || 0) * 100),
      })
      .returning();

    // Add line items if provided
    if (components.lineItems && components.lineItems.length > 0) {
      const lineItemsData = components.lineItems.map((item, index) => ({
        quoteId: quote.id,
        productId: item.productId,
        productName: item.productName,
        productSku: item.productSku,
        description: item.description || '',
        quantity: item.quantity.toString(),
        unitPrice: Math.round(item.unitPrice * 100), // Convert to cents
        discountType: 'percentage',
        discountValue: item.discount.toString(),
        lineTotal: Math.round(item.lineTotal * 100), // Convert to cents
        sortOrder: index + 1,
        isActive: true,
      }));

      await db.insert(quoteLineItems).values(lineItemsData);
    }

    // Add taxes if provided
    if (components.taxes && components.taxes.length > 0) {
      const taxesData = components.taxes.map((tax, index) => ({
        quoteId: quote.id,
        taxName: tax.taxName,
        taxType: tax.taxType,
        taxRate: tax.taxRate.toString(),
        appliesTo: tax.appliesTo,
        taxableAmount: 0, // Will be calculated
        taxAmount: 0, // Will be calculated
        sortOrder: index + 1,
        isActive: true,
      }));

      await db.insert(quoteTaxes).values(taxesData);
    }

    // Add fees if provided
    if (components.fees && components.fees.length > 0) {
      const feesData = components.fees.map((fee, index) => ({
        quoteId: quote.id,
        feeName: fee.feeName,
        feeType: fee.feeType,
        description: fee.description || '',
        feeValue: fee.feeValue.toString(),
        calculationBase: 'subtotal',
        feeAmount: Math.round((fee.feeAmount || 0) * 100), // Convert to cents
        sortOrder: index + 1,
        isActive: true,
      }));

      await db.insert(quoteFees).values(feesData);
    }
    
    // Log the creation activity
    await this.logQuoteActivity({
      quoteId: quote.id,
      activityType: "created",
      activityDescription: `Quote ${quoteNumber} created with ${components.lineItems.length} line items`,
      userId: data.createdBy,
    });
    
    return quote;
  }

  async updateQuote(id: number, data: UpdateQuote): Promise<Quote> {
    const [result] = await db
      .update(quotes)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(eq(quotes.id, id))
      .returning();
    
    return result;
  }

  async deleteQuote(id: number): Promise<boolean> {
    const result = await db
      .delete(quotes)
      .where(eq(quotes.id, id));
    
    return result.rowCount > 0;
  }

  async duplicateQuote(id: number, createdBy: number): Promise<Quote> {
    // Get original quote with all line items
    const originalQuote = await this.getQuote(id);
    if (!originalQuote) {
      throw new Error("Quote not found");
    }

    const lineItems = await this.getQuoteLineItems(id);
    const discounts = await this.getQuoteDiscounts(id);
    const taxes = await this.getQuoteTaxes(id);
    const fees = await this.getQuoteFees(id);

    // Create new quote
    const newQuote = await this.createQuote({
      leadId: originalQuote.leadId,
      accountId: originalQuote.accountId,
      contactId: originalQuote.contactId,
      title: `${originalQuote.title} (Copy)`,
      description: originalQuote.description,
      notes: originalQuote.notes,
      status: "draft",
      parentQuoteId: id,
      currencyId: originalQuote.currencyId,
      validUntil: originalQuote.validUntil,
      paymentTerms: originalQuote.paymentTerms,
      deliveryTerms: originalQuote.deliveryTerms,
      customerDetails: originalQuote.customerDetails,
      showPricing: originalQuote.showPricing,
      allowOnlineAcceptance: originalQuote.allowOnlineAcceptance,
      requireSignature: originalQuote.requireSignature,
      templateId: originalQuote.templateId,
      customStyling: originalQuote.customStyling,
      createdBy,
    });

    // Copy line items
    for (const item of lineItems) {
      await this.addQuoteLineItem({
        quoteId: newQuote.id,
        productId: item.productId,
        itemType: item.itemType,
        name: item.name,
        description: item.description,
        sku: item.sku,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        originalUnitPrice: item.originalUnitPrice,
        lineSubtotal: item.lineSubtotal,
        lineDiscountAmount: item.lineDiscountAmount,
        lineTaxAmount: item.lineTaxAmount,
        lineTotal: item.lineTotal,
        discountType: item.discountType,
        discountValue: item.discountValue,
        isOptional: item.isOptional,
        isRecurring: item.isRecurring,
        recurringPeriod: item.recurringPeriod,
        recurringDuration: item.recurringDuration,
        sortOrder: item.sortOrder,
        groupName: item.groupName,
      });
    }

    // Copy discounts, taxes, and fees
    for (const discount of discounts) {
      await this.addQuoteDiscount({
        quoteId: newQuote.id,
        name: discount.name,
        description: discount.description,
        discountType: discount.discountType,
        discountValue: discount.discountValue,
        appliesTo: discount.appliesTo,
        minimumAmount: discount.minimumAmount,
        maximumDiscount: discount.maximumDiscount,
        lineItemIds: discount.lineItemIds,
        sortOrder: discount.sortOrder,
      });
    }

    for (const tax of taxes) {
      await this.addQuoteTax({
        quoteId: newQuote.id,
        taxName: tax.taxName,
        taxType: tax.taxType,
        taxRate: tax.taxRate,
        appliesTo: tax.appliesTo,
        lineItemIds: tax.lineItemIds,
        taxJurisdiction: tax.taxJurisdiction,
        taxCode: tax.taxCode,
        sortOrder: tax.sortOrder,
      });
    }

    for (const fee of fees) {
      await this.addQuoteFee({
        quoteId: newQuote.id,
        feeName: fee.feeName,
        feeType: fee.feeType,
        description: fee.description,
        feeValue: fee.feeValue,
        calculationBase: fee.calculationBase,
        minimumFee: fee.minimumFee,
        maximumFee: fee.maximumFee,
        conditionalRules: fee.conditionalRules,
        sortOrder: fee.sortOrder,
      });
    }

    // Recalculate totals
    await this.recalculateQuoteTotals(newQuote.id);

    return newQuote;
  }

  // =================================
  // QUOTE LINE ITEMS
  // =================================

  async getQuoteLineItems(quoteId: number) {
    const result = await db
      .select({
        ...quoteLineItems,
        productName: products.name,
        productSKU: products.sku,
      })
      .from(quoteLineItems)
      .leftJoin(products, eq(quoteLineItems.productId, products.id))
      .where(eq(quoteLineItems.quoteId, quoteId))
      .orderBy(quoteLineItems.sortOrder, quoteLineItems.id);
    
    return result;
  }

  async addQuoteLineItem(data: InsertQuoteLineItem): Promise<QuoteLineItem> {
    const [result] = await db
      .insert(quoteLineItems)
      .values(data)
      .returning();
    
    // Recalculate quote totals
    await this.recalculateQuoteTotals(data.quoteId);
    
    return result;
  }

  async updateQuoteLineItem(id: number, data: UpdateQuoteLineItem): Promise<QuoteLineItem> {
    const [result] = await db
      .update(quoteLineItems)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(eq(quoteLineItems.id, id))
      .returning();
    
    // Recalculate quote totals
    await this.recalculateQuoteTotals(result.quoteId);
    
    return result;
  }

  async deleteQuoteLineItem(id: number): Promise<boolean> {
    const [lineItem] = await db
      .select({ quoteId: quoteLineItems.quoteId })
      .from(quoteLineItems)
      .where(eq(quoteLineItems.id, id));
    
    if (!lineItem) return false;
    
    const result = await db
      .delete(quoteLineItems)
      .where(eq(quoteLineItems.id, id));
    
    if (result.rowCount > 0) {
      await this.recalculateQuoteTotals(lineItem.quoteId);
      return true;
    }
    
    return false;
  }

  // =================================
  // QUOTE DISCOUNTS
  // =================================

  async getQuoteDiscounts(quoteId: number) {
    return await db
      .select()
      .from(quoteDiscounts)
      .where(and(eq(quoteDiscounts.quoteId, quoteId), eq(quoteDiscounts.isActive, true)))
      .orderBy(quoteDiscounts.sortOrder);
  }

  async addQuoteDiscount(data: InsertQuoteDiscount) {
    const [result] = await db
      .insert(quoteDiscounts)
      .values(data)
      .returning();
    
    await this.recalculateQuoteTotals(data.quoteId);
    return result;
  }

  async updateQuoteDiscount(id: number, data: UpdateQuoteDiscount) {
    const [result] = await db
      .update(quoteDiscounts)
      .set(data)
      .where(eq(quoteDiscounts.id, id))
      .returning();
    
    await this.recalculateQuoteTotals(result.quoteId);
    return result;
  }

  async deleteQuoteDiscount(id: number): Promise<boolean> {
    const [discount] = await db
      .select({ quoteId: quoteDiscounts.quoteId })
      .from(quoteDiscounts)
      .where(eq(quoteDiscounts.id, id));
    
    if (!discount) return false;
    
    const result = await db
      .delete(quoteDiscounts)
      .where(eq(quoteDiscounts.id, id));
    
    if (result.rowCount > 0) {
      await this.recalculateQuoteTotals(discount.quoteId);
      return true;
    }
    
    return false;
  }

  // =================================
  // QUOTE TAXES
  // =================================

  async getQuoteTaxes(quoteId: number) {
    return await db
      .select()
      .from(quoteTaxes)
      .where(and(eq(quoteTaxes.quoteId, quoteId), eq(quoteTaxes.isActive, true)))
      .orderBy(quoteTaxes.sortOrder);
  }

  async addQuoteTax(data: InsertQuoteTax) {
    const [result] = await db
      .insert(quoteTaxes)
      .values(data)
      .returning();
    
    await this.recalculateQuoteTotals(data.quoteId);
    return result;
  }

  async updateQuoteTax(id: number, data: UpdateQuoteTax) {
    const [result] = await db
      .update(quoteTaxes)
      .set(data)
      .where(eq(quoteTaxes.id, id))
      .returning();
    
    await this.recalculateQuoteTotals(result.quoteId);
    return result;
  }

  async deleteQuoteTax(id: number): Promise<boolean> {
    const [tax] = await db
      .select({ quoteId: quoteTaxes.quoteId })
      .from(quoteTaxes)
      .where(eq(quoteTaxes.id, id));
    
    if (!tax) return false;
    
    const result = await db
      .delete(quoteTaxes)
      .where(eq(quoteTaxes.id, id));
    
    if (result.rowCount > 0) {
      await this.recalculateQuoteTotals(tax.quoteId);
      return true;
    }
    
    return false;
  }

  // =================================
  // QUOTE FEES
  // =================================

  async getQuoteFees(quoteId: number) {
    return await db
      .select()
      .from(quoteFees)
      .where(and(eq(quoteFees.quoteId, quoteId), eq(quoteFees.isActive, true)))
      .orderBy(quoteFees.sortOrder);
  }

  async addQuoteFee(data: InsertQuoteFee) {
    const [result] = await db
      .insert(quoteFees)
      .values(data)
      .returning();
    
    await this.recalculateQuoteTotals(data.quoteId);
    return result;
  }

  async updateQuoteFee(id: number, data: UpdateQuoteFee) {
    const [result] = await db
      .update(quoteFees)
      .set(data)
      .where(eq(quoteFees.id, id))
      .returning();
    
    await this.recalculateQuoteTotals(result.quoteId);
    return result;
  }

  async deleteQuoteFee(id: number): Promise<boolean> {
    const [fee] = await db
      .select({ quoteId: quoteFees.quoteId })
      .from(quoteFees)
      .where(eq(quoteFees.id, id));
    
    if (!fee) return false;
    
    const result = await db
      .delete(quoteFees)
      .where(eq(quoteFees.id, id));
    
    if (result.rowCount > 0) {
      await this.recalculateQuoteTotals(fee.quoteId);
      return true;
    }
    
    return false;
  }

  // =================================
  // QUOTE CALCULATION ENGINE
  // =================================

  async recalculateQuoteTotals(quoteId: number): Promise<void> {
    // Get all line items
    const lineItems = await this.getQuoteLineItems(quoteId);
    const discounts = await this.getQuoteDiscounts(quoteId);
    const taxes = await this.getQuoteTaxes(quoteId);
    const fees = await this.getQuoteFees(quoteId);

    // Calculate subtotal from line items
    let subtotal = 0;
    for (const item of lineItems) {
      const lineSubtotal = Math.round(parseFloat(item.quantity) * item.unitPrice);
      subtotal += lineSubtotal;
      
      // Update line item subtotal if different
      if (item.lineSubtotal !== lineSubtotal) {
        await db
          .update(quoteLineItems)
          .set({ 
            lineSubtotal,
            lineTotal: lineSubtotal - item.lineDiscountAmount + item.lineTaxAmount,
            updatedAt: sql`now()`,
          })
          .where(eq(quoteLineItems.id, item.id));
      }
    }

    // Calculate total discounts
    let totalDiscount = 0;
    for (const discount of discounts) {
      let discountAmount = 0;
      
      if (discount.discountType === "percentage") {
        discountAmount = Math.round(subtotal * parseFloat(discount.discountValue) / 100);
      } else if (discount.discountType === "fixed_amount") {
        discountAmount = Math.round(parseFloat(discount.discountValue) * 100); // Convert to cents
      }

      // Apply minimum order amount check
      if (discount.minimumAmount && subtotal < discount.minimumAmount) {
        discountAmount = 0;
      }

      // Apply maximum discount limit
      if (discount.maximumDiscount && discountAmount > discount.maximumDiscount) {
        discountAmount = discount.maximumDiscount;
      }

      totalDiscount += discountAmount;

      // Update discount amount
      await db
        .update(quoteDiscounts)
        .set({ discountAmount })
        .where(eq(quoteDiscounts.id, discount.id));
    }

    // Calculate taxable amount (subtotal - discounts)
    const taxableAmount = subtotal - totalDiscount;

    // Calculate total taxes
    let totalTax = 0;
    for (const tax of taxes) {
      let taxAmount = 0;
      
      if (tax.taxType === "percentage") {
        taxAmount = Math.round(taxableAmount * parseFloat(tax.taxRate) / 100);
      } else if (tax.taxType === "fixed_amount") {
        taxAmount = Math.round(parseFloat(tax.taxRate) * 100); // Convert to cents
      }

      totalTax += taxAmount;

      // Update tax amount
      await db
        .update(quoteTaxes)
        .set({ 
          taxableAmount: taxableAmount,
          taxAmount 
        })
        .where(eq(quoteTaxes.id, tax.id));
    }

    // Calculate total fees
    let totalFees = 0;
    for (const fee of fees) {
      let feeAmount = 0;
      
      if (fee.feeType === "fixed_amount") {
        feeAmount = Math.round(parseFloat(fee.feeValue) * 100); // Convert to cents
      } else if (fee.feeType === "percentage") {
        if (fee.calculationBase === "subtotal") {
          feeAmount = Math.round(subtotal * parseFloat(fee.feeValue) / 100);
        } else if (fee.calculationBase === "total") {
          feeAmount = Math.round((subtotal - totalDiscount + totalTax) * parseFloat(fee.feeValue) / 100);
        }
      } else if (fee.feeType === "per_item") {
        const totalQuantity = lineItems.reduce((sum, item) => sum + parseFloat(item.quantity), 0);
        feeAmount = Math.round(totalQuantity * parseFloat(fee.feeValue) * 100);
      }

      // Apply minimum and maximum fee limits
      if (fee.minimumFee && feeAmount < fee.minimumFee) {
        feeAmount = fee.minimumFee;
      }
      if (fee.maximumFee && feeAmount > fee.maximumFee) {
        feeAmount = fee.maximumFee;
      }

      totalFees += feeAmount;

      // Update fee amount
      await db
        .update(quoteFees)
        .set({ feeAmount })
        .where(eq(quoteFees.id, fee.id));
    }

    // Calculate grand total
    const grandTotal = subtotal - totalDiscount + totalTax + totalFees;

    // Update quote totals
    await db
      .update(quotes)
      .set({
        subtotal,
        totalDiscount,
        totalTax,
        totalFees,
        grandTotal,
        updatedAt: sql`now()`,
      })
      .where(eq(quotes.id, quoteId));
  }

  // =================================
  // QUOTE ACTIVITY LOGGING
  // =================================

  async logQuoteActivity(data: InsertQuoteActivityLog) {
    return await db
      .insert(quoteActivityLog)
      .values(data)
      .returning();
  }

  async getQuoteActivityLog(quoteId: number) {
    return await db
      .select({
        ...quoteActivityLog,
        userName: users.username,
      })
      .from(quoteActivityLog)
      .leftJoin(users, eq(quoteActivityLog.userId, users.id))
      .where(eq(quoteActivityLog.quoteId, quoteId))
      .orderBy(desc(quoteActivityLog.createdAt));
  }

  // =================================
  // QUOTE STATUS MANAGEMENT
  // =================================

  async sendQuote(quoteId: number, sentBy: number): Promise<void> {
    await db
      .update(quotes)
      .set({
        status: "sent",
        sentAt: sql`now()`,
        updatedBy: sentBy,
        updatedAt: sql`now()`,
      })
      .where(eq(quotes.id, quoteId));

    await this.logQuoteActivity({
      quoteId,
      activityType: "sent",
      activityDescription: "Quote sent to customer",
      userId: sentBy,
    });
  }

  async markQuoteViewed(quoteId: number, viewerEmail?: string, viewerIP?: string): Promise<void> {
    // Increment view count and update last viewed time
    await db
      .update(quotes)
      .set({
        status: "viewed",
        viewCount: sql`${quotes.viewCount} + 1`,
        lastViewedAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(eq(quotes.id, quoteId));

    await this.logQuoteActivity({
      quoteId,
      activityType: "viewed",
      activityDescription: "Quote viewed by customer",
      userEmail: viewerEmail,
      userIP: viewerIP,
    });
  }

  async acceptQuote(quoteId: number, acceptedBy?: number, customerEmail?: string): Promise<void> {
    await db
      .update(quotes)
      .set({
        status: "accepted",
        acceptedAt: sql`now()`,
        updatedBy: acceptedBy,
        updatedAt: sql`now()`,
      })
      .where(eq(quotes.id, quoteId));

    await this.logQuoteActivity({
      quoteId,
      activityType: "accepted",
      activityDescription: "Quote accepted by customer",
      userId: acceptedBy,
      userEmail: customerEmail,
    });
  }

  async rejectQuote(quoteId: number, rejectedBy?: number, customerEmail?: string, reason?: string): Promise<void> {
    await db
      .update(quotes)
      .set({
        status: "rejected",
        rejectedAt: sql`now()`,
        updatedBy: rejectedBy,
        updatedAt: sql`now()`,
      })
      .where(eq(quotes.id, quoteId));

    await this.logQuoteActivity({
      quoteId,
      activityType: "rejected",
      activityDescription: reason ? `Quote rejected: ${reason}` : "Quote rejected by customer",
      userId: rejectedBy,
      userEmail: customerEmail,
    });
  }

  // =================================
  // QUOTE TEMPLATES
  // =================================

  async getQuoteTemplates() {
    return await db
      .select()
      .from(quoteTemplates)
      .where(eq(quoteTemplates.isActive, true))
      .orderBy(quoteTemplates.name);
  }

  async getQuoteTemplate(id: number) {
    const [result] = await db
      .select()
      .from(quoteTemplates)
      .where(eq(quoteTemplates.id, id));
    
    return result || null;
  }

  // =================================
  // UTILITY METHODS
  // =================================

  private async generateQuoteNumber(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    // Get count of quotes created today
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(sql`date(created_at) = current_date`);
    
    const count = (result?.count || 0) + 1;
    return `QT-${dateStr}-${count.toString().padStart(3, '0')}`;
  }

  async getQuoteStatistics(leadId?: number) {
    const conditions = leadId ? [eq(quotes.leadId, leadId)] : [];
    
    const [stats] = await db
      .select({
        totalQuotes: sql<number>`count(*)`,
        draftQuotes: sql<number>`count(*) filter (where status = 'draft')`,
        sentQuotes: sql<number>`count(*) filter (where status = 'sent')`,
        acceptedQuotes: sql<number>`count(*) filter (where status = 'accepted')`,
        rejectedQuotes: sql<number>`count(*) filter (where status = 'rejected')`,
        totalValue: sql<number>`sum(grand_total)`,
        acceptedValue: sql<number>`sum(grand_total) filter (where status = 'accepted')`,
      })
      .from(quotes)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    return stats;
  }
}

export const quoteStorage = new QuoteStorage();