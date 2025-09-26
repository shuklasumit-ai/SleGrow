import { db } from "../db";
import { 
  discountPermissions,
  discountApprovalMatrix,
  discountBusinessCases,
  discountApprovals,
  discountUsageLogs,
  users,
  roles,
  departments,
  currencies,
  quotes
} from "@shared/schema";
import { eq, desc, and, or, isNull, sql, inArray } from "drizzle-orm";
import type { 
  InsertDiscountPermission, 
  UpdateDiscountPermission, 
  DiscountPermission,
  InsertDiscountApprovalMatrix,
  UpdateDiscountApprovalMatrix,
  DiscountApprovalMatrix,
  DiscountValidationResult,
  DiscountPermissionContext
} from "@shared/schema";

export class DiscountManagementStorage {
  
  // =================================
  // DISCOUNT PERMISSIONS MANAGEMENT
  // =================================
  
  async getDiscountPermissions(filters?: {
    permissionType?: string;
    roleId?: number;
    userId?: number;
    teamId?: number;
    isActive?: boolean;
  }) {
    try {
      let query = db
        .select({
          ...discountPermissions,
          roleName: roles.displayName,
          roleDisplayName: roles.displayName,
          userName: users.username,
          userFirstName: users.firstName,
          userLastName: users.lastName,
          userEmail: users.email,
          teamName: departments.name,
          currencySymbol: currencies.symbol,
          currencyCode: currencies.code,
        })
        .from(discountPermissions)
        .leftJoin(roles, eq(discountPermissions.roleId, roles.id))
        .leftJoin(users, eq(discountPermissions.userId, users.id))
        .leftJoin(departments, eq(discountPermissions.teamId, departments.id))
        .leftJoin(currencies, eq(discountPermissions.currencyId, currencies.id));
      
      if (filters) {
        const conditions = [];
        
        if (filters.permissionType) {
          conditions.push(eq(discountPermissions.permissionType, filters.permissionType));
        }
        if (filters.roleId) {
          conditions.push(eq(discountPermissions.roleId, filters.roleId));
        }
        if (filters.userId) {
          conditions.push(eq(discountPermissions.userId, filters.userId));
        }
        if (filters.teamId) {
          conditions.push(eq(discountPermissions.teamId, filters.teamId));
        }
        if (filters.isActive !== undefined) {
          conditions.push(eq(discountPermissions.isActive, filters.isActive));
        }
        
        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }
      }
      
      const result = await query.orderBy(
        discountPermissions.permissionType,
        desc(discountPermissions.maxDiscountPercentage)
      );
      
      // Add entityName field based on permission type
      const enrichedResult = result.map(permission => ({
        ...permission,
        entityName: permission.permissionType === 'role' 
          ? permission.roleDisplayName || permission.roleName || 'Unknown Role'
          : permission.permissionType === 'user'
          ? (permission.userFirstName && permission.userLastName 
              ? `${permission.userFirstName} ${permission.userLastName}`
              : permission.userName || permission.userEmail || 'Unknown User')
          : permission.permissionType === 'team'
          ? permission.teamName || 'Unknown Team'
          : 'Unknown Entity'
      }));
      
      return enrichedResult;
    } catch (error) {
      console.error('Error fetching discount permissions:', error);
      return [];
    }
  }

  async createDiscountPermission(data: InsertDiscountPermission): Promise<DiscountPermission> {
    const [result] = await db
      .insert(discountPermissions)
      .values(data)
      .returning();
    
    return result;
  }

  async updateDiscountPermission(id: number, data: UpdateDiscountPermission): Promise<DiscountPermission> {
    const [result] = await db
      .update(discountPermissions)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(eq(discountPermissions.id, id))
      .returning();
    
    return result;
  }

  async deleteDiscountPermission(id: number): Promise<boolean> {
    const result = await db
      .delete(discountPermissions)
      .where(eq(discountPermissions.id, id));
    
    return result.rowCount > 0;
  }

  // =================================
  // DISCOUNT VALIDATION LOGIC
  // =================================
  
  async validateDiscountRequest(context: DiscountPermissionContext): Promise<DiscountValidationResult> {
    try {
      // Get user's effective discount permissions (hierarchical: user > team > role)
      const permissions = await this.getUserEffectiveDiscountPermissions(
        context.userId, 
        context.userRole, 
        context.teamId
      );
      
      if (!permissions || permissions.length === 0) {
        return {
          isValid: false,
          maxAllowedPercentage: 0,
          requiresApproval: true,
          permissionSource: 'none',
          message: 'No discount permissions found for user',
          businessCaseRequired: true
        };
      }
      
      // Find the highest applicable permission
      const maxPermission = permissions.reduce((max, current) => {
        const currentMaxPercentage = parseFloat(current.maxDiscountPercentage.toString());
        const maxPercentage = parseFloat(max.maxDiscountPercentage.toString());
        return currentMaxPercentage > maxPercentage ? current : max;
      });
      
      const maxAllowedPercentage = parseFloat(maxPermission.maxDiscountPercentage.toString());
      const maxAllowedAmount = maxPermission.maxDiscountAmount;
      const requiresApprovalAbove = maxPermission.requiresApprovalAbove ? 
        parseFloat(maxPermission.requiresApprovalAbove.toString()) : null;
      
      // Check if requested discount is within limits
      const isWithinPercentageLimit = context.requestedDiscountPercentage <= maxAllowedPercentage;
      const isWithinAmountLimit = !maxAllowedAmount || !context.requestedDiscountAmount || 
        context.requestedDiscountAmount <= maxAllowedAmount;
      
      // Check if approval is required
      const requiresApproval = requiresApprovalAbove !== null && 
        context.requestedDiscountPercentage > requiresApprovalAbove;
      
      // Determine if business case is required
      const businessCaseRequired = !isWithinPercentageLimit || !isWithinAmountLimit || requiresApproval;
      
      return {
        isValid: isWithinPercentageLimit && isWithinAmountLimit,
        maxAllowedPercentage,
        maxAllowedAmount,
        requiresApproval,
        permissionSource: maxPermission.permissionType as 'role' | 'user' | 'team',
        message: isWithinPercentageLimit && isWithinAmountLimit ? 
          'Discount is within authorized limits' : 
          `Requested discount exceeds limit of ${maxAllowedPercentage}%`,
        businessCaseRequired
      };
    } catch (error) {
      console.error('Error validating discount request:', error);
      return {
        isValid: false,
        maxAllowedPercentage: 0,
        requiresApproval: true,
        permissionSource: 'none',
        message: 'Error validating discount permissions',
        businessCaseRequired: true
      };
    }
  }

  async getUserEffectiveDiscountPermissions(userId: number, userRole: string, teamId?: number) {
    try {
      // Build conditions for hierarchical permission lookup
      const conditions = [
        // User-specific permissions (highest priority)
        and(
          eq(discountPermissions.permissionType, 'user'),
          eq(discountPermissions.userId, userId)
        ),
        // Team-specific permissions (medium priority)  
        ...(teamId ? [
          and(
            eq(discountPermissions.permissionType, 'team'),
            eq(discountPermissions.teamId, teamId)
          )
        ] : []),
        // Role-based permissions (lowest priority)
        and(
          eq(discountPermissions.permissionType, 'role'),
          eq(roles.name, userRole)
        )
      ];
      
      const result = await db
        .select({
          ...discountPermissions,
          roleName: roles.name,
        })
        .from(discountPermissions)
        .leftJoin(roles, eq(discountPermissions.roleId, roles.id))
        .where(
          and(
            or(...conditions),
            eq(discountPermissions.isActive, true),
            or(
              isNull(discountPermissions.effectiveUntil),
              sql`${discountPermissions.effectiveUntil} > now()`
            )
          )
        )
        .orderBy(
          // Order by priority: user > team > role
          sql`CASE 
            WHEN ${discountPermissions.permissionType} = 'user' THEN 1
            WHEN ${discountPermissions.permissionType} = 'team' THEN 2  
            WHEN ${discountPermissions.permissionType} = 'role' THEN 3
            ELSE 4
          END`,
          desc(discountPermissions.maxDiscountPercentage)
        );
      
      return result;
    } catch (error) {
      console.error('Error fetching user effective discount permissions:', error);
      return [];
    }
  }

  // =================================
  // APPROVAL MATRIX MANAGEMENT
  // =================================
  
  async getApprovalMatrix(filters?: {
    isActive?: boolean;
    discountPercentage?: number;
    orderAmount?: number;
    currencyId?: number;
  }) {
    try {
      let query = db
        .select({
          ...discountApprovalMatrix,
          currencySymbol: currencies.symbol,
          currencyCode: currencies.code,
          requiredApproverName: users.username,
          escalationApproverName: sql`escalation_users.username`.as('escalation_approver_name'),
        })
        .from(discountApprovalMatrix)
        .leftJoin(currencies, eq(discountApprovalMatrix.currencyId, currencies.id))
        .leftJoin(users, eq(discountApprovalMatrix.requiredApproverUserId, users.id))
        .leftJoin(
          sql`${users} as escalation_users`,
          eq(discountApprovalMatrix.escalationApproverUserId, sql`escalation_users.id`)
        );
      
      if (filters) {
        const conditions = [];
        
        if (filters.isActive !== undefined) {
          conditions.push(eq(discountApprovalMatrix.isActive, filters.isActive));
        }
        
        if (filters.discountPercentage) {
          conditions.push(
            and(
              or(
                isNull(discountApprovalMatrix.minDiscountPercentage),
                sql`${discountApprovalMatrix.minDiscountPercentage} <= ${filters.discountPercentage}`
              ),
              or(
                isNull(discountApprovalMatrix.maxDiscountPercentage),
                sql`${discountApprovalMatrix.maxDiscountPercentage} >= ${filters.discountPercentage}`
              )
            )
          );
        }
        
        if (filters.orderAmount && filters.currencyId) {
          conditions.push(
            and(
              or(
                isNull(discountApprovalMatrix.currencyId),
                eq(discountApprovalMatrix.currencyId, filters.currencyId)
              ),
              or(
                isNull(discountApprovalMatrix.minOrderAmount),
                sql`${discountApprovalMatrix.minOrderAmount} <= ${filters.orderAmount}`
              ),
              or(
                isNull(discountApprovalMatrix.maxOrderAmount),
                sql`${discountApprovalMatrix.maxOrderAmount} >= ${filters.orderAmount}`
              )
            )
          );
        }
        
        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }
      }
      
      const result = await query.orderBy(discountApprovalMatrix.sortOrder);
      
      return result;
    } catch (error) {
      console.error('Error fetching approval matrix:', error);
      return [];
    }
  }

  async createApprovalMatrix(data: InsertDiscountApprovalMatrix): Promise<DiscountApprovalMatrix> {
    const [result] = await db
      .insert(discountApprovalMatrix)
      .values(data)
      .returning();
    
    return result;
  }

  async updateApprovalMatrix(id: number, data: UpdateDiscountApprovalMatrix): Promise<DiscountApprovalMatrix> {
    const [result] = await db
      .update(discountApprovalMatrix)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(eq(discountApprovalMatrix.id, id))
      .returning();
    
    return result;
  }

  async deleteApprovalMatrix(id: number): Promise<boolean> {
    const result = await db
      .delete(discountApprovalMatrix)
      .where(eq(discountApprovalMatrix.id, id));
    
    return result.rowCount > 0;
  }

  // =================================
  // DISCOUNT USAGE LOGGING
  // =================================
  
  async logDiscountUsage(data: {
    quoteId?: number;
    businessCaseId?: number;
    discountType: string;
    discountPercentage: number;
    discountAmount: number;
    originalAmount: number;
    finalAmount: number;
    currencyId: number;
    authorizedBy?: number;
    authorizedRole?: string;
    authorizationMethod: string;
    customerId?: number;
    leadId?: number;
    appliedBy: number;
    [key: string]: any;
  }) {
    try {
      const [result] = await db
        .insert(discountUsageLogs)
        .values({
          ...data,
          appliedAt: sql`now()`,
        })
        .returning();
      
      return result;
    } catch (error) {
      console.error('Error logging discount usage:', error);
      throw error;
    }
  }

  async getDiscountUsageLogs(filters?: {
    quoteId?: number;
    userId?: number;
    dateFrom?: Date;
    dateTo?: Date;
    discountType?: string;
    limit?: number;
  }) {
    try {
      let query = db
        .select({
          ...discountUsageLogs,
          appliedByName: users.username,
          authorizedByName: sql`auth_users.username`.as('authorized_by_name'),
          currencySymbol: currencies.symbol,
          currencyCode: currencies.code,
        })
        .from(discountUsageLogs)
        .leftJoin(users, eq(discountUsageLogs.appliedBy, users.id))
        .leftJoin(
          sql`${users} as auth_users`,
          eq(discountUsageLogs.authorizedBy, sql`auth_users.id`)
        )
        .leftJoin(currencies, eq(discountUsageLogs.currencyId, currencies.id));
      
      if (filters) {
        const conditions = [];
        
        if (filters.quoteId) {
          conditions.push(eq(discountUsageLogs.quoteId, filters.quoteId));
        }
        if (filters.userId) {
          conditions.push(eq(discountUsageLogs.appliedBy, filters.userId));
        }
        if (filters.discountType) {
          conditions.push(eq(discountUsageLogs.discountType, filters.discountType));
        }
        if (filters.dateFrom) {
          conditions.push(sql`${discountUsageLogs.appliedAt} >= ${filters.dateFrom}`);
        }
        if (filters.dateTo) {
          conditions.push(sql`${discountUsageLogs.appliedAt} <= ${filters.dateTo}`);
        }
        
        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }
      }
      
      query = query.orderBy(desc(discountUsageLogs.appliedAt));
      
      if (filters?.limit) {
        query = query.limit(filters.limit);
      }
      
      const result = await query;
      return result;
    } catch (error) {
      console.error('Error fetching discount usage logs:', error);
      return [];
    }
  }

  // =================================
  // HELPER METHODS
  // =================================
  
  async getDefaultRolePermissions() {
    try {
      const result = await db
        .select({
          ...discountPermissions,
          roleName: roles.name,
        })
        .from(discountPermissions)
        .leftJoin(roles, eq(discountPermissions.roleId, roles.id))
        .where(
          and(
            eq(discountPermissions.permissionType, 'role'),
            eq(discountPermissions.isActive, true)
          )
        )
        .orderBy(roles.name);
      
      return result;
    } catch (error) {
      console.error('Error fetching default role permissions:', error);
      return [];
    }
  }

  async getUserDiscountSummary(userId: number, userRole: string, teamId?: number) {
    try {
      const permissions = await this.getUserEffectiveDiscountPermissions(userId, userRole, teamId);
      const usageLogs = await this.getDiscountUsageLogs({ 
        userId, 
        limit: 10 
      });
      
      // Calculate usage statistics
      const totalDiscountsApplied = usageLogs.length;
      const totalDiscountAmount = usageLogs.reduce((sum, log) => sum + log.discountAmount, 0);
      const averageDiscountPercentage = usageLogs.length > 0 ? 
        usageLogs.reduce((sum, log) => sum + parseFloat(log.discountPercentage.toString()), 0) / usageLogs.length : 0;
      
      return {
        permissions,
        usageStats: {
          totalDiscountsApplied,
          totalDiscountAmount,
          averageDiscountPercentage,
          recentUsage: usageLogs.slice(0, 5)
        }
      };
    } catch (error) {
      console.error('Error fetching user discount summary:', error);
      return {
        permissions: [],
        usageStats: {
          totalDiscountsApplied: 0,
          totalDiscountAmount: 0,
          averageDiscountPercentage: 0,
          recentUsage: []
        }
      };
    }
  }
}

export const discountManagementStorage = new DiscountManagementStorage();