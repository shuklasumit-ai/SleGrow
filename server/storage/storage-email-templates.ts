import { db } from "../db";
import { emailTemplates, emailTemplateCategories } from "../../shared/schema.js";
import type { InsertEmailTemplate, UpdateEmailTemplate, EmailTemplate, InsertEmailTemplateCategory, UpdateEmailTemplateCategory, EmailTemplateCategory } from "../../shared/schema.js";
import { eq, desc, and, ilike, or } from "drizzle-orm";
import { BaseStorage } from './base';

export class EmailTemplateStorage extends BaseStorage {
  
  // Email Template Category operations
  async getEmailTemplateCategories(): Promise<EmailTemplateCategory[]> {
    return await db.select().from(emailTemplateCategories)
      .where(eq(emailTemplateCategories.isActive, true))
      .orderBy(desc(emailTemplateCategories.createdAt));
  }

  async getEmailTemplateCategory(id: number): Promise<EmailTemplateCategory | undefined> {
    const [category] = await db.select().from(emailTemplateCategories)
      .where(eq(emailTemplateCategories.id, id));
    return category || undefined;
  }

  async createEmailTemplateCategory(insertCategory: InsertEmailTemplateCategory): Promise<EmailTemplateCategory> {
    const [category] = await db.insert(emailTemplateCategories).values({
      ...insertCategory,
      updatedAt: new Date()
    }).returning();
    return category;
  }

  async updateEmailTemplateCategory(id: number, updateData: UpdateEmailTemplateCategory): Promise<EmailTemplateCategory | undefined> {
    const [category] = await db.update(emailTemplateCategories)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(emailTemplateCategories.id, id))
      .returning();
    return category || undefined;
  }

  async deleteEmailTemplateCategory(id: number): Promise<boolean> {
    // Soft delete - mark as inactive
    const [category] = await db.update(emailTemplateCategories)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(emailTemplateCategories.id, id))
      .returning();
    return !!category;
  }

  // Email Template operations
  async getEmailTemplates(userId?: number, isAdmin?: boolean): Promise<(EmailTemplate & { categoryName?: string | null })[]> {
    const query = db.select({
      id: emailTemplates.id,
      name: emailTemplates.name,
      subject: emailTemplates.subject,
      htmlContent: emailTemplates.htmlContent,
      textContent: emailTemplates.textContent,
      categoryId: emailTemplates.categoryId,
      availableFields: emailTemplates.availableFields,
      isPublic: emailTemplates.isPublic,
      isActive: emailTemplates.isActive,
      createdBy: emailTemplates.createdBy,
      lastModifiedBy: emailTemplates.lastModifiedBy,
      createdAt: emailTemplates.createdAt,
      updatedAt: emailTemplates.updatedAt,
      categoryName: emailTemplateCategories.name,
    })
    .from(emailTemplates)
    .leftJoin(emailTemplateCategories, eq(emailTemplates.categoryId, emailTemplateCategories.id))
    .where(eq(emailTemplates.isActive, true))
    .orderBy(desc(emailTemplates.createdAt));

    const results = await query;

    // Filter based on visibility and user permissions
    if (!isAdmin && userId) {
      return results.filter(template => 
        template.isPublic || template.createdBy === userId
      );
    }

    return results;
  }

  async getEmailTemplate(id: number, userId?: number, isAdmin?: boolean): Promise<(EmailTemplate & { categoryName?: string | null }) | undefined> {
    const [template] = await db.select({
      id: emailTemplates.id,
      name: emailTemplates.name,
      subject: emailTemplates.subject,
      htmlContent: emailTemplates.htmlContent,
      textContent: emailTemplates.textContent,
      categoryId: emailTemplates.categoryId,
      availableFields: emailTemplates.availableFields,
      isPublic: emailTemplates.isPublic,
      isActive: emailTemplates.isActive,
      createdBy: emailTemplates.createdBy,
      lastModifiedBy: emailTemplates.lastModifiedBy,
      createdAt: emailTemplates.createdAt,
      updatedAt: emailTemplates.updatedAt,
      categoryName: emailTemplateCategories.name,
    })
    .from(emailTemplates)
    .leftJoin(emailTemplateCategories, eq(emailTemplates.categoryId, emailTemplateCategories.id))
    .where(and(eq(emailTemplates.id, id), eq(emailTemplates.isActive, true)));

    if (!template) return undefined;

    // Check permissions
    if (!isAdmin && userId && !template.isPublic && template.createdBy !== userId) {
      return undefined;
    }

    return template;
  }

  async searchEmailTemplates(searchTerm: string, userId?: number, isAdmin?: boolean): Promise<(EmailTemplate & { categoryName?: string | null })[]> {
    const query = db.select({
      id: emailTemplates.id,
      name: emailTemplates.name,
      subject: emailTemplates.subject,
      htmlContent: emailTemplates.htmlContent,
      textContent: emailTemplates.textContent,
      categoryId: emailTemplates.categoryId,
      availableFields: emailTemplates.availableFields,
      isPublic: emailTemplates.isPublic,
      isActive: emailTemplates.isActive,
      createdBy: emailTemplates.createdBy,
      lastModifiedBy: emailTemplates.lastModifiedBy,
      createdAt: emailTemplates.createdAt,
      updatedAt: emailTemplates.updatedAt,
      categoryName: emailTemplateCategories.name,
    })
    .from(emailTemplates)
    .leftJoin(emailTemplateCategories, eq(emailTemplates.categoryId, emailTemplateCategories.id))
    .where(
      and(
        eq(emailTemplates.isActive, true),
        or(
          ilike(emailTemplates.name, `%${searchTerm}%`),
          ilike(emailTemplates.subject, `%${searchTerm}%`),
          ilike(emailTemplateCategories.name, `%${searchTerm}%`)
        )
      )
    )
    .orderBy(desc(emailTemplates.createdAt));

    const results = await query;

    // Filter based on visibility and user permissions
    if (!isAdmin && userId) {
      return results.filter(template => 
        template.isPublic || template.createdBy === userId
      );
    }

    return results;
  }

  async getEmailTemplatesByCategory(categoryId: number, userId?: number, isAdmin?: boolean): Promise<EmailTemplate[]> {
    const results = await db.select().from(emailTemplates)
      .where(and(eq(emailTemplates.categoryId, categoryId), eq(emailTemplates.isActive, true)))
      .orderBy(desc(emailTemplates.createdAt));

    // Filter based on visibility and user permissions
    if (!isAdmin && userId) {
      return results.filter(template => 
        template.isPublic || template.createdBy === userId
      );
    }

    return results;
  }

  async createEmailTemplate(insertTemplate: InsertEmailTemplate): Promise<EmailTemplate> {
    const [template] = await db.insert(emailTemplates).values({
      ...insertTemplate,
      updatedAt: new Date()
    }).returning();
    return template;
  }

  async updateEmailTemplate(id: number, updateData: UpdateEmailTemplate, userId?: number): Promise<EmailTemplate | undefined> {
    // Include lastModifiedBy if userId is provided
    const updatePayload = userId 
      ? { ...updateData, lastModifiedBy: userId, updatedAt: new Date() }
      : { ...updateData, updatedAt: new Date() };

    const [template] = await db.update(emailTemplates)
      .set(updatePayload)
      .where(eq(emailTemplates.id, id))
      .returning();
    return template || undefined;
  }

  async deleteEmailTemplate(id: number): Promise<boolean> {
    // Soft delete - mark as inactive
    const [template] = await db.update(emailTemplates)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(emailTemplates.id, id))
      .returning();
    return !!template;
  }

  // Get available fields for dynamic templates based on CRM entities
  async getAvailableFields(): Promise<{
    leads: string[];
    accounts: string[];
    contacts: string[];
  }> {
    return {
      leads: [
        'name', 'email', 'phone', 'company', 'position', 'status', 'value', 
        'source', 'referrer', 'leadId', 'leadName'
      ],
      accounts: [
        'accountName', 'industry', 'companySize', 'annualRevenue', 'headOfficePhone', 
        'corporateEmail', 'website', 'country', 'region', 'city', 'accountType', 
        'accountTier', 'customerSegment'
      ],
      contacts: [
        'firstName', 'lastName', 'title', 'department', 'email', 'phone', 
        'contactType', 'contactSource', 'preferredContactMethod'
      ]
    };
  }

  // Get template statistics
  async getEmailTemplateStats(userId?: number, isAdmin?: boolean): Promise<{
    total: number;
    public: number;
    private: number;
    totalCategories: number;
    byCategory: { categoryName: string; count: number }[];
  }> {
    let templates = await this.getEmailTemplates(userId, isAdmin);
    
    // Get total number of active categories
    const totalCategories = await db.select().from(emailTemplateCategories)
      .where(eq(emailTemplateCategories.isActive, true));
    
    const total = templates.length;
    const publicCount = templates.filter(t => t.isPublic).length;
    const privateCount = templates.filter(t => !t.isPublic).length;
    
    // Group by category
    const categoryCounts = templates.reduce((acc, template) => {
      const categoryName = template.categoryName || 'Uncategorized';
      acc[categoryName] = (acc[categoryName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const byCategory = Object.entries(categoryCounts).map(([categoryName, count]) => ({
      categoryName,
      count
    }));

    return {
      total,
      public: publicCount,
      private: privateCount,
      totalCategories: totalCategories.length,
      byCategory
    };
  }
}