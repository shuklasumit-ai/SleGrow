import { db } from "../db";
import { 
  leadAssignmentRules, 
  leadAssignmentRuleConditions, 
  leadAssignmentHistory,
  userAssignmentCapacity,
  users,
  teams,
  leads,
  InsertLeadAssignmentRule,
  UpdateLeadAssignmentRule,
  InsertLeadAssignmentRuleCondition,
  InsertLeadAssignmentHistory,
  InsertUserAssignmentCapacity,
  UpdateUserAssignmentCapacity,
  LeadAssignmentRule,
  LeadAssignmentRuleCondition,
  LeadAssignmentHistory,
  UserAssignmentCapacity
} from "../../shared/schema.js";
import { eq, desc, and, sql } from "drizzle-orm";

export class LeadAssignmentStorage {
  // Assignment Rules CRUD
  async getAssignmentRules(): Promise<Array<LeadAssignmentRule & { assignedUser?: any; assignedTeam?: any }>> {
    const rules = await db
      .select({
        id: leadAssignmentRules.id,
        name: leadAssignmentRules.name,
        description: leadAssignmentRules.description,
        isActive: leadAssignmentRules.isActive,
        priority: leadAssignmentRules.priority,
        assignToUserId: leadAssignmentRules.assignToUserId,
        assignToTeamId: leadAssignmentRules.assignToTeamId,
        distributionType: leadAssignmentRules.distributionType,
        conditions: leadAssignmentRules.conditions,
        businessHoursOnly: leadAssignmentRules.businessHoursOnly,
        timeZone: leadAssignmentRules.timeZone,
        rulesMatched: leadAssignmentRules.rulesMatched,
        leadsAssigned: leadAssignmentRules.leadsAssigned,
        lastTriggered: leadAssignmentRules.lastTriggered,
        createdBy: leadAssignmentRules.createdBy,
        createdAt: leadAssignmentRules.createdAt,
        updatedAt: leadAssignmentRules.updatedAt,
        // Join user info
        assignedUser: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
        // Join team info
        assignedTeam: {
          id: teams.id,
          name: teams.name,
        },
      })
      .from(leadAssignmentRules)
      .leftJoin(users, eq(leadAssignmentRules.assignToUserId, users.id))
      .leftJoin(teams, eq(leadAssignmentRules.assignToTeamId, teams.id))
      .orderBy(leadAssignmentRules.priority, leadAssignmentRules.createdAt);

    return rules.map(rule => ({
      ...rule,
      assignedUser: rule.assignedUser?.id ? rule.assignedUser : undefined,
      assignedTeam: rule.assignedTeam?.id ? rule.assignedTeam : undefined,
    }));
  }

  async getAssignmentRule(id: number): Promise<LeadAssignmentRule | undefined> {
    const [rule] = await db
      .select()
      .from(leadAssignmentRules)
      .where(eq(leadAssignmentRules.id, id));
    
    return rule || undefined;
  }

  async createAssignmentRule(data: InsertLeadAssignmentRule & { conditions: any[] }): Promise<LeadAssignmentRule> {
    const { conditions, ...ruleData } = data;
    
    // Create the rule with conditions as JSON
    const [rule] = await db
      .insert(leadAssignmentRules)
      .values({
        ...ruleData,
        conditions: conditions,
      })
      .returning();

    return rule;
  }

  async updateAssignmentRule(id: number, data: UpdateLeadAssignmentRule): Promise<LeadAssignmentRule | undefined> {
    const [rule] = await db
      .update(leadAssignmentRules)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(leadAssignmentRules.id, id))
      .returning();

    return rule || undefined;
  }

  async deleteAssignmentRule(id: number): Promise<boolean> {
    const result = await db
      .delete(leadAssignmentRules)
      .where(eq(leadAssignmentRules.id, id));

    return (result.rowCount ?? 0) > 0;
  }

  // Assignment History
  async getAssignmentHistory(leadId?: number): Promise<LeadAssignmentHistory[]> {
    const query = db
      .select()
      .from(leadAssignmentHistory)
      .orderBy(desc(leadAssignmentHistory.createdAt));

    if (leadId) {
      query.where(eq(leadAssignmentHistory.leadId, leadId));
    }

    return await query;
  }

  // Get assignment history with user names for display
  async getAssignmentHistoryWithNames(leadId: number): Promise<any[]> {
    const history = await db
      .select({
        id: leadAssignmentHistory.id,
        leadId: leadAssignmentHistory.leadId,
        previousAssignedTo: leadAssignmentHistory.previousAssignedTo,
        newAssignedTo: leadAssignmentHistory.newAssignedTo,
        assignmentType: leadAssignmentHistory.assignmentType,
        reason: leadAssignmentHistory.reason,
        assignedBy: leadAssignmentHistory.assignedBy,
        createdAt: leadAssignmentHistory.createdAt,
        previousAssignedToName: sql<string>`COALESCE(CONCAT(prev_user.first_name, ' ', prev_user.last_name), prev_user.username)`,
        newAssignedToName: sql<string>`COALESCE(CONCAT(new_user.first_name, ' ', new_user.last_name), new_user.username)`,
        assignedByName: sql<string>`COALESCE(CONCAT(assigned_by_user.first_name, ' ', assigned_by_user.last_name), assigned_by_user.username)`,
      })
      .from(leadAssignmentHistory)
      .leftJoin(
        sql`${users} AS prev_user`, 
        sql`${leadAssignmentHistory.previousAssignedTo} = prev_user.id`
      )
      .leftJoin(
        sql`${users} AS new_user`, 
        sql`${leadAssignmentHistory.newAssignedTo} = new_user.id`
      )
      .leftJoin(
        sql`${users} AS assigned_by_user`, 
        sql`${leadAssignmentHistory.assignedBy} = assigned_by_user.id`
      )
      .where(eq(leadAssignmentHistory.leadId, leadId))
      .orderBy(desc(leadAssignmentHistory.createdAt));

    return history;
  }

  async createAssignmentHistory(data: InsertLeadAssignmentHistory): Promise<LeadAssignmentHistory> {
    const [history] = await db
      .insert(leadAssignmentHistory)
      .values(data)
      .returning();

    return history;
  }

  // User Assignment Capacity
  async getUserAssignmentCapacity(userId: number): Promise<UserAssignmentCapacity | undefined> {
    const [capacity] = await db
      .select()
      .from(userAssignmentCapacity)
      .where(eq(userAssignmentCapacity.userId, userId));

    return capacity || undefined;
  }

  async createOrUpdateUserCapacity(data: InsertUserAssignmentCapacity | (UpdateUserAssignmentCapacity & { userId: number })): Promise<UserAssignmentCapacity> {
    const existing = await this.getUserAssignmentCapacity(data.userId);

    if (existing) {
      const [updated] = await db
        .update(userAssignmentCapacity)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(userAssignmentCapacity.userId, data.userId))
        .returning();
      
      return updated;
    } else {
      const [created] = await db
        .insert(userAssignmentCapacity)
        .values(data as InsertUserAssignmentCapacity)
        .returning();
      
      return created;
    }
  }

  // Lead Assignment Logic
  async assignLead(leadId: number, assignToUserId?: number, ruleId?: number, assignedBy?: number, reason?: string): Promise<boolean> {
    try {
      // Get current lead assignment
      const [currentLead] = await db
        .select()
        .from(leads)
        .where(eq(leads.id, leadId));

      if (!currentLead) {
        return false;
      }

      const previousAssignedTo = currentLead.assignedTo;

      // Update lead assignment
      await db
        .update(leads)
        .set({
          assignedTo: assignToUserId,
          assignedAt: new Date(),
          assignedBy: assignedBy,
          assignmentRuleId: ruleId,
        })
        .where(eq(leads.id, leadId));

      // Create assignment history
      await this.createAssignmentHistory({
        leadId,
        previousAssignedTo,
        newAssignedTo: assignToUserId,
        assignmentRuleId: ruleId,
        assignmentType: ruleId ? "automatic" : "manual",
        reason,
        assignedBy,
      });

      // Update rule statistics if rule-based assignment
      if (ruleId) {
        await db
          .update(leadAssignmentRules)
          .set({
            leadsAssigned: sql`${leadAssignmentRules.leadsAssigned} + 1`,
            lastTriggered: new Date(),
          })
          .where(eq(leadAssignmentRules.id, ruleId));
      }

      // Update user capacity if assigned to user
      if (assignToUserId) {
        const capacity = await this.getUserAssignmentCapacity(assignToUserId);
        if (capacity) {
          await db
            .update(userAssignmentCapacity)
            .set({
              currentActiveLeads: sql`${userAssignmentCapacity.currentActiveLeads} + 1`,
            })
            .where(eq(userAssignmentCapacity.userId, assignToUserId));
        }

        // Decrease previous user's capacity if lead was reassigned
        if (previousAssignedTo && previousAssignedTo !== assignToUserId) {
          await db
            .update(userAssignmentCapacity)
            .set({
              currentActiveLeads: sql`GREATEST(${userAssignmentCapacity.currentActiveLeads} - 1, 0)`,
            })
            .where(eq(userAssignmentCapacity.userId, previousAssignedTo));
        }
      }

      return true;
    } catch (error) {
      console.error("Error assigning lead:", error);
      return false;
    }
  }

  // Rule Evaluation
  async evaluateRulesForLead(leadData: any): Promise<number | null> {
    // Get all active rules ordered by priority
    const activeRules = await db
      .select()
      .from(leadAssignmentRules)
      .where(eq(leadAssignmentRules.isActive, true))
      .orderBy(leadAssignmentRules.priority);

    for (const rule of activeRules) {
      const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];
      
      if (this.evaluateConditions(conditions, leadData)) {
        // Rule matches, increment rule matched counter
        await db
          .update(leadAssignmentRules)
          .set({
            rulesMatched: sql`${leadAssignmentRules.rulesMatched} + 1`,
          })
          .where(eq(leadAssignmentRules.id, rule.id));

        return rule.id;
      }
    }

    return null; // No matching rule
  }

  async getActiveRulesCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(leadAssignmentRules)
      .where(eq(leadAssignmentRules.isActive, true));
    
    return result[0]?.count || 0;
  }

  private evaluateConditions(conditions: any[], leadData: any): boolean {
    if (conditions.length === 0) return false;

    // For now, implement simple AND logic
    // TODO: Implement proper AND/OR group logic based on conditionGroup and logicalOperator
    return conditions.every(condition => {
      const fieldValue = leadData[condition.fieldName];
      const conditionValue = condition.value;

      switch (condition.operator) {
        case "equals":
          return fieldValue === conditionValue;
        case "not_equals":
          return fieldValue !== conditionValue;
        case "contains":
          return fieldValue && fieldValue.toString().toLowerCase().includes(conditionValue.toLowerCase());
        case "not_contains":
          return !fieldValue || !fieldValue.toString().toLowerCase().includes(conditionValue.toLowerCase());
        case "greater_than":
          return parseFloat(fieldValue) > parseFloat(conditionValue);
        case "less_than":
          return parseFloat(fieldValue) < parseFloat(conditionValue);
        case "greater_than_or_equal":
          return parseFloat(fieldValue) >= parseFloat(conditionValue);
        case "less_than_or_equal":
          return parseFloat(fieldValue) <= parseFloat(conditionValue);
        case "in":
          return condition.values && condition.values.includes(fieldValue);
        case "not_in":
          return !condition.values || !condition.values.includes(fieldValue);
        default:
          return false;
      }
    });
  }

  // Get assignment target based on rule
  async getAssignmentTarget(ruleId: number): Promise<{ userId?: number; teamId?: number } | null> {
    const rule = await this.getAssignmentRule(ruleId);
    if (!rule) return null;

    switch (rule.distributionType) {
      case "user":
        return { userId: rule.assignToUserId || undefined };
      case "team":
        return { teamId: rule.assignToTeamId || undefined };
      case "round_robin":
        // TODO: Implement round robin logic
        return null;
      default:
        return null;
    }
  }
}

export const leadAssignmentStorage = new LeadAssignmentStorage();