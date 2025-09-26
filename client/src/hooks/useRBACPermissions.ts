import { useState, useEffect } from 'react';
import { useAppSelector } from '@/hooks/redux-hooks';
import { useQuery } from '@tanstack/react-query';

export interface PermissionCheckResult {
  hasPermission: boolean;
  dataScope: 'none' | 'own' | 'team' | 'organization';
  allowedEntityIds?: number[];
  reason?: string;
}

export interface PermissionContext {
  userId: number;
  userRole: string;
  moduleId: number;
  action: 'create' | 'read' | 'update' | 'delete';
  entityId?: number;
  entityType?: string;
}

// Map navigation paths to system module names for permission checking
// These must match the exact 'name' field from the database modules
const navigationModuleMap: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/leads': 'leads',
  '/followup-tasks': 'followup_tasks',
  '/accounts': 'accounts',
  '/contacts': 'contacts',
  '/products': 'products',
  '/price-list': 'price_list',
  '/quotes': 'quotes',
  '/proposals': 'proposals',
  '/analytics': 'analytics',
  '/reports': 'reports',
  '/documents': 'document_management',
  '/custom-fields': 'custom_fields',
  '/activity-templates': 'activity_templates',
  '/lead-forms': 'lead_forms',
  '/form-builder': 'webform_builder',
  '/email-templates': 'email_templates',
  '/proposal-templates': 'proposal_templates',
  '/settings': 'organization_settings',
  '/master-data-setup': 'master_data_setup',
  '/global-lists': 'global_lists',
  '/email-settings': 'email_settings',
  '/document-setup': 'document_setup',
  '/lead-phase-settings': 'lead_phase_settings',
  '/lead-progression-setup': 'lead_progression_setup',
  '/lead-assignment-rules': 'lead_assignment_rules',
  '/users': 'users',
  '/teams': 'teams',
  '/role-management': 'roles',
  '/growai/configuration': 'growai_configuration',
  '/growai/prompt': 'growai_prompts',
  '/help': 'help_system',
  '/profile': 'profile'
};

export function useRBACPermissions() {
  const auth = useAppSelector((state) => state.auth);
  const [userPermissions, setUserPermissions] = useState<Record<string, PermissionCheckResult>>({});

  // Get current user info
  const getCurrentUser = () => {
    const token = localStorage.getItem("token");
    if (!token) return null;
    try {
      return JSON.parse(atob(token));
    } catch {
      return null;
    }
  };

  const currentUser = getCurrentUser();

  // Fetch user's role permissions from the backend
  const { data: modulePermissions } = useQuery({
    queryKey: ['/api/rbac/user/permissions', currentUser?.id],
    enabled: !!currentUser?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Function to check if user has permission for a specific path and action
  const checkPermission = (path: string, action: 'create' | 'read' | 'update' | 'delete' = 'read'): PermissionCheckResult => {
    if (!currentUser) {
      return { hasPermission: false, dataScope: 'none', reason: 'User not authenticated' };
    }

    const moduleName = navigationModuleMap[path];
    if (!moduleName) {
      // If no module mapping found, allow access (for basic navigation)
      return { hasPermission: true, dataScope: 'organization' };
    }

    // Check cached permissions first
    const cacheKey = `${moduleName}_${action}`;
    if (userPermissions[cacheKey]) {
      return userPermissions[cacheKey];
    }
    // If we have module permissions data, check against it
    if (modulePermissions) {
      const modulePermission = modulePermissions.find((p: any) => 
        p.module?.name === moduleName
      );
      
      if (!modulePermission) {
        const result = { hasPermission: false, dataScope: 'none' as const, reason: `No permission defined for ${moduleName}` };
        return result;
      }

      let hasActionPermission = false;
      switch (action) {
        case 'create':
          hasActionPermission = modulePermission.canCreate;
          break;
        case 'read':
          hasActionPermission = modulePermission.canRead;
          break;
        case 'update':
          hasActionPermission = modulePermission.canUpdate;
          break;
        case 'delete':
          hasActionPermission = modulePermission.canDelete;
          break;
      }

      // CRITICAL FIX: Data Scope "none" means NO ACCESS - automatically disable all CRUD actions
      const dataScope = modulePermission.dataScope || 'none';
      
      // If Data Scope is "none", automatically deny all access regardless of action permissions
      if (dataScope === 'none') {
        const result: PermissionCheckResult = {
          hasPermission: false,
          dataScope: 'none',
          reason: `No data scope access for ${moduleName} - contact administrator`
        };
        
        // Cache the result
        setUserPermissions(prev => ({ ...prev, [cacheKey]: result }));
        return result;
      }

      // For other data scopes, check the individual action permissions
      const result: PermissionCheckResult = {
        hasPermission: hasActionPermission,
        dataScope: dataScope,
        reason: hasActionPermission ? undefined : `No ${action} permission for ${moduleName}`
      };

      // Cache the result
      setUserPermissions(prev => ({ ...prev, [cacheKey]: result }));
      return result;
    }

    // Default fallback - allow basic navigation for known modules
    if (moduleName) {
      return { hasPermission: true, dataScope: 'organization' };
    }

    return { hasPermission: false, dataScope: 'none', reason: 'Permission check failed' };
  };

  // Function to check if user can access a navigation path
  const canAccessPath = (path: string): boolean => {
    const result = checkPermission(path, 'read');
    // Deny access if no permission OR if data scope is 'none'
    return result.hasPermission && result.dataScope !== 'none';
  };

  // Function to get permission result with details
  const getPermissionDetails = (path: string, action: 'create' | 'read' | 'update' | 'delete' = 'read'): PermissionCheckResult => {
    return checkPermission(path, action);
  };

  return {
    checkPermission,
    canAccessPath,
    getPermissionDetails,
    currentUser,
    isLoading: !modulePermissions && !!currentUser,
  };
}