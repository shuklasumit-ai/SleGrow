import { Router } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateToken } from '../utils/auth';
import { 
  insertSystemModuleSchema,
  insertRoleSchema,
  updateRoleSchema,
  insertRolePermissionSchema,
  updateRolePermissionSchema,
  insertUserTeamAssignmentSchema,
  insertPermissionAuditLogSchema
} from '../../shared/schema';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// ============================================
// SYSTEM MODULES ENDPOINTS
// ============================================

// Get all system modules
router.get('/modules', async (req, res) => {
  try {
    const modules = await storage.rbac.getSystemModules();
    res.json(modules);
  } catch (error) {
    console.error('Error fetching system modules:', error);
    res.status(500).json({ error: 'Failed to fetch system modules' });
  }
});

// Get specific system module
router.get('/modules/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const module = await storage.rbac.getSystemModule(id);
    
    if (!module) {
      return res.status(404).json({ error: 'System module not found' });
    }
    
    res.json(module);
  } catch (error) {
    console.error('Error fetching system module:', error);
    res.status(500).json({ error: 'Failed to fetch system module' });
  }
});

// Create new system module (admin only)
router.post('/modules', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const validatedData = insertSystemModuleSchema.parse(req.body);
    const module = await storage.rbac.createSystemModule(validatedData);
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: 'module_created',
      entityType: 'system_module',
      entityId: module.id,
      newValue: JSON.stringify(module),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(201).json(module);
  } catch (error) {
    console.error('Error creating system module:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create system module' });
  }
});

// ============================================
// ROLES ENDPOINTS
// ============================================

// Get all roles
router.get('/roles', async (req, res) => {
  try {
    const roles = await storage.rbac.getRoles();
    res.json(roles);
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

// Get specific role
router.get('/roles/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const role = await storage.rbac.getRole(id);
    
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    res.json(role);
  } catch (error) {
    console.error('Error fetching role:', error);
    res.status(500).json({ error: 'Failed to fetch role' });
  }
});

// Create new role (admin only)
router.post('/roles', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const validatedData = insertRoleSchema.parse(req.body);
    const role = await storage.rbac.createRole(validatedData);
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: 'role_created',
      entityType: 'role',
      entityId: role.id,
      newValue: JSON.stringify(role),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(201).json(role);
  } catch (error) {
    console.error('Error creating role:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create role' });
  }
});

// Update role (admin only)
router.put('/roles/:id', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const id = parseInt(req.params.id);
    const validatedData = updateRoleSchema.parse(req.body);
    
    const originalRole = await storage.rbac.getRole(id);
    const updatedRole = await storage.rbac.updateRole(id, validatedData);
    
    if (!updatedRole) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: 'role_updated',
      entityType: 'role',
      entityId: id,
      oldValue: JSON.stringify(originalRole),
      newValue: JSON.stringify(updatedRole),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json(updatedRole);
  } catch (error) {
    console.error('Error updating role:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update role' });
  }
});

// Delete role (admin only, only non-system roles)
router.delete('/roles/:id', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const id = parseInt(req.params.id);
    const role = await storage.rbac.getRole(id);
    
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    if (role.isSystemRole) {
      return res.status(400).json({ error: 'Cannot delete system roles' });
    }
    
    const deleted = await storage.rbac.deleteRole(id);
    
    if (!deleted) {
      return res.status(400).json({ error: 'Failed to delete role' });
    }
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: 'role_deleted',
      entityType: 'role',
      entityId: id,
      oldValue: JSON.stringify(role),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json({ message: 'Role deleted successfully' });
  } catch (error) {
    console.error('Error deleting role:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  }
});

// ============================================
// ROLE PERMISSIONS ENDPOINTS
// ============================================

// Get permissions for a specific role
router.get('/roles/:roleId/permissions', async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    const permissions = await storage.rbac.getRolePermissionsWithModules(roleId);
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching role permissions:', error);
    res.status(500).json({ error: 'Failed to fetch role permissions' });
  }
});

// Update/create role permission (admin only)
router.put('/roles/:roleId/permissions/:moduleId', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const roleId = parseInt(req.params.roleId);
    const moduleId = parseInt(req.params.moduleId);
    
    const validatedData = updateRolePermissionSchema.parse({
      ...req.body,
      roleId,
      moduleId
    });
    
    const originalPermission = await storage.rbac.getRolePermission(roleId, moduleId);
    const permission = await storage.rbac.upsertRolePermission({
      roleId,
      moduleId,
      ...validatedData,
      createdBy: user.id
    });
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: originalPermission ? 'permission_updated' : 'permission_created',
      entityType: 'role_permission',
      entityId: permission.id,
      oldValue: originalPermission ? JSON.stringify(originalPermission) : undefined,
      newValue: JSON.stringify(permission),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json(permission);
  } catch (error) {
    console.error('Error updating role permission:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update role permission' });
  }
});

// Bulk update permissions for a role (admin only)
router.put('/roles/:roleId/permissions', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const roleId = parseInt(req.params.roleId);
    const permissionsUpdate = z.array(updateRolePermissionSchema.extend({
      moduleId: z.number()
    })).parse(req.body);
    
    const updatedPermissions = [];
    
    for (const permissionData of permissionsUpdate) {
      const { moduleId, ...updateData } = permissionData;
      const permission = await storage.rbac.upsertRolePermission({
        roleId,
        moduleId,
        ...updateData,
        createdBy: user.id
      });
      updatedPermissions.push(permission);
    }
    
    // Log the bulk action
    await storage.rbac.logPermissionChange({
      actionType: 'permissions_bulk_updated',
      entityType: 'role',
      entityId: roleId,
      newValue: JSON.stringify({ updatedPermissions: updatedPermissions.length }),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json(updatedPermissions);
  } catch (error) {
    console.error('Error bulk updating permissions:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to bulk update permissions' });
  }
});

// ============================================
// USER TEAM ASSIGNMENTS ENDPOINTS
// ============================================

// Get team assignments for a user
router.get('/users/:userId/team-assignments', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const assignments = await storage.rbac.getUserTeamAssignments(userId);
    res.json(assignments);
  } catch (error) {
    console.error('Error fetching user team assignments:', error);
    res.status(500).json({ error: 'Failed to fetch user team assignments' });
  }
});

// Get team members for a manager
router.get('/managers/:managerId/team-members', async (req, res) => {
  try {
    const managerId = parseInt(req.params.managerId);
    const teamMembers = await storage.rbac.getTeamMembers(managerId);
    res.json(teamMembers);
  } catch (error) {
    console.error('Error fetching team members:', error);
    res.status(500).json({ error: 'Failed to fetch team members' });
  }
});

// Assign user to team (admin or sales_manager only)
router.post('/users/:userId/team-assignments', async (req, res) => {
  try {
    const user = (req as any).user;
    if (!['admin', 'sales_manager'].includes(user.role)) {
      return res.status(403).json({ error: 'Admin or manager access required' });
    }

    const userId = parseInt(req.params.userId);
    const validatedData = insertUserTeamAssignmentSchema.parse({
      ...req.body,
      userId,
      assignedBy: user.id
    });
    
    const assignment = await storage.rbac.assignUserToTeam(validatedData);
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: 'user_assigned_to_team',
      entityType: 'user_team_assignment',
      entityId: assignment.id,
      affectedUserId: userId,
      newValue: JSON.stringify(assignment),
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(201).json(assignment);
  } catch (error) {
    console.error('Error assigning user to team:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to assign user to team' });
  }
});

// Remove user from team (admin or sales_manager only)
router.delete('/users/:userId/team-assignments', async (req, res) => {
  try {
    const user = (req as any).user;
    if (!['admin', 'sales_manager'].includes(user.role)) {
      return res.status(403).json({ error: 'Admin or manager access required' });
    }

    const userId = parseInt(req.params.userId);
    const removed = await storage.rbac.removeUserFromTeam(userId);
    
    if (!removed) {
      return res.status(404).json({ error: 'No team assignment found for user' });
    }
    
    // Log the action
    await storage.rbac.logPermissionChange({
      actionType: 'user_removed_from_team',
      entityType: 'user_team_assignment',
      entityId: userId,
      affectedUserId: userId,
      changedBy: user.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json({ message: 'User removed from team successfully' });
  } catch (error) {
    console.error('Error removing user from team:', error);
    res.status(500).json({ error: 'Failed to remove user from team' });
  }
});

// ============================================
// PERMISSION CHECKING ENDPOINTS
// ============================================

// Check user permission for specific action
router.post('/check-permission', async (req, res) => {
  try {
    const user = (req as any).user;
    const { moduleId, action, entityId, entityType } = req.body;
    
    const permissionCheck = await storage.rbac.checkUserPermission({
      userId: user.id,
      userRole: user.role,
      moduleId,
      action,
      entityId,
      entityType
    });
    
    res.json(permissionCheck);
  } catch (error) {
    console.error('Error checking permission:', error);
    res.status(500).json({ error: 'Failed to check permission' });
  }
});

// Get audit logs (admin only)
router.get('/audit-logs', async (req, res) => {
  try {
    const user = (req as any).user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { entityType, entityId, limit } = req.query;
    const logs = await storage.rbac.getPermissionAuditLogs(
      entityType as string,
      entityId ? parseInt(entityId as string) : undefined,
      limit ? parseInt(limit as string) : undefined
    );
    
    res.json(logs);
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Get current user's permissions
router.get('/user/permissions', async (req, res) => {
  try {
    const user = (req as any).user;
    
    // Get user's role
    const role = await storage.rbac.getRoleByName(user.role);
    if (!role) {
      return res.status(404).json({ error: 'User role not found' });
    }
    
    // Get permissions for the user's role
    const permissions = await storage.rbac.getRolePermissionsWithModules(role.id);
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching user permissions:', error);
    res.status(500).json({ error: 'Failed to fetch user permissions' });
  }
});

export default router;