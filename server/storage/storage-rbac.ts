import { eq, and, or, inArray, desc } from 'drizzle-orm';
import { db } from '../db';
import { 
  systemModules, 
  roles, 
  rolePermissions, 
  userTeamAssignments, 
  dataOwnership, 
  permissionAuditLog,
  users
} from '../../shared/schema';
import type { 
  SystemModule, 
  InsertSystemModule,
  Role, 
  InsertRole, 
  UpdateRole,
  RolePermission, 
  InsertRolePermission, 
  UpdateRolePermission,
  UserTeamAssignment, 
  InsertUserTeamAssignment,
  DataOwnership, 
  InsertDataOwnership,
  PermissionAuditLog, 
  InsertPermissionAuditLog,
  PermissionCheckResult,
  PermissionContext
} from '../../shared/schema';
import { BaseStorage } from './base';

export class RBACStorage extends BaseStorage {
  // ============================================
  // SYSTEM MODULES MANAGEMENT
  // ============================================

  async getSystemModules(): Promise<SystemModule[]> {
    return await db.select()
      .from(systemModules)
      .where(eq(systemModules.isActive, true))
      .orderBy(systemModules.sortOrder, systemModules.displayName);
  }

  async getSystemModule(id: number): Promise<SystemModule | undefined> {
    const [module] = await db.select()
      .from(systemModules)
      .where(and(eq(systemModules.id, id), eq(systemModules.isActive, true)));
    return module || undefined;
  }

  async getSystemModuleByName(name: string): Promise<SystemModule | undefined> {
    const [module] = await db.select()
      .from(systemModules)
      .where(and(eq(systemModules.name, name), eq(systemModules.isActive, true)));
    return module || undefined;
  }

  async createSystemModule(insertModule: InsertSystemModule): Promise<SystemModule> {
    const [module] = await db.insert(systemModules).values(insertModule).returning();
    return module;
  }

  async updateSystemModule(id: number, updateData: Partial<InsertSystemModule>): Promise<SystemModule | undefined> {
    const [module] = await db.update(systemModules)
      .set(updateData)
      .where(eq(systemModules.id, id))
      .returning();
    return module || undefined;
  }

  // ============================================
  // ROLES MANAGEMENT
  // ============================================

  async getRoles(): Promise<Role[]> {
    return await db.select()
      .from(roles)
      .where(eq(roles.isActive, true))
      .orderBy(roles.hierarchyLevel, roles.displayName);
  }

  async getRole(id: number): Promise<Role | undefined> {
    const [role] = await db.select()
      .from(roles)
      .where(and(eq(roles.id, id), eq(roles.isActive, true)));
    return role || undefined;
  }

  async getRoleByName(name: string): Promise<Role | undefined> {
    const [role] = await db.select()
      .from(roles)
      .where(and(eq(roles.name, name), eq(roles.isActive, true)));
    return role || undefined;
  }

  async createRole(insertRole: InsertRole): Promise<Role> {
    const [role] = await db.insert(roles).values(insertRole).returning();
    return role;
  }

  async updateRole(id: number, updateData: UpdateRole): Promise<Role | undefined> {
    const [role] = await db.update(roles)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(roles.id, id))
      .returning();
    return role || undefined;
  }

  async deleteRole(id: number): Promise<boolean> {
    // Only allow deletion of non-system roles
    const role = await this.getRole(id);
    if (!role || role.isSystemRole) {
      return false;
    }

    const [deletedRole] = await db.update(roles)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(roles.id, id))
      .returning();
    return !!deletedRole;
  }

  // ============================================
  // ROLE PERMISSIONS MANAGEMENT
  // ============================================

  async getRolePermissions(roleId: number): Promise<RolePermission[]> {
    return await db.select()
      .from(rolePermissions)
      .where(and(eq(rolePermissions.roleId, roleId), eq(rolePermissions.isActive, true)))
      .orderBy(rolePermissions.moduleId);
  }

  async getRolePermissionsWithModules(roleId: number): Promise<(RolePermission & { module: SystemModule })[]> {
    const result = await db.select({
      id: rolePermissions.id,
      roleId: rolePermissions.roleId,
      moduleId: rolePermissions.moduleId,
      canCreate: rolePermissions.canCreate,
      canRead: rolePermissions.canRead,
      canUpdate: rolePermissions.canUpdate,
      canDelete: rolePermissions.canDelete,
      dataScope: rolePermissions.dataScope,
      conditions: rolePermissions.conditions,
      isActive: rolePermissions.isActive,
      createdBy: rolePermissions.createdBy,
      createdAt: rolePermissions.createdAt,
      updatedAt: rolePermissions.updatedAt,
      module: {
        id: systemModules.id,
        name: systemModules.name,
        displayName: systemModules.displayName,
        description: systemModules.description,
        category: systemModules.category,
        isActive: systemModules.isActive,
        sortOrder: systemModules.sortOrder,
        createdAt: systemModules.createdAt,
      }
    })
    .from(rolePermissions)
    .innerJoin(systemModules, eq(rolePermissions.moduleId, systemModules.id))
    .where(and(
      eq(rolePermissions.roleId, roleId), 
      eq(rolePermissions.isActive, true),
      eq(systemModules.isActive, true)
    ))
    .orderBy(systemModules.sortOrder, systemModules.displayName);

    return result;
  }

  async getRolePermission(roleId: number, moduleId: number): Promise<RolePermission | undefined> {
    const [permission] = await db.select()
      .from(rolePermissions)
      .where(and(
        eq(rolePermissions.roleId, roleId),
        eq(rolePermissions.moduleId, moduleId),
        eq(rolePermissions.isActive, true)
      ));
    return permission || undefined;
  }

  async upsertRolePermission(insertPermission: InsertRolePermission): Promise<RolePermission> {
    // Check if permission already exists
    const existing = await this.getRolePermission(insertPermission.roleId, insertPermission.moduleId);
    
    if (existing) {
      const [permission] = await db.update(rolePermissions)
        .set({ ...insertPermission, updatedAt: new Date() })
        .where(eq(rolePermissions.id, existing.id))
        .returning();
      return permission;
    } else {
      const [permission] = await db.insert(rolePermissions).values(insertPermission).returning();
      return permission;
    }
  }

  async updateRolePermission(id: number, updateData: UpdateRolePermission): Promise<RolePermission | undefined> {
    const [permission] = await db.update(rolePermissions)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(rolePermissions.id, id))
      .returning();
    return permission || undefined;
  }

  async deleteRolePermission(roleId: number, moduleId: number): Promise<boolean> {
    const [deletedPermission] = await db.update(rolePermissions)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(rolePermissions.roleId, roleId),
        eq(rolePermissions.moduleId, moduleId)
      ))
      .returning();
    return !!deletedPermission;
  }

  // ============================================
  // USER TEAM ASSIGNMENTS
  // ============================================

  async getUserTeamAssignments(userId: number): Promise<UserTeamAssignment[]> {
    return await db.select()
      .from(userTeamAssignments)
      .where(and(eq(userTeamAssignments.userId, userId), eq(userTeamAssignments.isActive, true)));
  }

  async getTeamMembers(managerId: number): Promise<UserTeamAssignment[]> {
    return await db.select()
      .from(userTeamAssignments)
      .where(and(eq(userTeamAssignments.managerId, managerId), eq(userTeamAssignments.isActive, true)));
  }

  async assignUserToTeam(assignment: InsertUserTeamAssignment): Promise<UserTeamAssignment> {
    // Deactivate existing assignments for this user
    await db.update(userTeamAssignments)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(userTeamAssignments.userId, assignment.userId),
        eq(userTeamAssignments.isActive, true)
      ));

    // Create new assignment
    const [newAssignment] = await db.insert(userTeamAssignments).values(assignment).returning();
    return newAssignment;
  }

  async removeUserFromTeam(userId: number): Promise<boolean> {
    const [removedAssignment] = await db.update(userTeamAssignments)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(userTeamAssignments.userId, userId),
        eq(userTeamAssignments.isActive, true)
      ))
      .returning();
    return !!removedAssignment;
  }

  // ============================================
  // DATA OWNERSHIP MANAGEMENT
  // ============================================

  async getDataOwnership(entityType: string, entityId: number): Promise<DataOwnership | undefined> {
    const [ownership] = await db.select()
      .from(dataOwnership)
      .where(and(
        eq(dataOwnership.entityType, entityType),
        eq(dataOwnership.entityId, entityId),
        eq(dataOwnership.isActive, true)
      ));
    return ownership || undefined;
  }

  async getUserOwnedEntities(userId: number, entityType: string): Promise<DataOwnership[]> {
    return await db.select()
      .from(dataOwnership)
      .where(and(
        eq(dataOwnership.ownerId, userId),
        eq(dataOwnership.entityType, entityType),
        eq(dataOwnership.isActive, true)
      ));
  }

  async assignDataOwnership(ownership: InsertDataOwnership): Promise<DataOwnership> {
    // Deactivate existing ownership for this entity
    await db.update(dataOwnership)
      .set({ isActive: false })
      .where(and(
        eq(dataOwnership.entityType, ownership.entityType),
        eq(dataOwnership.entityId, ownership.entityId),
        eq(dataOwnership.isActive, true)
      ));

    // Create new ownership record
    const [newOwnership] = await db.insert(dataOwnership).values(ownership).returning();
    return newOwnership;
  }

  async transferDataOwnership(
    entityType: string, 
    entityId: number, 
    newOwnerId: number, 
    transferredBy: number, 
    reason?: string
  ): Promise<DataOwnership | undefined> {
    const currentOwnership = await this.getDataOwnership(entityType, entityId);
    if (!currentOwnership) return undefined;

    return await this.assignDataOwnership({
      entityType,
      entityId,
      ownerId: newOwnerId,
      assignedBy: transferredBy,
      previousOwnerId: currentOwnership.ownerId,
      transferReason: reason
    });
  }

  // ============================================
  // PERMISSION CHECKING LOGIC
  // ============================================

  async checkUserPermission(context: PermissionContext): Promise<PermissionCheckResult> {
    const { userId, userRole, moduleId, action, entityId, entityType } = context;

    // Get role permissions for the module
    const role = await this.getRoleByName(userRole);
    if (!role) {
      return { hasPermission: false, dataScope: 'none', reason: 'Invalid role' };
    }

    const permission = await this.getRolePermission(role.id, moduleId);
    if (!permission) {
      return { hasPermission: false, dataScope: 'none', reason: 'No permission defined for role and module' };
    }

    // Check action permission
    let hasActionPermission = false;
    switch (action) {
      case 'create':
        hasActionPermission = permission.canCreate;
        break;
      case 'read':
        hasActionPermission = permission.canRead;
        break;
      case 'update':
        hasActionPermission = permission.canUpdate;
        break;
      case 'delete':
        hasActionPermission = permission.canDelete;
        break;
      default:
        return { hasPermission: false, dataScope: 'none', reason: 'Invalid action' };
    }

    if (!hasActionPermission) {
      return { hasPermission: false, dataScope: 'none', reason: `No ${action} permission` };
    }

    // Check data scope restrictions
    if (entityId && entityType) {
      const allowedEntityIds = await this.getAllowedEntityIds(userId, userRole, permission.dataScope, entityType);
      
      if (permission.dataScope !== 'organization' && !allowedEntityIds.includes(entityId)) {
        return { 
          hasPermission: false, 
          dataScope: permission.dataScope, 
          reason: `Access denied for entity ${entityId}` 
        };
      }
    }

    return {
      hasPermission: true,
      dataScope: permission.dataScope,
      allowedEntityIds: entityId && entityType ? 
        await this.getAllowedEntityIds(userId, userRole, permission.dataScope, entityType) : 
        undefined
    };
  }

  async getAllowedEntityIds(userId: number, userRole: string, dataScope: string, entityType: string): Promise<number[]> {
    switch (dataScope) {
      case 'organization':
        // Return all entity IDs - this would need to be implemented per entity type
        return [];
        
      case 'team':
        // Get user's team members and their owned entities
        const teamAssignments = await this.getTeamMembers(userId);
        const teamUserIds = [userId, ...teamAssignments.map(t => t.userId)];
        
        const teamEntities = await db.select({ entityId: dataOwnership.entityId })
          .from(dataOwnership)
          .where(and(
            eq(dataOwnership.entityType, entityType),
            inArray(dataOwnership.ownerId, teamUserIds),
            eq(dataOwnership.isActive, true)
          ));
          
        return teamEntities.map(e => e.entityId);
        
      case 'own':
        // Get only user's owned entities
        const ownedEntities = await this.getUserOwnedEntities(userId, entityType);
        return ownedEntities.map(e => e.entityId);
        
      default:
        return [];
    }
  }

  // ============================================
  // AUDIT LOGGING
  // ============================================

  async logPermissionChange(logEntry: InsertPermissionAuditLog): Promise<PermissionAuditLog> {
    const [log] = await db.insert(permissionAuditLog).values(logEntry).returning();
    return log;
  }

  async getPermissionAuditLogs(entityType?: string, entityId?: number, limit = 100): Promise<PermissionAuditLog[]> {
    let query = db.select().from(permissionAuditLog);

    if (entityType && entityId) {
      query = query.where(and(
        eq(permissionAuditLog.entityType, entityType),
        eq(permissionAuditLog.entityId, entityId)
      ));
    } else if (entityType) {
      query = query.where(eq(permissionAuditLog.entityType, entityType));
    }

    return await query
      .orderBy(desc(permissionAuditLog.createdAt))
      .limit(limit);
  }
}