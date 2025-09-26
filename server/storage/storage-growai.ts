import { db } from '../db';
import { 
  growaiConfigurations, 
  growaiPrompts, 
  growaiInteractions,
  InsertGrowaiConfiguration,
  UpdateGrowaiConfiguration,
  InsertGrowaiPrompt,
  UpdateGrowaiPrompt,
  InsertGrowaiInteraction
} from '../../shared/schema';
import { eq, desc, and, sql } from 'drizzle-orm';

export class GrowaiConfigurationStorage {
  async getConfigurations(organizationId: number = 1) {
    return db
      .select()
      .from(growaiConfigurations)
      .where(eq(growaiConfigurations.organizationId, organizationId))
      .orderBy(desc(growaiConfigurations.isDefault), desc(growaiConfigurations.createdAt));
  }

  async getConfiguration(id: number) {
    const results = await db
      .select()
      .from(growaiConfigurations)
      .where(eq(growaiConfigurations.id, id))
      .limit(1);
    
    return results[0] || null;
  }

  async getDefaultConfiguration(organizationId: number = 1) {
    const results = await db
      .select()
      .from(growaiConfigurations)
      .where(
        and(
          eq(growaiConfigurations.organizationId, organizationId),
          eq(growaiConfigurations.isDefault, true),
          eq(growaiConfigurations.isActive, true)
        )
      )
      .limit(1);
    
    return results[0] || null;
  }

  async createConfiguration(data: InsertGrowaiConfiguration) {
    // If this is being set as default, unset others
    if (data.isDefault) {
      await db
        .update(growaiConfigurations)
        .set({ isDefault: false })
        .where(eq(growaiConfigurations.organizationId, data.organizationId || 1));
    }

    const results = await db
      .insert(growaiConfigurations)
      .values(data)
      .returning();
    
    return results[0];
  }

  async updateConfiguration(id: number, data: UpdateGrowaiConfiguration) {
    // If this is being set as default, unset others
    if (data.isDefault) {
      const config = await this.getConfiguration(id);
      if (config) {
        await db
          .update(growaiConfigurations)
          .set({ isDefault: false })
          .where(eq(growaiConfigurations.organizationId, config.organizationId));
      }
    }

    const results = await db
      .update(growaiConfigurations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(growaiConfigurations.id, id))
      .returning();
    
    return results[0];
  }

  async deleteConfiguration(id: number) {
    return db
      .delete(growaiConfigurations)
      .where(eq(growaiConfigurations.id, id));
  }

  async testConfiguration(id: number): Promise<{ success: boolean; error?: string; responseTime?: number }> {
    // This would integrate with actual LLM APIs to test connectivity
    // For now, return a mock response
    return {
      success: true,
      responseTime: 1200
    };
  }
}

export class GrowaiPromptStorage {
  async getPrompts(userId?: number, category?: string) {
    let query = db
      .select({
        id: growaiPrompts.id,
        name: growaiPrompts.name,
        description: growaiPrompts.description,
        category: growaiPrompts.category,
        promptTemplate: growaiPrompts.promptTemplate,
        systemPrompt: growaiPrompts.systemPrompt,
        isFavorite: growaiPrompts.isFavorite,
        isShared: growaiPrompts.isShared,
        usageCount: growaiPrompts.usageCount,
        lastUsed: growaiPrompts.lastUsed,
        createdBy: growaiPrompts.createdBy,
        createdAt: growaiPrompts.createdAt,
        updatedAt: growaiPrompts.updatedAt,
      })
      .from(growaiPrompts);

    const conditions = [];
    
    if (userId) {
      conditions.push(
        sql`(${growaiPrompts.createdBy} = ${userId} OR ${growaiPrompts.isShared} = true)`
      );
    }
    
    if (category) {
      conditions.push(eq(growaiPrompts.category, category));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    return query.orderBy(desc(growaiPrompts.isFavorite), desc(growaiPrompts.usageCount));
  }

  async getPrompt(id: number) {
    const results = await db
      .select()
      .from(growaiPrompts)
      .where(eq(growaiPrompts.id, id))
      .limit(1);
    
    return results[0] || null;
  }

  async createPrompt(data: InsertGrowaiPrompt) {
    const results = await db
      .insert(growaiPrompts)
      .values(data)
      .returning();
    
    return results[0];
  }

  async updatePrompt(id: number, data: UpdateGrowaiPrompt) {
    const results = await db
      .update(growaiPrompts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(growaiPrompts.id, id))
      .returning();
    
    return results[0];
  }

  async deletePrompt(id: number) {
    return db
      .delete(growaiPrompts)
      .where(eq(growaiPrompts.id, id));
  }

  async incrementUsage(id: number) {
    return db
      .update(growaiPrompts)
      .set({ 
        usageCount: sql`${growaiPrompts.usageCount} + 1`,
        lastUsed: new Date()
      })
      .where(eq(growaiPrompts.id, id));
  }

  async toggleFavorite(id: number, isFavorite: boolean) {
    return db
      .update(growaiPrompts)
      .set({ isFavorite, updatedAt: new Date() })
      .where(eq(growaiPrompts.id, id));
  }

  async getPromptsByCategory() {
    return db
      .select({
        category: growaiPrompts.category,
        count: sql<number>`count(*)`.as('count')
      })
      .from(growaiPrompts)
      .groupBy(growaiPrompts.category)
      .orderBy(sql`count(*) desc`);
  }
}

export class GrowaiInteractionStorage {
  async getInteractions(userId?: number, limit: number = 50) {
    let query = db
      .select({
        id: growaiInteractions.id,
        configurationId: growaiInteractions.configurationId,
        promptId: growaiInteractions.promptId,
        userPrompt: growaiInteractions.userPrompt,
        systemPrompt: growaiInteractions.systemPrompt,
        aiResponse: growaiInteractions.aiResponse,
        tokensUsed: growaiInteractions.tokensUsed,
        responseTime: growaiInteractions.responseTime,
        contextData: growaiInteractions.contextData,
        rating: growaiInteractions.rating,
        feedback: growaiInteractions.feedback,
        createdBy: growaiInteractions.createdBy,
        createdAt: growaiInteractions.createdAt,
        // Join configuration details
        provider: growaiConfigurations.provider,
        model: growaiConfigurations.model,
        // Join prompt details if available
        promptName: growaiPrompts.name,
        promptCategory: growaiPrompts.category,
      })
      .from(growaiInteractions)
      .leftJoin(growaiConfigurations, eq(growaiInteractions.configurationId, growaiConfigurations.id))
      .leftJoin(growaiPrompts, eq(growaiInteractions.promptId, growaiPrompts.id));

    if (userId) {
      query = query.where(eq(growaiInteractions.createdBy, userId));
    }

    return query
      .orderBy(desc(growaiInteractions.createdAt))
      .limit(limit);
  }

  async getInteraction(id: number) {
    const results = await db
      .select()
      .from(growaiInteractions)
      .where(eq(growaiInteractions.id, id))
      .limit(1);
    
    return results[0] || null;
  }

  async createInteraction(data: InsertGrowaiInteraction) {
    const results = await db
      .insert(growaiInteractions)
      .values(data)
      .returning();
    
    return results[0];
  }

  async updateInteractionRating(id: number, rating: number, feedback?: string) {
    const results = await db
      .update(growaiInteractions)
      .set({ rating, feedback })
      .where(eq(growaiInteractions.id, id))
      .returning();
    
    return results[0];
  }

  async getInteractionStats(userId?: number) {
    let query = db
      .select({
        totalInteractions: sql<number>`count(*)`.as('totalInteractions'),
        totalTokensUsed: sql<number>`sum(${growaiInteractions.tokensUsed})`.as('totalTokensUsed'),
        avgResponseTime: sql<number>`avg(${growaiInteractions.responseTime})`.as('avgResponseTime'),
        avgRating: sql<number>`avg(${growaiInteractions.rating})`.as('avgRating'),
      })
      .from(growaiInteractions);

    if (userId) {
      query = query.where(eq(growaiInteractions.createdBy, userId));
    }

    const results = await query;
    return results[0] || {
      totalInteractions: 0,
      totalTokensUsed: 0,
      avgResponseTime: 0,
      avgRating: 0,
    };
  }

  async deleteInteraction(id: number) {
    return db
      .delete(growaiInteractions)
      .where(eq(growaiInteractions.id, id));
  }
}