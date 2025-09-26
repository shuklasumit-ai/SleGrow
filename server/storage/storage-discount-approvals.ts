import { db } from "../db";
import { 
  discountBusinessCases,
  discountApprovals,
  discountApprovalMatrix,
  discountUsageLogs,
  users,
  quotes,
  accounts,
  leads,
  currencies
} from "@shared/schema";
import { eq, desc, and, or, isNull, sql, inArray, lt, gt } from "drizzle-orm";
import type { 
  InsertDiscountBusinessCase, 
  UpdateDiscountBusinessCase, 
  DiscountBusinessCase,
  InsertDiscountApproval,
  DiscountApproval
} from "@shared/schema";

export class DiscountApprovalStorage {
  
  // =================================
  // BUSINESS CASE MANAGEMENT
  // =================================
  
  async getBusinessCases(filters?: {
    status?: string;
    requestedBy?: number;
    currentApproverUserId?: number;
    priority?: string;
    dateFrom?: Date;
    dateTo?: Date;
    limit?: number;
  }) {
    try {
      let query = db
        .select({
          ...discountBusinessCases,
          requestedByName: users.username,
          requestedByEmail: users.email,
          currentApproverName: sql`approver_users.username`.as('current_approver_name'),
          nextApproverName: sql`next_approver_users.username`.as('next_approver_name'),
          currencySymbol: currencies.symbol,
          currencyCode: currencies.code,
          quoteNumber: quotes.quoteNumber,
          quoteTitle: quotes.title,
          accountName: accounts.name,
          leadName: leads.leadName,
        })
        .from(discountBusinessCases)
        .leftJoin(users, eq(discountBusinessCases.requestedBy, users.id))
        .leftJoin(
          sql`${users} as approver_users`,
          eq(discountBusinessCases.currentApproverUserId, sql`approver_users.id`)
        )
        .leftJoin(
          sql`${users} as next_approver_users`,
          eq(discountBusinessCases.nextApproverUserId, sql`next_approver_users.id`)
        )
        .leftJoin(currencies, eq(discountBusinessCases.currencyId, currencies.id))
        .leftJoin(quotes, eq(discountBusinessCases.quoteId, quotes.id))
        .leftJoin(accounts, eq(quotes.accountId, accounts.id))
        .leftJoin(leads, eq(quotes.leadId, leads.id));
      
      if (filters) {
        const conditions = [];
        
        if (filters.status) {
          conditions.push(eq(discountBusinessCases.status, filters.status));
        }
        if (filters.requestedBy) {
          conditions.push(eq(discountBusinessCases.requestedBy, filters.requestedBy));
        }
        if (filters.currentApproverUserId) {
          conditions.push(eq(discountBusinessCases.currentApproverUserId, filters.currentApproverUserId));
        }
        if (filters.priority) {
          conditions.push(eq(discountBusinessCases.priority, filters.priority));
        }
        if (filters.dateFrom) {
          conditions.push(sql`${discountBusinessCases.submittedAt} >= ${filters.dateFrom}`);
        }
        if (filters.dateTo) {
          conditions.push(sql`${discountBusinessCases.submittedAt} <= ${filters.dateTo}`);
        }
        
        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }
      }
      
      query = query.orderBy(
        sql`CASE 
          WHEN ${discountBusinessCases.priority} = 'urgent' THEN 1
          WHEN ${discountBusinessCases.priority} = 'high' THEN 2
          WHEN ${discountBusinessCases.priority} = 'normal' THEN 3
          WHEN ${discountBusinessCases.priority} = 'low' THEN 4
          ELSE 5
        END`,
        desc(discountBusinessCases.submittedAt)
      );
      
      if (filters?.limit) {
        query = query.limit(filters.limit);
      }
      
      const result = await query;
      return result;
    } catch (error) {
      console.error('Error fetching business cases:', error);
      return [];
    }
  }

  async getPendingApprovalsForUser(userId: number) {
    try {
      const result = await db
        .select({
          ...discountBusinessCases,
          requestedByName: users.username,
          requestedByEmail: users.email,
          currencySymbol: currencies.symbol,
          currencyCode: currencies.code,
          quoteNumber: quotes.quoteNumber,
          quoteTitle: quotes.title,
          accountName: accounts.name,
          leadName: leads.leadName,
        })
        .from(discountBusinessCases)
        .leftJoin(users, eq(discountBusinessCases.requestedBy, users.id))
        .leftJoin(currencies, eq(discountBusinessCases.currencyId, currencies.id))
        .leftJoin(quotes, eq(discountBusinessCases.quoteId, quotes.id))
        .leftJoin(accounts, eq(quotes.accountId, accounts.id))
        .leftJoin(leads, eq(quotes.leadId, leads.id))
        .where(
          and(
            eq(discountBusinessCases.currentApproverUserId, userId),
            eq(discountBusinessCases.status, 'pending_approval')
          )
        )
        .orderBy(desc(discountBusinessCases.createdAt));
      
      return result;
    } catch (error) {
      console.error('Error fetching pending approvals for user:', error);
      return [];
    }
  }

  async getBusinessCase(id: number) {
    try {
      const [result] = await db
        .select({
          ...discountBusinessCases,
          requestedByName: users.username,
          requestedByEmail: users.email,
          currentApproverName: sql`approver_users.username`.as('current_approver_name'),
          nextApproverName: sql`next_approver_users.username`.as('next_approver_name'),
          currencySymbol: currencies.symbol,
          currencyCode: currencies.code,
          quoteNumber: quotes.quoteNumber,
          quoteTitle: quotes.title,
          accountName: accounts.name,
          leadName: leads.leadName,
        })
        .from(discountBusinessCases)
        .leftJoin(users, eq(discountBusinessCases.requestedBy, users.id))
        .leftJoin(
          sql`${users} as approver_users`,
          eq(discountBusinessCases.currentApproverUserId, sql`approver_users.id`)
        )
        .leftJoin(
          sql`${users} as next_approver_users`,
          eq(discountBusinessCases.nextApproverUserId, sql`next_approver_users.id`)
        )
        .leftJoin(currencies, eq(discountBusinessCases.currencyId, currencies.id))
        .leftJoin(quotes, eq(discountBusinessCases.quoteId, quotes.id))
        .leftJoin(accounts, eq(quotes.accountId, accounts.id))
        .leftJoin(leads, eq(quotes.leadId, leads.id))
        .where(eq(discountBusinessCases.id, id));
      
      return result || null;
    } catch (error) {
      console.error('Error fetching business case:', error);
      return null;
    }
  }

  async createBusinessCase(data: InsertDiscountBusinessCase): Promise<DiscountBusinessCase> {
    try {
      // Determine approval matrix and set approver
      const approvalMatrix = await this.findApplicableApprovalMatrix({
        discountPercentage: parseFloat(data.requestedDiscountPercentage.toString()),
        orderAmount: data.currentQuoteAmount,
        currencyId: data.currencyId
      });
      
      // Calculate due date based on approval matrix
      const dueDate = approvalMatrix ? 
        new Date(Date.now() + (approvalMatrix.escalationTimeHours * 60 * 60 * 1000)) :
        new Date(Date.now() + (24 * 60 * 60 * 1000)); // Default 24 hours
      
      // Set initial approver
      const currentApproverUserId = approvalMatrix?.requiredApproverUserId;
      
      const [result] = await db
        .insert(discountBusinessCases)
        .values({
          ...data,
          approvalMatrixId: approvalMatrix?.id,
          currentApproverUserId,
          dueDate,
          submittedAt: sql`now()`,
        })
        .returning();
      
      return result;
    } catch (error) {
      console.error('Error creating business case:', error);
      throw error;
    }
  }

  async updateBusinessCase(id: number, data: UpdateDiscountBusinessCase): Promise<DiscountBusinessCase> {
    const [result] = await db
      .update(discountBusinessCases)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(eq(discountBusinessCases.id, id))
      .returning();
    
    return result;
  }

  async deleteBusinessCase(id: number): Promise<boolean> {
    const result = await db
      .delete(discountBusinessCases)
      .where(eq(discountBusinessCases.id, id));
    
    return result.rowCount > 0;
  }

  // =================================
  // APPROVAL WORKFLOW MANAGEMENT
  // =================================
  
  async getApprovals(businessCaseId: number) {
    try {
      const result = await db
        .select({
          ...discountApprovals,
          approverName: users.username,
          approverEmail: users.email,
          delegatedToName: sql`delegated_users.username`.as('delegated_to_name'),
        })
        .from(discountApprovals)
        .leftJoin(users, eq(discountApprovals.approverUserId, users.id))
        .leftJoin(
          sql`${users} as delegated_users`,
          eq(discountApprovals.delegatedToUserId, sql`delegated_users.id`)
        )
        .where(eq(discountApprovals.businessCaseId, businessCaseId))
        .orderBy(discountApprovals.approvalLevel, desc(discountApprovals.decidedAt));
      
      return result;
    } catch (error) {
      console.error('Error fetching approvals:', error);
      return [];
    }
  }

  async createApproval(data: InsertDiscountApproval): Promise<DiscountApproval> {
    try {
      const [result] = await db
        .insert(discountApprovals)
        .values({
          ...data,
          decidedAt: sql`now()`,
        })
        .returning();
      
      // Update business case status based on approval decision
      await this.updateBusinessCaseStatusFromApproval(data.businessCaseId, data.decision);
      
      return result;
    } catch (error) {
      console.error('Error creating approval:', error);
      throw error;
    }
  }

  async submitApprovalDecision(data: {
    businessCaseId: number;
    approverUserId: number;
    approverRole: string;
    decision: 'approved' | 'rejected' | 'delegated';
    comments?: string;
    conditionalApproval?: string;
    suggestedDiscountPercentage?: number;
    suggestedDiscountAmount?: number;
    delegatedToUserId?: number;
    delegationReason?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<DiscountApproval> {
    try {
      // Create approval record
      const approval = await this.createApproval({
        businessCaseId: data.businessCaseId,
        approverUserId: data.approverUserId,
        approverRole: data.approverRole,
        decision: data.decision,
        comments: data.comments,
        conditionalApproval: data.conditionalApproval,
        suggestedDiscountPercentage: data.suggestedDiscountPercentage 
          ? data.suggestedDiscountPercentage.toString() 
          : undefined,
        suggestedDiscountAmount: data.suggestedDiscountAmount,
        delegatedToUserId: data.delegatedToUserId,
        delegationReason: data.delegationReason,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      });
      
      // Update business case status and next approver if needed
      if (data.decision === 'approved') {
        await this.updateBusinessCase(data.businessCaseId, {
          status: 'approved',
          approvedAt: sql`now()`,
          currentApproverUserId: null,
          nextApproverUserId: null,
        });
      } else if (data.decision === 'rejected') {
        await this.updateBusinessCase(data.businessCaseId, {
          status: 'rejected',
          rejectedAt: sql`now()`,
          currentApproverUserId: null,
          nextApproverUserId: null,
        });
      } else if (data.decision === 'delegated' && data.delegatedToUserId) {
        await this.updateBusinessCase(data.businessCaseId, {
          currentApproverUserId: data.delegatedToUserId,
        });
      }
      
      return approval;
    } catch (error) {
      console.error('Error submitting approval decision:', error);
      throw error;
    }
  }

  // =================================
  // APPROVAL MATRIX HELPERS
  // =================================
  
  async findApplicableApprovalMatrix(criteria: {
    discountPercentage: number;
    orderAmount: number;
    currencyId: number;
  }) {
    try {
      const [result] = await db
        .select()
        .from(discountApprovalMatrix)
        .where(
          and(
            eq(discountApprovalMatrix.isActive, true),
            or(
              isNull(discountApprovalMatrix.currencyId),
              eq(discountApprovalMatrix.currencyId, criteria.currencyId)
            ),
            or(
              isNull(discountApprovalMatrix.minDiscountPercentage),
              sql`${discountApprovalMatrix.minDiscountPercentage} <= ${criteria.discountPercentage}`
            ),
            or(
              isNull(discountApprovalMatrix.maxDiscountPercentage),
              sql`${discountApprovalMatrix.maxDiscountPercentage} >= ${criteria.discountPercentage}`
            ),
            or(
              isNull(discountApprovalMatrix.minOrderAmount),
              sql`${discountApprovalMatrix.minOrderAmount} <= ${criteria.orderAmount}`
            ),
            or(
              isNull(discountApprovalMatrix.maxOrderAmount),
              sql`${discountApprovalMatrix.maxOrderAmount} >= ${criteria.orderAmount}`
            )
          )
        )
        .orderBy(discountApprovalMatrix.sortOrder)
        .limit(1);
      
      return result || null;
    } catch (error) {
      console.error('Error finding applicable approval matrix:', error);
      return null;
    }
  }

  async updateBusinessCaseStatusFromApproval(businessCaseId: number, decision: string) {
    try {
      let updateData: any = {};
      
      if (decision === 'approved') {
        updateData = {
          status: 'approved',
          approvedAt: sql`now()`,
        };
      } else if (decision === 'rejected') {
        updateData = {
          status: 'rejected',
          rejectedAt: sql`now()`,
        };
      }
      
      if (Object.keys(updateData).length > 0) {
        await this.updateBusinessCase(businessCaseId, updateData);
      }
    } catch (error) {
      console.error('Error updating business case status:', error);
    }
  }

  // =================================
  // BUSINESS CASE WORKFLOW HELPERS
  // =================================
  
  async getPendingApprovals(userId: number) {
    try {
      const result = await db
        .select({
          ...discountBusinessCases,
          requestedByName: users.username,
          currencySymbol: currencies.symbol,
          quoteNumber: quotes.quoteNumber,
          accountName: accounts.name,
        })
        .from(discountBusinessCases)
        .leftJoin(users, eq(discountBusinessCases.requestedBy, users.id))
        .leftJoin(currencies, eq(discountBusinessCases.currencyId, currencies.id))
        .leftJoin(quotes, eq(discountBusinessCases.quoteId, quotes.id))
        .leftJoin(accounts, eq(quotes.accountId, accounts.id))
        .where(
          and(
            eq(discountBusinessCases.status, 'pending'),
            eq(discountBusinessCases.currentApproverUserId, userId)
          )
        )
        .orderBy(
          sql`CASE 
            WHEN ${discountBusinessCases.priority} = 'urgent' THEN 1
            WHEN ${discountBusinessCases.priority} = 'high' THEN 2
            WHEN ${discountBusinessCases.priority} = 'normal' THEN 3
            WHEN ${discountBusinessCases.priority} = 'low' THEN 4
            ELSE 5
          END`,
          discountBusinessCases.dueDate
        );
      
      return result;
    } catch (error) {
      console.error('Error fetching pending approvals:', error);
      return [];
    }
  }

  async getOverdueApprovals() {
    try {
      const result = await db
        .select({
          ...discountBusinessCases,
          requestedByName: users.username,
          currentApproverName: sql`approver_users.username`.as('current_approver_name'),
          currencySymbol: currencies.symbol,
          quoteNumber: quotes.quoteNumber,
        })
        .from(discountBusinessCases)
        .leftJoin(users, eq(discountBusinessCases.requestedBy, users.id))
        .leftJoin(
          sql`${users} as approver_users`,
          eq(discountBusinessCases.currentApproverUserId, sql`approver_users.id`)
        )
        .leftJoin(currencies, eq(discountBusinessCases.currencyId, currencies.id))
        .leftJoin(quotes, eq(discountBusinessCases.quoteId, quotes.id))
        .where(
          and(
            eq(discountBusinessCases.status, 'pending'),
            lt(discountBusinessCases.dueDate, sql`now()`)
          )
        )
        .orderBy(discountBusinessCases.dueDate);
      
      return result;
    } catch (error) {
      console.error('Error fetching overdue approvals:', error);
      return [];
    }
  }

  async escalateOverdueApprovals() {
    try {
      const overdueApprovals = await this.getOverdueApprovals();
      const escalatedCases = [];
      
      for (const businessCase of overdueApprovals) {
        if (businessCase.approvalMatrixId) {
          // Get escalation approver from approval matrix
          const [matrix] = await db
            .select()
            .from(discountApprovalMatrix)
            .where(eq(discountApprovalMatrix.id, businessCase.approvalMatrixId));
          
          if (matrix?.escalationApproverUserId) {
            // Update current approver to escalation approver
            await this.updateBusinessCase(businessCase.id, {
              currentApproverUserId: matrix.escalationApproverUserId,
              priority: 'urgent', // Escalate priority
            });
            
            escalatedCases.push({
              businessCaseId: businessCase.id,
              originalApprover: businessCase.currentApproverUserId,
              escalatedTo: matrix.escalationApproverUserId,
            });
          }
        }
      }
      
      return escalatedCases;
    } catch (error) {
      console.error('Error escalating overdue approvals:', error);
      return [];
    }
  }

  // =================================
  // REPORTING AND ANALYTICS
  // =================================
  
  async getApprovalStatistics(filters?: {
    dateFrom?: Date;
    dateTo?: Date;
    userId?: number;
    status?: string;
  }) {
    try {
      let query = db
        .select({
          totalCases: sql<number>`count(*)`,
          approvedCases: sql<number>`count(case when status = 'approved' then 1 end)`,
          rejectedCases: sql<number>`count(case when status = 'rejected' then 1 end)`,
          pendingCases: sql<number>`count(case when status = 'pending' then 1 end)`,
          averageApprovalTime: sql<number>`avg(extract(epoch from (approved_at - submitted_at))/3600)`,
          totalDiscountAmount: sql<number>`sum(case when status = 'approved' then requested_discount_amount else 0 end)`,
        })
        .from(discountBusinessCases);
      
      if (filters) {
        const conditions = [];
        
        if (filters.dateFrom) {
          conditions.push(sql`${discountBusinessCases.submittedAt} >= ${filters.dateFrom}`);
        }
        if (filters.dateTo) {
          conditions.push(sql`${discountBusinessCases.submittedAt} <= ${filters.dateTo}`);
        }
        if (filters.userId) {
          conditions.push(eq(discountBusinessCases.requestedBy, filters.userId));
        }
        if (filters.status) {
          conditions.push(eq(discountBusinessCases.status, filters.status));
        }
        
        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }
      }
      
      const [result] = await query;
      return result || {
        totalCases: 0,
        approvedCases: 0,
        rejectedCases: 0,
        pendingCases: 0,
        averageApprovalTime: 0,
        totalDiscountAmount: 0,
      };
    } catch (error) {
      console.error('Error fetching approval statistics:', error);
      return {
        totalCases: 0,
        approvedCases: 0,
        rejectedCases: 0,
        pendingCases: 0,
        averageApprovalTime: 0,
        totalDiscountAmount: 0,
      };
    }
  }

  async getUserApprovalSummary(userId: number) {
    try {
      const [pendingCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(discountBusinessCases)
        .where(
          and(
            eq(discountBusinessCases.currentApproverUserId, userId),
            eq(discountBusinessCases.status, 'pending')
          )
        );
      
      const [overdueCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(discountBusinessCases)
        .where(
          and(
            eq(discountBusinessCases.currentApproverUserId, userId),
            eq(discountBusinessCases.status, 'pending'),
            lt(discountBusinessCases.dueDate, sql`now()`)
          )
        );
      
      const recentApprovals = await db
        .select({
          id: discountBusinessCases.id,
          requestedDiscountPercentage: discountBusinessCases.requestedDiscountPercentage,
          status: discountBusinessCases.status,
          submittedAt: discountBusinessCases.submittedAt,
          requestedByName: users.username,
        })
        .from(discountBusinessCases)
        .leftJoin(users, eq(discountBusinessCases.requestedBy, users.id))
        .where(eq(discountBusinessCases.currentApproverUserId, userId))
        .orderBy(desc(discountBusinessCases.submittedAt))
        .limit(5);
      
      return {
        pendingApprovals: pendingCount?.count || 0,
        overdueApprovals: overdueCount?.count || 0,
        recentApprovals,
      };
    } catch (error) {
      console.error('Error fetching user approval summary:', error);
      return {
        pendingApprovals: 0,
        overdueApprovals: 0,
        recentApprovals: [],
      };
    }
  }
}

export const discountApprovalStorage = new DiscountApprovalStorage();