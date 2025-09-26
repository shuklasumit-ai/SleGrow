import { db } from '../db';
import { 
  activityTemplates, 
  activityTemplateActions,
  type InsertActivityTemplate, 
  type UpdateActivityTemplate, 
  type ActivityTemplate,
  type InsertActivityTemplateAction,
  type UpdateActivityTemplateAction,
  type ActivityTemplateAction,
  activityTypes 
} from '../../shared/schema';
import { eq, and, desc, asc, count, ne } from 'drizzle-orm';
import { BaseStorage } from './base-storage';

export class ActivityTemplateStorage extends BaseStorage {
  // Get all activity templates with activity type information and action counts
  async getActivityTemplates(): Promise<(ActivityTemplate & { activityType: any; actionCount: number; totalPoints: number })[]> {
    // First get templates with activity types
    const templatesWithTypes = await db
      .select({
        id: activityTemplates.id,
        name: activityTemplates.name,
        description: activityTemplates.description,
        activityTypeId: activityTemplates.activityTypeId,
        isDefault: activityTemplates.isDefault,
        isSystem: activityTemplates.isSystem,
        isActive: activityTemplates.isActive,
        templateData: activityTemplates.templateData,
        createdBy: activityTemplates.createdBy,
        createdAt: activityTemplates.createdAt,
        updatedAt: activityTemplates.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          color: activityTypes.color,
          icon: activityTypes.icon,
        }
      })
      .from(activityTemplates)
      .leftJoin(activityTypes, eq(activityTemplates.activityTypeId, activityTypes.id))
      .orderBy(asc(activityTemplates.name));

    // Get action counts and points for each template
    const results = await Promise.all(
      templatesWithTypes.map(async (template) => {
        const actionStats = await db
          .select({
            points: activityTemplateActions.points
          })
          .from(activityTemplateActions)
          .where(eq(activityTemplateActions.templateId, template.id));

        const actionCount = actionStats.length;
        
        // Enhanced calculation: Process Actions sum + Maximum single Outcome Action
        const actions = await this.getTemplateActions(template.id);
        const processActions = actions.filter(action => action.actionType !== 'outcome');
        const outcomeActions = actions.filter(action => action.actionType === 'outcome');
        
        const processPoints = processActions.reduce((sum, action) => sum + action.points, 0);
        const maxOutcomePoints = outcomeActions.length > 0 
          ? Math.max(...outcomeActions.map(action => action.points))
          : 0;
        
        const totalPoints = processPoints + maxOutcomePoints;

        return {
          ...template,
          actionCount,
          totalPoints
        };
      })
    );

    return results;
  }

  // Get active activity templates only
  async getActiveActivityTemplates(): Promise<(ActivityTemplate & { activityType: any })[]> {
    return await db
      .select({
        id: activityTemplates.id,
        name: activityTemplates.name,
        description: activityTemplates.description,
        activityTypeId: activityTemplates.activityTypeId,
        isDefault: activityTemplates.isDefault,
        isSystem: activityTemplates.isSystem,
        isActive: activityTemplates.isActive,
        templateData: activityTemplates.templateData,
        createdBy: activityTemplates.createdBy,
        createdAt: activityTemplates.createdAt,
        updatedAt: activityTemplates.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          color: activityTypes.color,
          icon: activityTypes.icon,
        }
      })
      .from(activityTemplates)
      .leftJoin(activityTypes, eq(activityTemplates.activityTypeId, activityTypes.id))
      .where(eq(activityTemplates.isActive, true))
      .orderBy(asc(activityTemplates.name));
  }

  // Get templates by activity type
  async getTemplatesByActivityType(activityTypeId: number): Promise<ActivityTemplate[]> {
    return await db
      .select()
      .from(activityTemplates)
      .where(and(
        eq(activityTemplates.activityTypeId, activityTypeId),
        eq(activityTemplates.isActive, true)
      ))
      .orderBy(desc(activityTemplates.isDefault), asc(activityTemplates.name));
  }

  // Get templates by activity type code
  async getTemplatesByActivityTypeCode(code: string): Promise<ActivityTemplate[]> {
    return await db
      .select({
        id: activityTemplates.id,
        name: activityTemplates.name,
        description: activityTemplates.description,
        activityTypeId: activityTemplates.activityTypeId,
        isDefault: activityTemplates.isDefault,
        isSystem: activityTemplates.isSystem,
        isActive: activityTemplates.isActive,
        templateData: activityTemplates.templateData,
        createdBy: activityTemplates.createdBy,
        createdAt: activityTemplates.createdAt,
        updatedAt: activityTemplates.updatedAt,
      })
      .from(activityTemplates)
      .leftJoin(activityTypes, eq(activityTemplates.activityTypeId, activityTypes.id))
      .where(and(
        eq(activityTypes.code, code),
        eq(activityTemplates.isActive, true)
      ))
      .orderBy(desc(activityTemplates.isDefault), asc(activityTemplates.name));
  }

  // Get default template for activity type
  async getDefaultTemplate(activityTypeId: number): Promise<ActivityTemplate | null> {
    const result = await db
      .select()
      .from(activityTemplates)
      .where(and(
        eq(activityTemplates.activityTypeId, activityTypeId),
        eq(activityTemplates.isDefault, true),
        eq(activityTemplates.isActive, true)
      ))
      .limit(1);

    return result[0] || null;
  }

  // Get activity template by ID
  async getActivityTemplate(id: number): Promise<(ActivityTemplate & { activityType: any }) | null> {
    const result = await db
      .select({
        id: activityTemplates.id,
        name: activityTemplates.name,
        description: activityTemplates.description,
        activityTypeId: activityTemplates.activityTypeId,
        isDefault: activityTemplates.isDefault,
        isSystem: activityTemplates.isSystem,
        isActive: activityTemplates.isActive,
        templateData: activityTemplates.templateData,
        createdBy: activityTemplates.createdBy,
        createdAt: activityTemplates.createdAt,
        updatedAt: activityTemplates.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          color: activityTypes.color,
          icon: activityTypes.icon,
        }
      })
      .from(activityTemplates)
      .leftJoin(activityTypes, eq(activityTemplates.activityTypeId, activityTypes.id))
      .where(eq(activityTemplates.id, id))
      .limit(1);

    return result[0] || null;
  }

  // Create activity template
  async createActivityTemplate(data: InsertActivityTemplate): Promise<ActivityTemplate> {
    // Check existing templates for this activity type
    const existingTemplates = await db
      .select()
      .from(activityTemplates)
      .where(and(
        eq(activityTemplates.activityTypeId, data.activityTypeId),
        eq(activityTemplates.isActive, true)
      ));

    // Check if there's already a system template for this activity type
    const systemTemplate = existingTemplates.find(t => t.isSystem);
    
    // User templates cannot be default if a system template exists
    let shouldBeDefault = false;
    if (data.isSystem) {
      // System templates are always default and replace any existing defaults
      shouldBeDefault = true;
      // Unset any existing defaults for this activity type
      await db
        .update(activityTemplates)
        .set({ isDefault: false })
        .where(and(
          eq(activityTemplates.activityTypeId, data.activityTypeId),
          eq(activityTemplates.isDefault, true)
        ));
    } else if (!systemTemplate && existingTemplates.length === 0) {
      // Only if no system template exists and no other templates, user template can be default
      shouldBeDefault = true;
    } else if (!systemTemplate && data.isDefault) {
      // User can set default only if no system template exists
      shouldBeDefault = true;
      // Unset existing user defaults
      await db
        .update(activityTemplates)
        .set({ isDefault: false })
        .where(and(
          eq(activityTemplates.activityTypeId, data.activityTypeId),
          eq(activityTemplates.isDefault, true),
          eq(activityTemplates.isSystem, false)
        ));
    }

    const result = await db
      .insert(activityTemplates)
      .values([{ ...data, isDefault: shouldBeDefault }] as any)
      .returning();

    return result[0];
  }

  // Update activity template
  async updateActivityTemplate(id: number, updateData: UpdateActivityTemplate): Promise<ActivityTemplate | null> {
    const template = await this.getActivityTemplate(id);
    if (!template) return null;

    // System templates cannot lose their default status
    if (template.isSystem && updateData.isDefault === false) {
      throw new Error('System templates must remain as default templates.');
    }

    // Business Logic: If trying to remove default status, check if it's the only template
    if (updateData.isDefault === false) {
      const templatesForType = await db
        .select()
        .from(activityTemplates)
        .where(and(
          eq(activityTemplates.activityTypeId, template.activityTypeId),
          eq(activityTemplates.isActive, true)
        ));

      // If only one active template for this activity type, it must remain default
      if (templatesForType.length === 1) {
        throw new Error('Cannot remove default status. This is the only template for this activity type.');
      }

      // Find a system template to make default, otherwise first available template
      const otherTemplates = templatesForType.filter(t => t.id !== id);
      const systemTemplate = otherTemplates.find(t => t.isSystem);
      const templateToMakeDefault = systemTemplate || otherTemplates[0];
      
      if (templateToMakeDefault) {
        await db
          .update(activityTemplates)
          .set({ isDefault: true })
          .where(eq(activityTemplates.id, templateToMakeDefault.id));
      }
    }

    // If setting as default, remove default from other templates of same activity type
    if (updateData.isDefault === true) {
      // Check if trying to set user template as default when system template exists
      if (!template.isSystem) {
        const templatesForType = await db
          .select()
          .from(activityTemplates)
          .where(and(
            eq(activityTemplates.activityTypeId, template.activityTypeId),
            eq(activityTemplates.isActive, true)
          ));
        
        const systemTemplate = templatesForType.find(t => t.isSystem && t.id !== id);
        if (systemTemplate) {
          throw new Error('Cannot set user template as default when system template exists for this activity type.');
        }
      }

      await db
        .update(activityTemplates)
        .set({ isDefault: false })
        .where(and(
          eq(activityTemplates.activityTypeId, template.activityTypeId),
          eq(activityTemplates.isDefault, true),
          ne(activityTemplates.id, id)
        ));
    }

    const result = await db
      .update(activityTemplates)
      .set(updateData as any)
      .where(eq(activityTemplates.id, id))
      .returning();

    return result[0] || null;
  }

  // Delete activity template (soft delete - set inactive)
  async deleteActivityTemplate(id: number): Promise<boolean> {
    // Check if this is a system template
    const template = await this.getActivityTemplate(id);
    if (!template) return false;
    
    if (template.isSystem) {
      throw new Error('System templates cannot be deleted.');
    }

    const result = await db
      .update(activityTemplates)
      .set({ 
        isActive: false
      })
      .where(eq(activityTemplates.id, id))
      .returning();

    return result.length > 0;
  }

  // Hard delete activity template (use with caution)
  async hardDeleteActivityTemplate(id: number): Promise<boolean> {
    // Check if this is a system template
    const template = await this.getActivityTemplate(id);
    if (!template) return false;
    
    if (template.isSystem) {
      throw new Error('System templates cannot be permanently deleted.');
    }

    const result = await db
      .delete(activityTemplates)
      .where(eq(activityTemplates.id, id))
      .returning();

    return result.length > 0;
  }

  // Fix data integrity - ensure each activity type has exactly one default template
  async fixDefaultTemplates(): Promise<void> {
    // Get all activity types
    const activityTypeIds = await db
      .selectDistinct({ activityTypeId: activityTemplates.activityTypeId })
      .from(activityTemplates)
      .where(eq(activityTemplates.isActive, true));

    for (const { activityTypeId } of activityTypeIds) {
      const templates = await db
        .select()
        .from(activityTemplates)
        .where(and(
          eq(activityTemplates.activityTypeId, activityTypeId),
          eq(activityTemplates.isActive, true)
        ))
        .orderBy(asc(activityTemplates.id));

      if (templates.length === 0) continue;

      // Count current defaults
      const defaultTemplates = templates.filter(t => t.isDefault);
      
      if (defaultTemplates.length === 0) {
        // No default - prioritize system templates, then first available
        const systemTemplate = templates.find(t => t.isSystem);
        const templateToMakeDefault = systemTemplate || templates[0];
        await db
          .update(activityTemplates)
          .set({ isDefault: true })
          .where(eq(activityTemplates.id, templateToMakeDefault.id));
      } else if (defaultTemplates.length > 1) {
        // Multiple defaults - prioritize system template, keep first system or first available
        const systemDefault = defaultTemplates.find(t => t.isSystem);
        const templateToKeep = systemDefault || defaultTemplates[0];
        
        // Remove default from all except the one we're keeping
        for (const template of defaultTemplates) {
          if (template.id !== templateToKeep.id) {
            await db
              .update(activityTemplates)
              .set({ isDefault: false })
              .where(eq(activityTemplates.id, template.id));
          }
        }
      }
    }
  }

  // Get activity template statistics
  async getActivityTemplateStats() {
    const totalResult = await db
      .select({
        total: count()
      })
      .from(activityTemplates);

    const activeResult = await db
      .select({
        active: count()
      })
      .from(activityTemplates)
      .where(eq(activityTemplates.isActive, true));

    const defaultResult = await db
      .select({
        defaults: count()
      })
      .from(activityTemplates)
      .where(and(
        eq(activityTemplates.isDefault, true),
        eq(activityTemplates.isActive, true)
      ));

    return {
      total: totalResult[0]?.total || 0,
      active: activeResult[0]?.active || 0,
      inactive: (totalResult[0]?.total || 0) - (activeResult[0]?.active || 0),
      defaults: defaultResult[0]?.defaults || 0,
    };
  }

  // ===============================
  // Activity Template Actions Management
  // ===============================

  // Get template with actions
  async getTemplateWithActions(templateId: number): Promise<(ActivityTemplate & { actions: ActivityTemplateAction[] }) | null> {
    const template = await this.getActivityTemplate(templateId);
    if (!template) return null;

    const actions = await this.getTemplateActions(templateId);
    return {
      ...template,
      actions
    };
  }

  // Get actions for a template
  async getTemplateActions(templateId: number): Promise<ActivityTemplateAction[]> {
    return await db
      .select()
      .from(activityTemplateActions)
      .where(eq(activityTemplateActions.templateId, templateId))
      .orderBy(asc(activityTemplateActions.sortOrder), asc(activityTemplateActions.name));
  }

  // Create new template action
  async createTemplateAction(action: InsertActivityTemplateAction): Promise<ActivityTemplateAction> {
    const result = await db
      .insert(activityTemplateActions)
      .values(action)
      .returning();
    return result[0];
  }

  // Update template action
  async updateTemplateAction(actionId: number, updates: UpdateActivityTemplateAction): Promise<ActivityTemplateAction> {
    const result = await db
      .update(activityTemplateActions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(activityTemplateActions.id, actionId))
      .returning();
    return result[0];
  }

  // Delete template action
  async deleteTemplateAction(actionId: number): Promise<boolean> {
    const result = await db
      .delete(activityTemplateActions)
      .where(eq(activityTemplateActions.id, actionId))
      .returning();
    return result.length > 0;
  }

  // Reorder template actions
  async reorderTemplateActions(templateId: number, actionIds: number[]): Promise<boolean> {
    try {
      // Update sort order for each action
      for (let i = 0; i < actionIds.length; i++) {
        await db
          .update(activityTemplateActions)
          .set({ sortOrder: i, updatedAt: new Date() })
          .where(
            and(
              eq(activityTemplateActions.id, actionIds[i]),
              eq(activityTemplateActions.templateId, templateId)
            )
          );
      }
      return true;
    } catch (error) {
      console.error('Error reordering template actions:', error);
      return false;
    }
  }

  // Get default template for activity type
  async getDefaultTemplateForActivityType(activityTypeId: number): Promise<(ActivityTemplate & { actions: ActivityTemplateAction[] }) | null> {
    const template = await db
      .select()
      .from(activityTemplates)
      .where(
        and(
          eq(activityTemplates.activityTypeId, activityTypeId),
          eq(activityTemplates.isDefault, true),
          eq(activityTemplates.isActive, true)
        )
      )
      .limit(1);

    if (template.length === 0) return null;

    const actions = await this.getTemplateActions(template[0].id);
    return {
      ...template[0],
      actions
    };
  }

  // Get available templates for progression setup
  async getAvailableTemplatesForProgression(activityTypeId: number): Promise<(ActivityTemplate & { activityType: any; actions: ActivityTemplateAction[] })[]> {
    const templates = await db
      .select({
        id: activityTemplates.id,
        name: activityTemplates.name,
        description: activityTemplates.description,
        activityTypeId: activityTemplates.activityTypeId,
        isDefault: activityTemplates.isDefault,
        isSystem: activityTemplates.isSystem,
        isActive: activityTemplates.isActive,
        templateData: activityTemplates.templateData,
        createdBy: activityTemplates.createdBy,
        createdAt: activityTemplates.createdAt,
        updatedAt: activityTemplates.updatedAt,
        activityType: {
          id: activityTypes.id,
          name: activityTypes.name,
          color: activityTypes.color,
          icon: activityTypes.icon,
        }
      })
      .from(activityTemplates)
      .leftJoin(activityTypes, eq(activityTemplates.activityTypeId, activityTypes.id))
      .where(
        and(
          eq(activityTemplates.activityTypeId, activityTypeId),
          eq(activityTemplates.isActive, true)
        )
      )
      .orderBy(desc(activityTemplates.isDefault), asc(activityTemplates.name));

    // Get actions for each template
    const templatesWithActions = await Promise.all(
      templates.map(async (template) => {
        const actions = await this.getTemplateActions(template.id);
        return {
          ...template,
          actions
        };
      })
    );

    return templatesWithActions;
  }

  // Calculate total points for a template using enhanced Process + Outcome logic
  async getTemplateTotalPoints(templateId: number): Promise<{ totalPoints: number; requiredPoints: number }> {
    const actions = await this.getTemplateActions(templateId);
    
    // Enhanced calculation: Process Actions sum + Maximum single Outcome Action
    const processActions = actions.filter(action => action.actionType !== 'outcome');
    const outcomeActions = actions.filter(action => action.actionType === 'outcome');
    
    const processPoints = processActions.reduce((sum, action) => sum + action.points, 0);
    const maxOutcomePoints = outcomeActions.length > 0 
      ? Math.max(...outcomeActions.map(action => action.points))
      : 0;
    
    const totalPoints = processPoints + maxOutcomePoints;
    
    // Required points calculation - sum of all required process actions + highest required outcome action
    const requiredProcessActions = processActions.filter(action => action.isRequired);
    const requiredOutcomeActions = outcomeActions.filter(action => action.isRequired);
    
    const requiredProcessPoints = requiredProcessActions.reduce((sum, action) => sum + action.points, 0);
    const maxRequiredOutcomePoints = requiredOutcomeActions.length > 0 
      ? Math.max(...requiredOutcomeActions.map(action => action.points))
      : 0;
    
    const requiredPoints = requiredProcessPoints + maxRequiredOutcomePoints;

    return { totalPoints, requiredPoints };
  }
}