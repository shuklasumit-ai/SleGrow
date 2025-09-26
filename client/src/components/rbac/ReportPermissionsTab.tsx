import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Save, FileText, BarChart3, CheckCircle, AlertTriangle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import type { Role, Report, ReportCategory } from '@shared/schema';

interface ReportPermissionsMatrix {
  roles: Role[];
  reports: Report[];
  matrix: {
    role: Role;
    permissions: {
      report: Report;
      canAccess: boolean;
      permissionId?: number;
    }[];
  }[];
}

interface ReportWithCategory extends Report {
  category?: ReportCategory;
}

export function ReportPermissionsTab() {
  const queryClient = useQueryClient();
  const [changes, setChanges] = useState<{ [key: string]: boolean }>({});
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch report permissions matrix
  const { data: matrix, isLoading: matrixLoading, error } = useQuery({
    queryKey: ['/api/report-permissions/matrix'],
    queryFn: async () => {
      const response = await fetch('/api/report-permissions/matrix');
      return response.json() as ReportPermissionsMatrix;
    }
  });

  // Fetch report categories for grouping
  const { data: categories = [] } = useQuery({
    queryKey: ['/api/reports/categories']
  });

  // Initialize default permissions mutation
  const initializeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/report-permissions/initialize', {
        method: 'POST'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/report-permissions/matrix'] });
    }
  });

  // Bulk update permissions mutation
  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ roleId, permissions }: { roleId: number; permissions: { reportId: number; canAccess: boolean }[] }) => {
      return apiRequest(`/api/report-permissions/bulk/${roleId}`, {
        method: 'PUT',
        body: JSON.stringify({ permissions })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/report-permissions/matrix'] });
      setChanges({});
      setHasChanges(false);
    }
  });

  // Group reports by category
  const getReportsByCategory = (reports: Report[]) => {
    const reportMap = new Map<string, ReportWithCategory[]>();
    
    reports.forEach(report => {
      const category = categories.find(c => c.id === report.categoryId);
      const categoryName = category?.name || 'Uncategorized';
      
      if (!reportMap.has(categoryName)) {
        reportMap.set(categoryName, []);
      }
      reportMap.get(categoryName)?.push({ ...report, category });
    });

    return reportMap;
  };

  // Handle permission toggle
  const handlePermissionToggle = (roleId: number, reportId: number, canAccess: boolean) => {
    const key = `${roleId}-${reportId}`;
    setChanges(prev => ({ ...prev, [key]: canAccess }));
    setHasChanges(true);
  };

  // Get current permission value (including unsaved changes)
  const getPermissionValue = (roleId: number, reportId: number, originalValue: boolean) => {
    const key = `${roleId}-${reportId}`;
    return changes.hasOwnProperty(key) ? changes[key] : originalValue;
  };

  // Save all changes
  const handleSaveChanges = async () => {
    if (!matrix || !hasChanges) return;

    try {
      // Group changes by role
      const changesByRole = new Map<number, { reportId: number; canAccess: boolean }[]>();
      
      Object.entries(changes).forEach(([key, canAccess]) => {
        const [roleId, reportId] = key.split('-').map(Number);
        if (!changesByRole.has(roleId)) {
          changesByRole.set(roleId, []);
        }
        changesByRole.get(roleId)?.push({ reportId, canAccess });
      });

      // Update permissions for each role
      for (const [roleId, permissions] of changesByRole) {
        await bulkUpdateMutation.mutateAsync({ roleId, permissions });
      }
    } catch (error) {
      console.error('Error saving report permissions:', error);
    }
  };

  // Count permissions per role
  const getPermissionCounts = (rolePermissions: { report: Report; canAccess: boolean }[]) => {
    const total = rolePermissions.length;
    const granted = rolePermissions.filter(p => {
      const key = `${rolePermissions[0] ? matrix?.matrix.find(m => m.permissions === rolePermissions)?.role.id : 0}-${p.report.id}`;
      return getPermissionValue(matrix?.matrix.find(m => m.permissions === rolePermissions)?.role.id || 0, p.report.id, p.canAccess);
    }).length;
    return { total, granted };
  };

  if (matrixLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading report permissions...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Failed to load report permissions. Please try again.
        </AlertDescription>
      </Alert>
    );
  }

  if (!matrix || matrix.reports.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            No Reports Found
          </CardTitle>
          <CardDescription>
            No reports are available in the system yet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={() => initializeMutation.mutate()}
            disabled={initializeMutation.isPending}
          >
            {initializeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Initialize Default Permissions
          </Button>
        </CardContent>
      </Card>
    );
  }

  const reportsByCategory = getReportsByCategory(matrix.reports);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Report Permissions</h3>
          <p className="text-sm text-muted-foreground">
            Configure which reports each role can access. Use toggle buttons to grant or revoke report access.
          </p>
        </div>
        
        {hasChanges && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
              Unsaved Changes
            </Badge>
            <Button 
              onClick={handleSaveChanges}
              disabled={bulkUpdateMutation.isPending}
              size="sm"
            >
              {bulkUpdateMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Changes
            </Button>
          </div>
        )}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {matrix.roles.map(role => {
          const roleMatrix = matrix.matrix.find(m => m.role.id === role.id);
          if (!roleMatrix) return null;
          
          const counts = getPermissionCounts(roleMatrix.permissions);
          
          return (
            <Card key={role.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{role.displayName}</p>
                    <p className="text-xs text-muted-foreground">
                      {counts.granted} of {counts.total} reports
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold">{Math.round((counts.granted / counts.total) * 100)}%</p>
                    <p className="text-xs text-muted-foreground">Access</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Permissions Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Report Access Matrix
          </CardTitle>
          <CardDescription>
            Toggle access permissions for each report by role. Reports are grouped by category.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {Array.from(reportsByCategory.entries()).map(([categoryName, reports]) => (
              <div key={categoryName} className="space-y-3">
                <h4 className="font-medium text-sm text-muted-foreground border-b pb-2">
                  {categoryName} ({reports.length} reports)
                </h4>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-3 font-medium text-sm">Report Name</th>
                        {matrix.roles.map(role => (
                          <th key={role.id} className="text-center py-2 px-3 font-medium text-sm min-w-[100px]">
                            {role.displayName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map(report => (
                        <tr key={report.id} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-3">
                            <div>
                              <p className="font-medium text-sm">{report.name}</p>
                              {report.description && (
                                <p className="text-xs text-muted-foreground">{report.description}</p>
                              )}
                            </div>
                          </td>
                          {matrix.roles.map(role => {
                            const roleMatrix = matrix.matrix.find(m => m.role.id === role.id);
                            const permission = roleMatrix?.permissions.find(p => p.report.id === report.id);
                            const currentValue = getPermissionValue(role.id, report.id, permission?.canAccess || false);
                            
                            return (
                              <td key={`${role.id}-${report.id}`} className="py-3 px-3 text-center">
                                <Switch
                                  checked={currentValue}
                                  onCheckedChange={(checked) => handlePermissionToggle(role.id, report.id, checked)}
                                  disabled={bulkUpdateMutation.isPending}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      {!hasChanges && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm">All changes saved</span>
              </div>
              <Button 
                variant="outline" 
                onClick={() => initializeMutation.mutate()}
                disabled={initializeMutation.isPending}
                size="sm"
              >
                {initializeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Reset to Defaults
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}