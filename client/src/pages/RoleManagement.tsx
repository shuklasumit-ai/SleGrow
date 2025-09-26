import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Settings, Shield, Users, Database, AlertTriangle, Save, Eye, Edit3, Trash2, Plus, FileText } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { AppLayout } from '@/components/layout/AppLayout';
import { ReportPermissionsTab } from '@/components/rbac/ReportPermissionsTab';

interface SystemModule {
  id: number;
  name: string;
  displayName: string;
  description?: string;
  category: string;
  isActive: boolean;
  sortOrder: number;
}

interface Role {
  id: number;
  name: string;
  displayName: string;
  description?: string;
  hierarchyLevel: number;
  isSystemRole: boolean;
  isActive: boolean;
}

interface RolePermission {
  id: number;
  roleId: number;
  moduleId: number;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  dataScope: 'none' | 'own' | 'team' | 'organization';
  module: SystemModule;
}

export default function RoleManagement() {
  const [selectedRole, setSelectedRole] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Queries
  const { data: modules = [], isLoading: modulesLoading } = useQuery({
    queryKey: ['/api/rbac/modules'],
    queryFn: () => apiRequest('/api/rbac/modules')
  });

  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['/api/rbac/roles'],
    queryFn: () => apiRequest('/api/rbac/roles')
  });

  const { data: permissions = [], isLoading: permissionsLoading } = useQuery({
    queryKey: ['/api/rbac/roles', selectedRole, 'permissions'],
    queryFn: () => apiRequest(`/api/rbac/roles/${selectedRole}/permissions`),
    enabled: !!selectedRole
  });

  // Mutations
  const updatePermissionMutation = useMutation({
    mutationFn: ({ roleId, moduleId, permissionData }: any) =>
      apiRequest(`/api/rbac/roles/${roleId}/permissions/${moduleId}`, {
        method: 'PUT',
        body: JSON.stringify(permissionData),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rbac/roles', selectedRole, 'permissions'] });
      toast({
        title: 'Permission Updated',
        description: 'Role permission has been updated successfully.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update permission',
        variant: 'destructive',
      });
    }
  });

  const bulkUpdatePermissionsMutation = useMutation({
    mutationFn: ({ roleId, permissions: permissionsData }: any) =>
      apiRequest(`/api/rbac/roles/${roleId}/permissions`, {
        method: 'PUT',
        body: JSON.stringify(permissionsData),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rbac/roles', selectedRole, 'permissions'] });
      toast({
        title: 'Permissions Saved',
        description: 'All role permissions have been saved successfully.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save permissions',
        variant: 'destructive',
      });
    }
  });

  const updatePermission = (moduleId: number, field: string, value: any) => {
    if (!selectedRole) return;

    const currentPermission = permissions.find((p: RolePermission) => p.moduleId === moduleId);
    const updatedPermission = {
      ...currentPermission,
      [field]: value,
      roleId: selectedRole,
      moduleId
    };

    updatePermissionMutation.mutate({
      roleId: selectedRole,
      moduleId,
      permissionData: updatedPermission
    });
  };

  const saveAllPermissions = () => {
    if (!selectedRole || !permissions.length) return;

    const permissionsData = permissions.map((p: RolePermission) => ({
      moduleId: p.moduleId,
      canCreate: p.canCreate,
      canRead: p.canRead,
      canUpdate: p.canUpdate,
      canDelete: p.canDelete,
      dataScope: p.dataScope
    }));

    bulkUpdatePermissionsMutation.mutate({
      roleId: selectedRole,
      permissions: permissionsData
    });
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      core: 'bg-blue-100 text-blue-800 border-blue-200',
      sales: 'bg-green-100 text-green-800 border-green-200',
      management: 'bg-purple-100 text-purple-800 border-purple-200',
      administration: 'bg-orange-100 text-orange-800 border-orange-200'
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getDataScopeColor = (scope: string) => {
    const colors = {
      organization: 'bg-red-100 text-red-800',
      team: 'bg-yellow-100 text-yellow-800',
      own: 'bg-green-100 text-green-800',
      none: 'bg-gray-100 text-gray-800'
    };
    return colors[scope as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getRoleHierarchyColor = (level: number) => {
    const colors = {
      1: 'bg-red-100 text-red-800', // Admin
      2: 'bg-purple-100 text-purple-800', // Executive
      3: 'bg-blue-100 text-blue-800', // Manager
      4: 'bg-green-100 text-green-800' // Sales Person
    };
    return colors[level as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  if (modulesLoading || rolesLoading) {
    return (
      <AppLayout title="Role Management">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Role Management">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Shield className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Role Management</h1>
              <p className="text-gray-600">Configure user roles and permissions for system modules</p>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Roles</p>
                  <p className="text-2xl font-bold text-gray-900">{roles.length}</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">System Modules</p>
                  <p className="text-2xl font-bold text-gray-900">{modules.length}</p>
                </div>
                <Database className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Permission Entries</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {roles.length * modules.length}
                  </p>
                </div>
                <Settings className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Roles List */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                System Roles
              </CardTitle>
              <CardDescription>
                Select a role to configure its permissions
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-2 p-6">
                {roles.map((role: Role) => (
                  <div
                    key={role.id}
                    className={`
                      p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md
                      ${selectedRole === role.id 
                        ? 'border-blue-500 bg-blue-50 shadow-md' 
                        : 'border-gray-200 hover:border-gray-300'
                      }
                    `}
                    onClick={() => setSelectedRole(role.id)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{role.displayName}</h3>
                      <Badge className={getRoleHierarchyColor(role.hierarchyLevel)}>
                        Level {role.hierarchyLevel}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{role.description}</p>
                    <div className="flex items-center gap-2">
                      {role.isSystemRole && (
                        <Badge variant="outline" className="text-xs">
                          <Shield className="w-3 h-3 mr-1" />
                          System Role
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Permissions Configuration */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Permission Configuration
                  </CardTitle>
                  <CardDescription>
                    {selectedRole 
                      ? `Configure permissions for ${roles.find((r: Role) => r.id === selectedRole)?.displayName}`
                      : 'Select a role to configure permissions'
                    }
                  </CardDescription>
                </div>
                {selectedRole && (
                  <Button 
                    onClick={saveAllPermissions}
                    disabled={bulkUpdatePermissionsMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="h-4 w-4" />
                    Save All Changes
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!selectedRole ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Shield className="h-16 w-16 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Role Selected</h3>
                  <p className="text-gray-600 max-w-md">
                    Select a role from the list on the left to configure its permissions for different system modules and reports.
                  </p>
                </div>
              ) : permissionsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <Tabs defaultValue="modules" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="modules" className="flex items-center gap-2">
                      <Database className="h-4 w-4" />
                      Module Permissions
                    </TabsTrigger>
                    <TabsTrigger value="reports" className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Report Permissions
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="modules" className="mt-6">
                    <div className="space-y-6">
                  {/* Permissions by Category */}
                  {['core', 'sales', 'management', 'administration'].map(category => {
                    const categoryModules = modules.filter((m: SystemModule) => m.category === category);
                    if (categoryModules.length === 0) return null;

                    return (
                      <div key={category} className="space-y-4">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-gray-900 capitalize">{category} Modules</h3>
                          <Badge className={getCategoryColor(category)}>
                            {categoryModules.length} modules
                          </Badge>
                        </div>

                        <div className="grid gap-4">
                          {categoryModules.map((module: SystemModule) => {
                            const permission = permissions.find((p: RolePermission) => p.moduleId === module.id);
                            
                            return (
                              <Card key={module.id} className="border border-gray-200">
                                <CardContent className="p-4">
                                  <div className="flex items-start justify-between mb-4">
                                    <div>
                                      <h4 className="font-medium text-gray-900">{module.displayName}</h4>
                                      <p className="text-sm text-gray-600">{module.description}</p>
                                    </div>
                                    <Badge className={getCategoryColor(module.category)}>
                                      {module.category}
                                    </Badge>
                                  </div>

                                  <div className="grid md:grid-cols-2 gap-4">
                                    {/* CRUD Permissions */}
                                    <div className="space-y-3">
                                      <h5 className="text-sm font-medium text-gray-700">Actions</h5>
                                      <div className="grid grid-cols-2 gap-3">
                                        {[
                                          { key: 'canCreate', label: 'Create', icon: Plus },
                                          { key: 'canRead', label: 'Read', icon: Eye },
                                          { key: 'canUpdate', label: 'Update', icon: Edit3 },
                                          { key: 'canDelete', label: 'Delete', icon: Trash2 }
                                        ].map(({ key, label, icon: Icon }) => (
                                          <div key={key} className="flex items-center space-x-2">
                                            <Switch
                                              id={`${module.id}-${key}`}
                                              checked={permission?.[key as keyof RolePermission] as boolean || false}
                                              onCheckedChange={(checked) => updatePermission(module.id, key, checked)}
                                              disabled={updatePermissionMutation.isPending}
                                            />
                                            <Label 
                                              htmlFor={`${module.id}-${key}`}
                                              className="flex items-center gap-1 text-sm cursor-pointer"
                                            >
                                              <Icon className="h-3 w-3" />
                                              {label}
                                            </Label>
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    {/* Data Scope */}
                                    <div className="space-y-3">
                                      <h5 className="text-sm font-medium text-gray-700">Data Scope</h5>
                                      <div className="space-y-2">
                                        {[
                                          { value: 'organization', label: 'Organization-wide' },
                                          { value: 'team', label: 'Team level' },
                                          { value: 'own', label: 'Personal only' },
                                          { value: 'none', label: 'No access' }
                                        ].map(({ value, label }) => (
                                          <div key={value} className="flex items-center space-x-2">
                                            <input
                                              type="radio"
                                              id={`${module.id}-scope-${value}`}
                                              name={`${module.id}-scope`}
                                              value={value}
                                              checked={permission?.dataScope === value}
                                              onChange={() => updatePermission(module.id, 'dataScope', value)}
                                              disabled={updatePermissionMutation.isPending}
                                              className="h-4 w-4 text-blue-600"
                                            />
                                            <Label 
                                              htmlFor={`${module.id}-scope-${value}`}
                                              className="text-sm cursor-pointer"
                                            >
                                              {label}
                                            </Label>
                                          </div>
                                        ))}
                                      </div>
                                      {permission?.dataScope && (
                                        <Badge className={getDataScopeColor(permission.dataScope)}>
                                          Current: {permission.dataScope}
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="reports" className="mt-6">
                    <ReportPermissionsTab />
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>
        </div>
      </div>
    </AppLayout>
  );
}