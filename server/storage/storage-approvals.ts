import { eq, and, desc, asc, sql, inArray, isNull, or } from "drizzle-orm";
import { db } from "../db";
import {
  approvalTypes,
  approvalRules,
  approvalLevels,
  approvalRequests,
  approvalResponses,
  approvalConditionTypes,
  users,
  quotes,
  proposals,
  currencies,
  type InsertApprovalType,
  type InsertApprovalRule,
  type InsertApprovalLevel,
  type InsertApprovalRequest,
  type InsertApprovalResponse,
  type InsertApprovalConditionType,
  type ApprovalEvaluationResult
} from "../../shared/schema";

export class ApprovalStorage {
  // Approval Types Management
  async createApprovalType(data: InsertApprovalType) {
    const [result] = await db.insert(approvalTypes).values(data).returning();
    return result;
  }

  async getApprovalTypes() {
    return await db.select({
      id: approvalTypes.id,
      name: approvalTypes.name,
      displayName: approvalTypes.displayName,
      description: approvalTypes.description,
      entityType: approvalTypes.entityType,
      isActive: approvalTypes.isActive,
      createdAt: approvalTypes.createdAt,
      updatedAt: approvalTypes.updatedAt,
    }).from(approvalTypes).where(eq(approvalTypes.isActive, true));
  }

  async getApprovalTypeById(id: number) {
    const [result] = await db.select().from(approvalTypes).where(eq(approvalTypes.id, id));
    return result;
  }

  async getApprovalTypeByName(name: string) {
    const [result] = await db.select().from(approvalTypes).where(eq(approvalTypes.name, name));
    return result;
  }

  async updateApprovalType(id: number, data: Partial<InsertApprovalType>) {
    const [result] = await db.update(approvalTypes)
      .set(data)
      .where(eq(approvalTypes.id, id))
      .returning();
    return result;
  }

  async deleteApprovalType(id: number) {
    await db.delete(approvalTypes).where(eq(approvalTypes.id, id));
    return { success: true };
  }

  // Approval Rules Management
  async createApprovalRule(data: InsertApprovalRule) {
    const [result] = await db.insert(approvalRules).values(data).returning();
    return result;
  }

  async getApprovalRules(approvalTypeId?: number) {
    try {
      // Explicitly select the columns to avoid any schema mismatches
      const allRules = await db.select({
        id: approvalRules.id,
        approvalTypeId: approvalRules.approvalTypeId,
        ruleName: approvalRules.ruleName,
        description: approvalRules.description,
        conditions: approvalRules.conditions,
        requiresApproval: approvalRules.requiresApproval,
        numberOfLevels: approvalRules.numberOfLevels,
        escalationTimeHours: approvalRules.escalationTimeHours,
        priority: approvalRules.priority,
        isActive: approvalRules.isActive,
        createdBy: approvalRules.createdBy,
        createdAt: approvalRules.createdAt,
        updatedAt: approvalRules.updatedAt,
      }).from(approvalRules);
      
      // Filter in JavaScript completely to avoid any Drizzle where clause issues
      let filteredRules = allRules.filter(rule => rule.isActive === true);
      
      if (approvalTypeId) {
        filteredRules = filteredRules.filter(rule => rule.approvalTypeId === approvalTypeId);
      }
      
      // Sort by priority descending, then by id ascending
      filteredRules.sort((a, b) => {
        if (b.priority !== a.priority) {
          return b.priority - a.priority;
        }
        return a.id - b.id;
      });

      // Get approval types and levels separately 
      const types = await db.select().from(approvalTypes);
      
      // Get all approval levels for all rules in one query
      const allLevels = await db.select({
        id: approvalLevels.id,
        ruleId: approvalLevels.ruleId,
        level: approvalLevels.level,
        approverType: approvalLevels.approverType,
        approverUserId: approvalLevels.approverUserId,
        approverRoleId: approvalLevels.approverRoleId,
        approverTeamId: approvalLevels.approverTeamId,
        requiresAllApprovers: approvalLevels.requiresAllApprovers,
        escalationTimeHours: approvalLevels.escalationTimeHours,
      }).from(approvalLevels)
        .orderBy(asc(approvalLevels.ruleId), asc(approvalLevels.level));
      
      // Map the results properly
      return filteredRules.map(rule => {
        const type = types.find(t => t.id === rule.approvalTypeId);
        const ruleLevels = allLevels.filter(level => level.ruleId === rule.id);
        
        return {
          ...rule,
          name: rule.ruleName,
          approvalTypeName: type?.name || '',
          approvalTypeDisplayName: type?.displayName || type?.name || '',
          approvalLevels: ruleLevels,
        };
      });
    } catch (error) {
      console.error('Error fetching approval rules:', error);
      throw error;
    }
  }

  async getApprovalRuleById(id: number) {
    const [result] = await db.select().from(approvalRules).where(eq(approvalRules.id, id));
    return result;
  }

  async updateApprovalRule(id: number, data: Partial<InsertApprovalRule>) {
    const updateData = {
      ...data,
      updatedAt: new Date() // Ensure updatedAt is set to current timestamp
    };
    const [result] = await db.update(approvalRules)
      .set(updateData)
      .where(eq(approvalRules.id, id))
      .returning();
    return result;
  }

  async deleteApprovalRule(id: number) {
    // First delete all associated levels
    await db.delete(approvalLevels).where(eq(approvalLevels.ruleId, id));
    // Then delete the rule
    await db.delete(approvalRules).where(eq(approvalRules.id, id));
    return { success: true };
  }

  async getApprovalLevelsByRuleId(ruleId: number) {
    return await db.select().from(approvalLevels)
      .where(eq(approvalLevels.ruleId, ruleId))
      .orderBy(asc(approvalLevels.level));
  }

  // Approval Levels Management
  async createApprovalLevel(data: InsertApprovalLevel) {
    const [result] = await db.insert(approvalLevels).values(data).returning();
    return result;
  }

  async deleteApprovalLevel(id: number) {
    await db.delete(approvalLevels).where(eq(approvalLevels.id, id));
    return { success: true };
  }

  async getApprovalLevels(ruleId: number) {
    return await db.select().from(approvalLevels)
      .where(eq(approvalLevels.ruleId, ruleId))
      .orderBy(asc(approvalLevels.level));
  }

  // Approval Requests Management
  async createApprovalRequest(data: InsertApprovalRequest) {
    const [result] = await db.insert(approvalRequests).values(data).returning();
    return result;
  }

  async getApprovalRequests(approvalTypeId?: number, entityType?: string) {
    let query = db.select({
      id: approvalRequests.id,
      approvalTypeId: approvalRequests.approvalTypeId,
      ruleId: approvalRequests.ruleId,
      entityType: approvalRequests.entityType,
      entityId: approvalRequests.entityId,
      requestTitle: approvalRequests.requestTitle,
      requestDescription: approvalRequests.requestDescription,
      businessJustification: approvalRequests.businessJustification,
      requestedBy: approvalRequests.requestedBy,
      status: approvalRequests.status,
      currentLevel: approvalRequests.currentLevel,
      totalLevels: approvalRequests.totalLevels,
      submittedAt: approvalRequests.submittedAt,
      dueDate: approvalRequests.dueDate,
      finalDecision: approvalRequests.finalDecision,
      finalDecisionBy: approvalRequests.finalDecisionBy,
      finalDecisionAt: approvalRequests.finalDecisionAt,
      finalDecisionComments: approvalRequests.finalDecisionComments,
      completedAt: approvalRequests.completedAt,
      createdAt: approvalRequests.createdAt,
      updatedAt: approvalRequests.updatedAt,
      requestedByName: users.username,
    }).from(approvalRequests)
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id));

    const conditions = [];
    if (approvalTypeId) {
      conditions.push(eq(approvalRequests.approvalTypeId, approvalTypeId));
    }
    if (entityType) {
      conditions.push(eq(approvalRequests.entityType, entityType));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    return await query.orderBy(desc(approvalRequests.submittedAt));
  }

  async getApprovalRequestById(id: number) {
    const [result] = await db.select({
      id: approvalRequests.id,
      approvalTypeId: approvalRequests.approvalTypeId,
      ruleId: approvalRequests.ruleId,
      entityType: approvalRequests.entityType,
      entityId: approvalRequests.entityId,
      requestTitle: approvalRequests.requestTitle,
      requestDescription: approvalRequests.requestDescription,
      businessJustification: approvalRequests.businessJustification,
      requestedBy: approvalRequests.requestedBy,
      status: approvalRequests.status,
      currentLevel: approvalRequests.currentLevel,
      totalLevels: approvalRequests.totalLevels,
      submittedAt: approvalRequests.submittedAt,
      dueDate: approvalRequests.dueDate,
      finalDecision: approvalRequests.finalDecision,
      finalDecisionBy: approvalRequests.finalDecisionBy,
      finalDecisionAt: approvalRequests.finalDecisionAt,
      finalDecisionComments: approvalRequests.finalDecisionComments,
      completedAt: approvalRequests.completedAt,
      createdAt: approvalRequests.createdAt,
      updatedAt: approvalRequests.updatedAt,
      requestedByName: users.username,
    }).from(approvalRequests)
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id))
      .where(eq(approvalRequests.id, id));
    return result;
  }

  async getPendingApprovalsForUser(userId: number, entityType?: string) {
    // Get pending approvals where the user is an approver at the current level
    let conditions = [
      eq(approvalRequests.status, 'pending'),
      eq(approvalLevels.approverUserId, userId)
    ];

    if (entityType) {
      conditions.push(eq(approvalRequests.entityType, entityType));
    }

    const query = db.select({
      request: {
        id: approvalRequests.id,
        approvalTypeId: approvalRequests.approvalTypeId,
        ruleId: approvalRequests.ruleId,
        entityType: approvalRequests.entityType,
        entityId: approvalRequests.entityId,
        requestTitle: approvalRequests.requestTitle,
        requestDescription: approvalRequests.requestDescription,
        businessJustification: approvalRequests.businessJustification,
        requestedBy: approvalRequests.requestedBy,
        status: approvalRequests.status,
        currentLevel: approvalRequests.currentLevel,
        totalLevels: approvalRequests.totalLevels,
        submittedAt: approvalRequests.submittedAt,
        dueDate: approvalRequests.dueDate,
      },
      requestedByName: users.username,
      level: {
        id: approvalLevels.id,
        ruleId: approvalLevels.ruleId,
        level: approvalLevels.level,
        approverType: approvalLevels.approverType,
        approverUserId: approvalLevels.approverUserId,
      },
    }).from(approvalRequests)
      .innerJoin(approvalLevels, and(
        eq(approvalLevels.ruleId, approvalRequests.ruleId),
        eq(approvalLevels.level, approvalRequests.currentLevel)
      ))
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id))
      .where(and(...conditions));

    return await query.orderBy(desc(approvalRequests.submittedAt));
  }

  // Quote-specific approval methods
  async getQuoteApprovalRequests() {
    return await db.select({
      id: approvalRequests.id,
      approvalTypeId: approvalRequests.approvalTypeId,
      ruleId: approvalRequests.ruleId,
      entityType: approvalRequests.entityType,
      entityId: approvalRequests.entityId,
      requestTitle: approvalRequests.requestTitle,
      requestDescription: approvalRequests.requestDescription,
      businessJustification: approvalRequests.businessJustification,
      requestedBy: approvalRequests.requestedBy,
      status: approvalRequests.status,
      currentLevel: approvalRequests.currentLevel,
      totalLevels: approvalRequests.totalLevels,
      submittedAt: approvalRequests.submittedAt,
      dueDate: approvalRequests.dueDate,
      requestedByName: users.username,
      quote: {
        name: quotes.name,
        totalAmount: quotes.totalAmount,
        accountName: sql<string>`quotes.account_name`.as('account_name'),
        contactName: sql<string>`quotes.contact_name`.as('contact_name'),
      },
      currency: {
        code: currencies.code,
        symbol: currencies.symbol,
      }
    }).from(approvalRequests)
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id))
      .leftJoin(quotes, eq(approvalRequests.entityId, quotes.id))
      .leftJoin(currencies, eq(quotes.currencyId, currencies.id))
      .where(eq(approvalRequests.entityType, 'quote'))
      .orderBy(desc(approvalRequests.submittedAt));
  }

  async getPendingQuoteApprovalsForUser(userId: number) {
    const pendingApprovals = await this.getPendingApprovalsForUser(userId, 'quote');
    
    // Enhance with quote-specific data
    const approvalIds = pendingApprovals.map(p => p.request.id);
    if (approvalIds.length === 0) return [];

    return await db.select({
      id: approvalRequests.id,
      quoteId: approvalRequests.entityId,
      quoteName: quotes.name,
      quoteAmount: sql<number>`COALESCE(quotes.total_amount, 0)`.as('quote_amount'),
      currencyId: sql<number>`COALESCE(quotes.currency_id, 1)`.as('currency_id'),
      requestTitle: approvalRequests.requestTitle,
      requestDescription: approvalRequests.requestDescription,
      businessJustification: approvalRequests.businessJustification,
      requestedBy: approvalRequests.requestedBy,
      requestedByName: users.username,
      status: approvalRequests.status,
      currentLevel: approvalRequests.currentLevel,
      totalLevels: approvalRequests.totalLevels,
      submittedAt: approvalRequests.submittedAt,
      dueDate: approvalRequests.dueDate,
      currency: {
        code: currencies.code,
        symbol: currencies.symbol,
      },
      quote: {
        name: quotes.name,
        totalAmount: quotes.totalAmount,
        accountName: sql<string>`quotes.account_name`.as('account_name'),
        contactName: sql<string>`quotes.contact_name`.as('contact_name'),
      },
    }).from(approvalRequests)
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id))
      .leftJoin(quotes, eq(approvalRequests.entityId, quotes.id))
      .leftJoin(currencies, eq(quotes.currencyId, currencies.id))
      .where(inArray(approvalRequests.id, approvalIds));
  }

  // Proposal-specific approval methods
  async getProposalApprovalRequests() {
    return await db.select({
      id: approvalRequests.id,
      approvalTypeId: approvalRequests.approvalTypeId,
      ruleId: approvalRequests.ruleId,
      entityType: approvalRequests.entityType,
      entityId: approvalRequests.entityId,
      requestTitle: approvalRequests.requestTitle,
      requestDescription: approvalRequests.requestDescription,
      businessJustification: approvalRequests.businessJustification,
      requestedBy: approvalRequests.requestedBy,
      status: approvalRequests.status,
      currentLevel: approvalRequests.currentLevel,
      totalLevels: approvalRequests.totalLevels,
      submittedAt: approvalRequests.submittedAt,
      dueDate: approvalRequests.dueDate,
      finalDecision: approvalRequests.finalDecision,
      finalDecisionBy: approvalRequests.finalDecisionBy,
      finalDecisionAt: approvalRequests.finalDecisionAt,
      finalDecisionComments: approvalRequests.finalDecisionComments,
      completedAt: approvalRequests.completedAt,
      createdAt: approvalRequests.createdAt,
      updatedAt: approvalRequests.updatedAt,
      requestedByName: users.username,
      proposal: {
        name: proposals.name,
        totalAmount: sql<number>`0`.as('total_amount'), // Proposals don't have direct amount
        accountName: sql<string>`proposals.account_name`.as('account_name'),
        contactName: sql<string>`proposals.contact_name`.as('contact_name'),
        type: sql<string>`'proposal'`.as('type'),
      },
      currency: {
        code: currencies.code,
        symbol: currencies.symbol,
      }
    }).from(approvalRequests)
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id))
      .leftJoin(proposals, eq(approvalRequests.entityId, proposals.id))
      .leftJoin(currencies, sql`currencies.id = 1`) // Default currency since proposals don't have currency
      .where(eq(approvalRequests.entityType, 'proposal'))
      .orderBy(desc(approvalRequests.submittedAt));
  }

  async getPendingProposalApprovalsForUser(userId: number) {
    const pendingApprovals = await this.getPendingApprovalsForUser(userId, 'proposal');
    
    // Enhance with proposal-specific data
    const approvalIds = pendingApprovals.map(p => p.request.id);
    if (approvalIds.length === 0) return [];

    return await db.select({
      id: approvalRequests.id,
      proposalId: approvalRequests.entityId,
      proposalName: proposals.name,
      proposalAmount: sql<number>`0`.as('proposal_amount'), // Proposals don't have direct amount
      currencyId: sql<number>`1`.as('currency_id'), // Default currency
      requestTitle: approvalRequests.requestTitle,
      requestDescription: approvalRequests.requestDescription,
      businessJustification: approvalRequests.businessJustification,
      requestedBy: approvalRequests.requestedBy,
      requestedByName: users.username,
      status: approvalRequests.status,
      currentLevel: approvalRequests.currentLevel,
      totalLevels: approvalRequests.totalLevels,
      submittedAt: approvalRequests.submittedAt,
      dueDate: approvalRequests.dueDate,
      currency: {
        code: currencies.code,
        symbol: currencies.symbol,
      },
      proposal: {
        name: proposals.name,
        totalAmount: sql<number>`0`.as('total_amount'),
        accountName: sql<string>`proposals.account_name`.as('account_name'),
        contactName: sql<string>`proposals.contact_name`.as('contact_name'),
        type: sql<string>`'proposal'`.as('type'),
      },
    }).from(approvalRequests)
      .leftJoin(users, eq(approvalRequests.requestedBy, users.id))
      .leftJoin(proposals, eq(approvalRequests.entityId, proposals.id))
      .leftJoin(currencies, sql`currencies.id = 1`)
      .where(inArray(approvalRequests.id, approvalIds));
  }

  // Approval Responses Management
  async createApprovalResponse(data: InsertApprovalResponse) {
    const [result] = await db.insert(approvalResponses).values(data).returning();
    return result;
  }

  async getApprovalResponses(requestId: number) {
    return await db.select({
      id: approvalResponses.id,
      requestId: approvalResponses.requestId,
      levelId: approvalResponses.levelId,
      approverId: approvalResponses.approverId,
      approverLevel: approvalResponses.approverLevel,
      decision: approvalResponses.decision,
      comments: approvalResponses.comments,
      decidedAt: approvalResponses.decidedAt,
      createdAt: approvalResponses.createdAt,
      updatedAt: approvalResponses.updatedAt,
      approverName: users.username,
    }).from(approvalResponses)
      .leftJoin(users, eq(approvalResponses.approverId, users.id))
      .where(eq(approvalResponses.requestId, requestId))
      .orderBy(asc(approvalResponses.approverLevel), desc(approvalResponses.createdAt));
  }

  async respondToApprovalRequest(requestId: number, approverId: number, decision: 'approved' | 'rejected', comments?: string) {
    // Get the current approval request
    const request = await this.getApprovalRequestById(requestId);
    if (!request) throw new Error('Approval request not found');

    // Get the current level configuration
    const [level] = await db.select().from(approvalLevels)
      .where(and(
        eq(approvalLevels.ruleId, request.ruleId!),
        eq(approvalLevels.level, request.currentLevel)
      ));

    if (!level) throw new Error('Approval level configuration not found');

    // Create the approval response
    const response = await this.createApprovalResponse({
      requestId,
      levelId: level.id,
      approverId,
      approverLevel: request.currentLevel,
      decision,
      comments,
      decidedAt: new Date(),
    });

    // Update the approval request based on the decision
    if (decision === 'rejected') {
      await db.update(approvalRequests)
        .set({
          status: 'rejected',
          finalDecision: 'rejected',
          finalDecisionBy: approverId,
          finalDecisionAt: new Date(),
          finalDecisionComments: comments,
          completedAt: new Date(),
        })
        .where(eq(approvalRequests.id, requestId));
    } else if (decision === 'approved') {
      // Check if this was the final level
      if (request.currentLevel >= request.totalLevels) {
        await db.update(approvalRequests)
          .set({
            status: 'approved',
            finalDecision: 'approved',
            finalDecisionBy: approverId,
            finalDecisionAt: new Date(),
            finalDecisionComments: comments,
            completedAt: new Date(),
          })
          .where(eq(approvalRequests.id, requestId));
      } else {
        // Move to next level
        await db.update(approvalRequests)
          .set({
            currentLevel: request.currentLevel + 1,
          })
          .where(eq(approvalRequests.id, requestId));
      }
    }

    return response;
  }

  // Approval Rules Evaluation
  async evaluateApprovalRules(approvalTypeId: number, entityData: any): Promise<ApprovalEvaluationResult> {
    const rules = await this.getApprovalRules(approvalTypeId);
    const matchedRules = [];
    
    for (const rule of rules) {
      if (this.evaluateConditions(rule.conditions as any, entityData)) {
        matchedRules.push(rule);
        
        // Return first matching rule (highest priority)
        const levels = await this.getApprovalLevels(rule.id);
        
        return {
          requiresApproval: rule.requiresApproval,
          matchedRules: [rule],
          totalLevels: rule.numberOfLevels,
          approvers: levels.map(level => ({
            level: level.level,
            approverType: level.approverType,
            approverIds: level.approverUserId ? [level.approverUserId] : [],
            requiresAll: level.requiresAllApprovers,
          })),
          estimatedDuration: rule.escalationTimeHours * rule.numberOfLevels,
        };
      }
    }

    return {
      requiresApproval: false,
      matchedRules: [],
      totalLevels: 0,
      approvers: [],
      estimatedDuration: 0,
    };
  }

  private evaluateConditions(conditions: any, entityData: any): boolean {
    if (!conditions || typeof conditions !== 'object') return true;

    for (const [field, condition] of Object.entries(conditions)) {
      const fieldValue = entityData[field];
      const conditionObj = condition as any;

      if (!this.evaluateCondition(fieldValue, conditionObj)) {
        return false;
      }
    }

    return true;
  }

  private evaluateCondition(value: any, condition: { operator: string; value: any }): boolean {
    const { operator, value: conditionValue } = condition;

    switch (operator) {
      case '>':
        return Number(value) > Number(conditionValue);
      case '>=':
        return Number(value) >= Number(conditionValue);
      case '<':
        return Number(value) < Number(conditionValue);
      case '<=':
        return Number(value) <= Number(conditionValue);
      case '=':
      case '==':
        return value == conditionValue;
      case '!=':
        return value != conditionValue;
      case 'in':
        return Array.isArray(conditionValue) && conditionValue.includes(value);
      case 'not_in':
        return Array.isArray(conditionValue) && !conditionValue.includes(value);
      default:
        return true;
    }
  }

  // Condition Types Management
  async getConditionTypes(approvalTypeId: number) {
    return await db.select().from(approvalConditionTypes)
      .where(and(
        eq(approvalConditionTypes.approvalTypeId, approvalTypeId),
        eq(approvalConditionTypes.isActive, true)
      ));
  }

  async createConditionType(data: InsertApprovalConditionType) {
    const [result] = await db.insert(approvalConditionTypes).values(data).returning();
    return result;
  }
}