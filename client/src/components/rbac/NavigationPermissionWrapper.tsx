import React from 'react';
import { useRBACPermissions } from '@/hooks/useRBACPermissions';

interface NavigationPermissionWrapperProps {
  path: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function NavigationPermissionWrapper({ 
  path, 
  children, 
  fallback = null 
}: NavigationPermissionWrapperProps) {
  const { canAccessPath } = useRBACPermissions();

  // Check if user has permission to access this navigation item
  const hasPermission = canAccessPath(path);

  // If no permission, render fallback or nothing
  if (!hasPermission) {
    return <>{fallback}</>;
  }

  // If has permission, render the navigation item
  return <>{children}</>;
}