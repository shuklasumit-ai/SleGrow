import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  Settings, 
  Users, 
  Shield, 
  Plus, 
  Edit, 
  Trash2, 
  Percent,
  DollarSign,
  Building,
  AlertCircle,
  CheckCircle,
  AlertTriangle,
  Save
} from 'lucide-react';

interface DiscountPermission {
  id: number;
  permissionType: 'role' | 'user' | 'team';
  entityId: number;
  entityName?: string;
  maxDiscountPercentage: string;
  maxDiscountAmount?: number;
  requiresApprovalAbove?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApprovalMatrix {
  id: number;
  name: string;
  description?: string;
  minDiscountPercentage?: string;
  maxDiscountPercentage?: string;
  minOrderAmount?: number;
  maxOrderAmount?: number;
  requiredApproverRole?: string;
  requiredApproverUserId?: number;
  escalationTimeHours: number;
  escalationApproverRole?: string;
  escalationApproverUserId?: number;
  isActive: boolean;
  approverType?: 'role' | 'manager' | 'user';
  approverName?: string;
}

export default function DiscountManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showMatrixDialog, setShowMatrixDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [permissionToDelete, setPermissionToDelete] = useState<DiscountPermission | null>(null);
  const [showMatrixDeleteDialog, setShowMatrixDeleteDialog] = useState(false);
  const [matrixToDelete, setMatrixToDelete] = useState<ApprovalMatrix | null>(null);
  const [editingPermission, setEditingPermission] = useState<DiscountPermission | null>(null);
  const [editingMatrix, setEditingMatrix] = useState<ApprovalMatrix | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isMatrixEditMode, setIsMatrixEditMode] = useState(false);
  
  const [newPermission, setNewPermission] = useState({
    permissionType: 'role' as 'role' | 'user' | 'team',
    entityId: '',
    maxDiscountPercentage: '',
    maxDiscountAmount: '',
    requiresApprovalAbove: ''
  });

  const [newMatrix, setNewMatrix] = useState({
    discountRangeMin: '',
    discountRangeMax: '',
    amountRangeMin: '',
    amountRangeMax: '',
    numberOfLevels: '2',
    approvalLevels: [
      {
        level: 1,
        approverType: 'role' as 'role' | 'manager' | 'user',
        approverRoleId: '',
        approverUserId: '',
        timeoutHours: '24'
      },
      {
        level: 2,
        approverType: 'role' as 'role' | 'manager' | 'user',
        approverRoleId: '',
        approverUserId: '',
        timeoutHours: '48'
      }
    ]
  });

  // Fetch permissions
  const { data: permissions = [], isLoading: permissionsLoading } = useQuery({
    queryKey: ['discount-permissions'],
    queryFn: () => apiRequest('/api/discount-management/permissions')
  });

  // Fetch approval matrix
  const { data: approvalMatrix = [], isLoading: matrixLoading } = useQuery({
    queryKey: ['discount-approval-matrix'],
    queryFn: () => apiRequest('/api/discount-management/approval-matrix')
  });

  // Fetch entities for dropdowns
  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['rbac-roles'],
    queryFn: () => apiRequest('/api/rbac/roles')
  });

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiRequest('/api/users')
  });

  const { data: teams = [], isLoading: teamsLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: () => apiRequest('/api/teams')
  });

  // Mutations
  const createPermissionMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/discount-management/permissions', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-permissions'] });
      setShowCreateDialog(false);
      setNewPermission({
        permissionType: 'role',
        entityId: '',
        maxDiscountPercentage: '',
        maxDiscountAmount: '',
        requiresApprovalAbove: ''
      });
      toast({ title: 'Permission created successfully' });
    },
    onError: () => {
      toast({ title: 'Error creating permission', variant: 'destructive' });
    }
  });

  const createMatrixMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/discount-management/approval-matrix', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-approval-matrix'] });
      setShowMatrixDialog(false);
      setNewMatrix({
        discountRangeMin: '',
        discountRangeMax: '',
        amountRangeMin: '',
        amountRangeMax: '',
        approverType: 'role',
        approverRoleId: '',
        approverUserId: '',
        escalationTimeHours: '24',
        escalationApproverType: 'role',
        escalationApproverRoleId: '',
        escalationApproverUserId: ''
      });
      toast({ title: 'Approval matrix rule created successfully' });
    },
    onError: () => {
      toast({ title: 'Error creating approval rule', variant: 'destructive' });
    }
  });

  const deletePermissionMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/discount-management/permissions/${id}`, {
      method: 'DELETE'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-permissions'] });
      setShowDeleteDialog(false);
      setPermissionToDelete(null);
      toast({ title: 'Permission deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Error deleting permission', variant: 'destructive' });
    }
  });

  const deleteMatrixMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/discount-management/approval-matrix/${id}`, {
      method: 'DELETE'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-approval-matrix'] });
      setShowMatrixDeleteDialog(false);
      setMatrixToDelete(null);
      toast({ title: 'Approval matrix rule deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Error deleting approval matrix rule', variant: 'destructive' });
    }
  });

  const updatePermissionMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/discount-management/permissions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-permissions'] });
      setShowCreateDialog(false);
      setIsEditMode(false);
      setEditingPermission(null);
      resetPermissionForm();
      toast({ title: 'Permission updated successfully' });
    },
    onError: () => {
      toast({ title: 'Error updating permission', variant: 'destructive' });
    }
  });

  const updateMatrixMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/discount-management/approval-matrix/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-approval-matrix'] });
      setShowMatrixDialog(false);
      setIsMatrixEditMode(false);
      setEditingMatrix(null);
      resetMatrixForm();
      toast({ title: 'Approval matrix rule updated successfully' });
    },
    onError: () => {
      toast({ title: 'Error updating approval matrix rule', variant: 'destructive' });
    }
  });

  const resetPermissionForm = () => {
    setNewPermission({
      permissionType: 'role',
      entityId: '',
      maxDiscountPercentage: '',
      maxDiscountAmount: '',
      requiresApprovalAbove: ''
    });
    setIsEditMode(false);
    setEditingPermission(null);
  };

  const resetMatrixForm = () => {
    setNewMatrix({
      discountRangeMin: '',
      discountRangeMax: '',
      amountRangeMin: '',
      amountRangeMax: '',
      numberOfLevels: '2',
      approvalLevels: [
        {
          level: 1,
          approverType: 'role' as 'role' | 'manager' | 'user',
          approverRoleId: '',
          approverUserId: '',
          timeoutHours: '24'
        },
        {
          level: 2,
          approverType: 'role' as 'role' | 'manager' | 'user',
          approverRoleId: '',
          approverUserId: '',
          timeoutHours: '48'
        }
      ]
    });
    setIsMatrixEditMode(false);
    setEditingMatrix(null);
  };

  const handleDeleteClick = (permission: DiscountPermission) => {
    setPermissionToDelete(permission);
    setShowDeleteDialog(true);
  };

  const handleEditPermission = (permission: DiscountPermission) => {
    setEditingPermission(permission);
    setIsEditMode(true);
    setNewPermission({
      permissionType: permission.permissionType,
      entityId: permission.entityId?.toString() || '',
      maxDiscountPercentage: permission.maxDiscountPercentage,
      maxDiscountAmount: permission.maxDiscountAmount?.toString() || '',
      requiresApprovalAbove: permission.requiresApprovalAbove || ''
    });
    setShowCreateDialog(true);
  };

  const handleNumberOfLevelsChange = (value: string) => {
    const levels = parseInt(value);
    const currentLevels = newMatrix.approvalLevels;
    const updatedLevels = [];

    // Preserve existing levels and add new ones if needed
    for (let i = 1; i <= levels; i++) {
      if (currentLevels[i - 1]) {
        updatedLevels.push(currentLevels[i - 1]);
      } else {
        updatedLevels.push({
          level: i,
          approverType: 'role' as 'role' | 'manager' | 'user',
          approverRoleId: '',
          approverUserId: '',
          timeoutHours: (24 * i).toString() // Incremental timeout
        });
      }
    }

    setNewMatrix(prev => ({
      ...prev,
      numberOfLevels: value,
      approvalLevels: updatedLevels
    }));
  };

  const updateApprovalLevel = (levelIndex: number, field: string, value: string) => {
    setNewMatrix(prev => ({
      ...prev,
      approvalLevels: prev.approvalLevels.map((level, index) => 
        index === levelIndex ? { ...level, [field]: value } : level
      )
    }));
  };

  const handleEditMatrix = (matrix: ApprovalMatrix) => {
    setEditingMatrix(matrix);
    setIsMatrixEditMode(true);
    
    // Create approval levels from legacy fields or use defaults
    const approvalLevels = [];
    
    // Level 1 from required approver
    if (matrix.requiredApproverRole || matrix.requiredApproverUserId) {
      let approverType: 'role' | 'manager' | 'user' = 'role';
      let approverRoleId = '';
      let approverUserId = '';
      
      if (matrix.requiredApproverRole === 'manager') {
        approverType = 'manager';
      } else if (matrix.requiredApproverUserId) {
        approverType = 'user';
        approverUserId = matrix.requiredApproverUserId.toString();
      } else if (matrix.requiredApproverRole) {
        approverType = 'role';
        const role = roles.find(r => r.name === matrix.requiredApproverRole);
        if (role) approverRoleId = role.id.toString();
      }
      
      approvalLevels.push({
        level: 1,
        approverType,
        approverRoleId,
        approverUserId,
        timeoutHours: '24'
      });
    }

    // Level 2 from escalation approver
    if (matrix.escalationApproverRole || matrix.escalationApproverUserId) {
      let escalationApproverType: 'role' | 'manager' | 'user' = 'role';
      let escalationApproverRoleId = '';
      let escalationApproverUserId = '';
      
      if (matrix.escalationApproverRole === 'manager') {
        escalationApproverType = 'manager';
      } else if (matrix.escalationApproverUserId) {
        escalationApproverType = 'user';
        escalationApproverUserId = matrix.escalationApproverUserId.toString();
      } else if (matrix.escalationApproverRole) {
        escalationApproverType = 'role';
        const role = roles.find(r => r.name === matrix.escalationApproverRole);
        if (role) escalationApproverRoleId = role.id.toString();
      }
      
      approvalLevels.push({
        level: 2,
        approverType: escalationApproverType,
        approverRoleId: escalationApproverRoleId,
        approverUserId: escalationApproverUserId,
        timeoutHours: matrix.escalationTimeHours.toString()
      });
    }

    // If no approval levels found, create default
    if (approvalLevels.length === 0) {
      approvalLevels.push({
        level: 1,
        approverType: 'role' as 'role' | 'manager' | 'user',
        approverRoleId: '',
        approverUserId: '',
        timeoutHours: '24'
      });
    }

    setNewMatrix({
      discountRangeMin: matrix.minDiscountPercentage || '',
      discountRangeMax: matrix.maxDiscountPercentage || '',
      amountRangeMin: matrix.minOrderAmount ? (matrix.minOrderAmount / 100).toString() : '',
      amountRangeMax: matrix.maxOrderAmount ? (matrix.maxOrderAmount / 100).toString() : '',
      numberOfLevels: approvalLevels.length.toString(),
      approvalLevels
    });
    setShowMatrixDialog(true);
  };

  const handleConfirmDelete = () => {
    if (permissionToDelete) {
      deletePermissionMutation.mutate(permissionToDelete.id);
    }
  };

  const handleCreatePermission = () => {
    // Map entity ID to the correct field based on permission type
    const entityIdField = `${newPermission.permissionType}Id`;
    const entityValue = parseInt(newPermission.entityId);
    
    const data = {
      permissionType: newPermission.permissionType,
      [entityIdField]: entityValue, // Dynamically set roleId, userId, or teamId
      maxDiscountPercentage: newPermission.maxDiscountPercentage, // Keep as string for numeric fields
      maxDiscountAmount: newPermission.maxDiscountAmount ? parseInt(newPermission.maxDiscountAmount) : null,
      requiresApprovalAbove: newPermission.requiresApprovalAbove || null // Keep as string for numeric fields
    };
    
    if (isEditMode && editingPermission) {
      updatePermissionMutation.mutate({ id: editingPermission.id, data });
    } else {
      createPermissionMutation.mutate(data);
    }
  };

  const handleCreateMatrix = () => {
    // For backward compatibility, map first two levels to legacy fields
    const firstLevel = newMatrix.approvalLevels[0];
    const secondLevel = newMatrix.approvalLevels[1];

    const data = {
      minDiscountPercentage: newMatrix.discountRangeMin,
      maxDiscountPercentage: newMatrix.discountRangeMax,
      minOrderAmount: newMatrix.amountRangeMin ? parseFloat(newMatrix.amountRangeMin) * 100 : null, // Convert to cents
      maxOrderAmount: newMatrix.amountRangeMax ? parseFloat(newMatrix.amountRangeMax) * 100 : null, // Convert to cents
      numberOfLevels: parseInt(newMatrix.numberOfLevels),
      // Legacy fields for backward compatibility (Level 1)
      requiredApproverRole: firstLevel?.approverType === 'role' ? roles.find(r => r.id == firstLevel.approverRoleId)?.name : 
                           firstLevel?.approverType === 'manager' ? 'manager' : null,
      requiredApproverUserId: firstLevel?.approverType === 'user' ? parseInt(firstLevel.approverUserId) : null,
      // Legacy escalation fields (Level 2 if exists, otherwise use Level 1 timeout)
      escalationTimeHours: firstLevel ? parseInt(firstLevel.timeoutHours) : 24,
      escalationApproverRole: secondLevel?.approverType === 'role' ? roles.find(r => r.id == secondLevel.approverRoleId)?.name : 
                              secondLevel?.approverType === 'manager' ? 'manager' : null,
      escalationApproverUserId: secondLevel?.approverType === 'user' ? parseInt(secondLevel.approverUserId) : null,
      requiresBusinessCase: true,
      autoApprovalAllowed: false,
      isActive: true,
      // Include approval levels for the new system
      approvalLevels: newMatrix.approvalLevels.map(level => ({
        level: level.level,
        approverType: level.approverType,
        approverRoleId: level.approverType === 'role' ? parseInt(level.approverRoleId) : null,
        approverUserId: level.approverType === 'user' ? parseInt(level.approverUserId) : null,
        timeoutHours: parseInt(level.timeoutHours),
        isRequired: true,
        allowDelegation: false
      }))
    };
    
    if (isMatrixEditMode && editingMatrix) {
      updateMatrixMutation.mutate({ id: editingMatrix.id, data });
    } else {
      createMatrixMutation.mutate(data);
    }
  };

  const getEntityOptions = () => {
    switch (newPermission.permissionType) {
      case 'role':
        return roles.map((role: any) => ({ 
          id: role.id, 
          name: role.displayName || role.name || 'Unknown Role'
        }));
      case 'user':
        return users.map((user: any) => ({ 
          id: user.id, 
          name: user.firstName && user.lastName 
            ? `${user.firstName} ${user.lastName}` 
            : user.username || user.email || 'Unknown User'
        }));
      case 'team':
        return teams.map((team: any) => ({ 
          id: team.id, 
          name: team.name || 'Unknown Team'
        }));
      default:
        return [];
    }
  };

  return (
    <AppLayout title="Discount Management">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="px-6 py-8">
          {/* Breadcrumb */}
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#">Administration</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Discount Management</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Discount Management</h1>
                <p className="text-gray-600 mt-1">
                  Configure discount permissions and approval workflows
                </p>
              </div>
            </div>
          </div>

      {/* Tabs */}
      <Tabs defaultValue="permissions" className="space-y-6">
        <TabsList>
          <TabsTrigger value="permissions" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Permissions
          </TabsTrigger>
          <TabsTrigger value="approval-matrix" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Approval Matrix
          </TabsTrigger>
        </TabsList>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Discount Permissions
                </CardTitle>
                <Dialog open={showCreateDialog} onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) {
            resetPermissionForm();
          }
        }}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Permission
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                          <Shield className="h-5 w-5" />
                        </div>
                        <div>
                          <DialogTitle className="text-xl font-semibold text-gray-900">
                            {isEditMode ? 'Edit Discount Permission' : 'Create Discount Permission'}
                          </DialogTitle>
                          <DialogDescription className="text-sm text-gray-600 mt-1">
                            {isEditMode 
                              ? 'Modify existing discount limits and approval requirements'
                              : 'Define discount limits and approval requirements for roles, users, or teams'
                            }
                          </DialogDescription>
                        </div>
                      </div>
                    </DialogHeader>
                    
                    <div className="space-y-6 py-4">
                      {/* Permission Type Section */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-blue-600" />
                          <Label className="text-sm font-medium text-gray-900">Permission Type</Label>
                        </div>
                        <Select
                          value={newPermission.permissionType}
                          onValueChange={(value: 'role' | 'user' | 'team') => 
                            setNewPermission(prev => ({ ...prev, permissionType: value, entityId: '' }))
                          }
                        >
                          <SelectTrigger className="h-11">
                            <SelectValue placeholder="Choose permission type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="role">
                              <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-blue-500" />
                                Role-based Permission
                              </div>
                            </SelectItem>
                            <SelectItem value="user">
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-green-500" />
                                Individual User
                              </div>
                            </SelectItem>
                            <SelectItem value="team">
                              <div className="flex items-center gap-2">
                                <Building className="h-4 w-4 text-purple-500" />
                                Team-based Permission
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500 flex items-start gap-1">
                          <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          Role permissions apply to all users with that role, while user permissions are individual
                        </p>
                      </div>
                      
                      {/* Entity Selection */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          {newPermission.permissionType === 'role' && <Shield className="h-4 w-4 text-blue-600" />}
                          {newPermission.permissionType === 'user' && <Users className="h-4 w-4 text-green-600" />}
                          {newPermission.permissionType === 'team' && <Building className="h-4 w-4 text-purple-600" />}
                          <Label className="text-sm font-medium text-gray-900">
                            Select {newPermission.permissionType === 'role' ? 'Role' :
                             newPermission.permissionType === 'user' ? 'User' : 'Team'}
                          </Label>
                        </div>
                        <Select
                          value={newPermission.entityId}
                          onValueChange={(value) => setNewPermission(prev => ({ ...prev, entityId: value }))}
                        >
                          <SelectTrigger className="h-11">
                            <SelectValue placeholder={`Choose ${newPermission.permissionType}...`} />
                          </SelectTrigger>
                          <SelectContent>
                            {(rolesLoading || usersLoading || teamsLoading) ? (
                              <div className="px-3 py-2 text-sm text-gray-500 text-center">
                                <div className="flex items-center gap-2 justify-center">
                                  <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-400" />
                                  Loading {newPermission.permissionType}s...
                                </div>
                              </div>
                            ) : getEntityOptions().length === 0 ? (
                              <div className="px-3 py-2 text-sm text-gray-500 text-center">
                                No {newPermission.permissionType}s available
                              </div>
                            ) : (
                              getEntityOptions().map((option) => (
                                <SelectItem key={option.id} value={option.id.toString()}>
                                  <div className="flex items-center gap-2">
                                    {newPermission.permissionType === 'role' && <Shield className="h-3 w-3 text-blue-500" />}
                                    {newPermission.permissionType === 'user' && <Users className="h-3 w-3 text-green-500" />}
                                    {newPermission.permissionType === 'team' && <Building className="h-3 w-3 text-purple-500" />}
                                    {option.name}
                                  </div>
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                        {getEntityOptions().length === 0 && (
                          <p className="text-xs text-amber-600 flex items-start gap-1">
                            <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                            No {newPermission.permissionType}s found. Please ensure {newPermission.permissionType}s are configured in the system.
                          </p>
                        )}
                      </div>
                      
                      {/* Discount Limits Section */}
                      <div className="border-t pt-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Percent className="h-4 w-4 text-orange-600" />
                          <h3 className="text-sm font-medium text-gray-900">Discount Limits</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-900">Maximum Discount Percentage</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={newPermission.maxDiscountPercentage}
                                onChange={(e) => setNewPermission(prev => ({ 
                                  ...prev, 
                                  maxDiscountPercentage: e.target.value 
                                }))}
                                placeholder="15.00"
                                className="h-11 pr-8"
                              />
                              <Percent className="absolute right-3 top-3.5 h-4 w-4 text-gray-400" />
                            </div>
                            <p className="text-xs text-gray-500">Maximum discount percentage this entity can apply</p>
                          </div>
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-900">Maximum Discount Amount</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={newPermission.maxDiscountAmount}
                                onChange={(e) => setNewPermission(prev => ({ 
                                  ...prev, 
                                  maxDiscountAmount: e.target.value 
                                }))}
                                placeholder="1000.00"
                                className="h-11 pr-8"
                              />
                              <DollarSign className="absolute right-3 top-3.5 h-4 w-4 text-gray-400" />
                            </div>
                            <p className="text-xs text-gray-500">Optional: Maximum absolute discount amount</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Approval Section */}
                      <div className="border-t pt-6">
                        <div className="flex items-center gap-2 mb-4">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <h3 className="text-sm font-medium text-gray-900">Approval Requirements</h3>
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-900">Requires Approval Above</Label>
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={newPermission.requiresApprovalAbove}
                              onChange={(e) => setNewPermission(prev => ({ 
                                ...prev, 
                                requiresApprovalAbove: e.target.value 
                              }))}
                              placeholder="10.00"
                              className="h-11 pr-8"
                            />
                            <Percent className="absolute right-3 top-3.5 h-4 w-4 text-gray-400" />
                          </div>
                          <p className="text-xs text-gray-500">Optional: Discounts above this percentage require approval</p>
                        </div>
                      </div>
                    </div>
                    
                    <DialogFooter className="gap-3 pt-6 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowCreateDialog(false);
                          setIsEditMode(false);
                          setEditingPermission(null);
                          resetPermissionForm();
                        }}
                        className="flex-1 h-11"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={handleCreatePermission}
                        disabled={!newPermission.entityId || !newPermission.maxDiscountPercentage}
                        className="flex-1 h-11 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg"
                      >
                        {createPermissionMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                            Creating...
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4" />
                            {isEditMode ? 'Update Permission' : 'Create Permission'}
                          </div>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {permissionsLoading ? (
                <div>Loading permissions...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Max Discount %</TableHead>
                      <TableHead>Max Amount</TableHead>
                      <TableHead>Approval Above</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {permissions.map((permission: DiscountPermission) => (
                      <TableRow key={permission.id}>
                        <TableCell>
                          <Badge variant="outline">
                            {permission.permissionType}
                          </Badge>
                        </TableCell>
                        <TableCell>{permission.entityName || 'Unknown'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Percent className="h-3 w-3" />
                            {permission.maxDiscountPercentage}
                          </div>
                        </TableCell>
                        <TableCell>
                          {permission.maxDiscountAmount ? (
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              {permission.maxDiscountAmount.toFixed(2)}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">No limit</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {permission.requiresApprovalAbove ? (
                            <div className="flex items-center gap-1">
                              <Percent className="h-3 w-3" />
                              {permission.requiresApprovalAbove}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={permission.isActive ? "default" : "secondary"}>
                            {permission.isActive ? (
                              <CheckCircle className="h-3 w-3 mr-1" />
                            ) : (
                              <AlertCircle className="h-3 w-3 mr-1" />
                            )}
                            {permission.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleEditPermission(permission)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDeleteClick(permission)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Approval Matrix Tab */}
        <TabsContent value="approval-matrix" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Approval Matrix
                </CardTitle>
                <Dialog open={showMatrixDialog} onOpenChange={(open) => {
          setShowMatrixDialog(open);
          if (!open) {
            resetMatrixForm();
          }
        }}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
                    <DialogHeader className="space-y-4 flex-shrink-0">
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-gradient-to-br from-blue-100 to-purple-100 p-3">
                          <Settings className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <DialogTitle className="text-xl font-semibold text-gray-900">
                            {isMatrixEditMode ? 'Edit Approval Rule' : 'Create Approval Rule'}
                          </DialogTitle>
                          <DialogDescription className="text-sm text-gray-600 mt-1">
                            {isMatrixEditMode
                              ? 'Modify existing approval requirements for discount ranges'
                              : 'Define approval requirements for discount ranges to ensure proper authorization'
                            }
                          </DialogDescription>
                        </div>
                      </div>
                    </DialogHeader>
                    
                    <div className="space-y-6 mt-6 flex-1 overflow-y-auto pr-2">
                      {/* Discount Range Section */}
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Percent className="h-4 w-4 text-blue-600" />
                          <h3 className="font-medium text-blue-900">Discount Range Configuration</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm font-medium text-gray-700">
                              Minimum Discount %
                            </Label>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={newMatrix.discountRangeMin}
                              onChange={(e) => setNewMatrix(prev => ({ 
                                ...prev, 
                                discountRangeMin: e.target.value 
                              }))}
                              placeholder="e.g., 10.00"
                              className="mt-1"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Starting percentage for this approval tier
                            </p>
                          </div>
                          <div>
                            <Label className="text-sm font-medium text-gray-700">
                              Maximum Discount %
                            </Label>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={newMatrix.discountRangeMax}
                              onChange={(e) => setNewMatrix(prev => ({ 
                                ...prev, 
                                discountRangeMax: e.target.value 
                              }))}
                              placeholder="e.g., 25.00"
                              className="mt-1"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Maximum percentage for this approval tier
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Primary Approver Section */}
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Users className="h-4 w-4 text-green-600" />
                          <h3 className="font-medium text-green-900">Approval Levels Configuration</h3>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <Label className="text-sm font-medium text-gray-700">
                              Number of Approval Levels
                            </Label>
                            <Select
                              value={newMatrix.numberOfLevels}
                              onValueChange={handleNumberOfLevelsChange}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select number of levels" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">1 Level</SelectItem>
                                <SelectItem value="2">2 Levels</SelectItem>
                                <SelectItem value="3">3 Levels</SelectItem>
                                <SelectItem value="4">4 Levels</SelectItem>
                                <SelectItem value="5">5 Levels</SelectItem>
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500 mt-1">
                              Sequential approval levels required for this discount range
                            </p>
                          </div>

                        </div>
                      </div>

                      {/* Multi-Level Approval Table */}
                      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-4">
                          <Users className="h-4 w-4 text-emerald-600" />
                          <h3 className="font-medium text-emerald-900">Approval Levels Assignment</h3>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-emerald-200">
                                <th className="text-left py-2 px-3 text-sm font-medium text-emerald-900">Level</th>
                                <th className="text-left py-2 px-3 text-sm font-medium text-emerald-900">Approver Type</th>
                                <th className="text-left py-2 px-3 text-sm font-medium text-emerald-900">Approver</th>
                                <th className="text-left py-2 px-3 text-sm font-medium text-emerald-900">Timeout (Hours)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {newMatrix.approvalLevels.map((level, index) => (
                                <tr key={level.level} className="border-b border-emerald-100">
                                  <td className="py-3 px-3">
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center text-xs font-medium">
                                        {level.level}
                                      </div>
                                      <span className="text-sm text-gray-700">Level {level.level}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <Select
                                      value={level.approverType}
                                      onValueChange={(value: 'role' | 'manager' | 'user') => 
                                        updateApprovalLevel(index, 'approverType', value)
                                      }
                                    >
                                      <SelectTrigger className="h-8 text-xs">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="role">Role</SelectItem>
                                        <SelectItem value="manager">Manager</SelectItem>
                                        <SelectItem value="user">Specific User</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </td>
                                  <td className="py-3 px-3">
                                    {level.approverType === 'role' && (
                                      <Select
                                        value={level.approverRoleId}
                                        onValueChange={(value) => 
                                          updateApprovalLevel(index, 'approverRoleId', value)
                                        }
                                      >
                                        <SelectTrigger className="h-8 text-xs">
                                          <SelectValue placeholder="Select role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {roles.map((role: any) => (
                                            <SelectItem key={role.id} value={role.id.toString()}>
                                              {role.displayName || role.name}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                    {level.approverType === 'user' && (
                                      <Select
                                        value={level.approverUserId}
                                        onValueChange={(value) => 
                                          updateApprovalLevel(index, 'approverUserId', value)
                                        }
                                      >
                                        <SelectTrigger className="h-8 text-xs">
                                          <SelectValue placeholder="Select user" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {users.map((user: any) => (
                                            <SelectItem key={user.id} value={user.id.toString()}>
                                              {user.firstName && user.lastName 
                                                ? `${user.firstName} ${user.lastName}`
                                                : user.username || user.email}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                    {level.approverType === 'manager' && (
                                      <div className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                        Direct Manager
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 px-3">
                                    <Input
                                      type="number"
                                      min="1"
                                      max="168"
                                      value={level.timeoutHours}
                                      onChange={(e) => 
                                        updateApprovalLevel(index, 'timeoutHours', e.target.value)
                                      }
                                      className="h-8 text-xs w-20"
                                    />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="mt-3 p-2 bg-emerald-100 rounded-lg">
                          <p className="text-xs text-emerald-800">
                            <AlertCircle className="h-3 w-3 inline mr-1" />
                            Approvals will be processed sequentially from Level 1 to Level {newMatrix.numberOfLevels}. 
                            If a level times out, it will escalate to the next level.
                          </p>
                        </div>
                      </div>


                      {/* Helpful Information */}
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                          <div className="text-xs text-amber-800">
                            <p className="font-medium mb-1">Best Practices:</p>
                            <ul className="space-y-1">
                              <li>• Configure appropriate approval levels for discount ranges</li>
                              <li>• Set reasonable timeout periods (24-72 hours typical)</li>
                              <li>• Ensure ranges don't overlap with existing rules</li>
                              <li>• Sequential levels process in order from Level 1 to final level</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <DialogFooter className="flex gap-3 mt-6 flex-shrink-0 border-t border-gray-200 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowMatrixDialog(false);
                          setIsMatrixEditMode(false);
                          setEditingMatrix(null);
                          resetMatrixForm();
                        }}
                        disabled={createMatrixMutation.isPending || updateMatrixMutation.isPending}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={handleCreateMatrix}
                        disabled={
                          !newMatrix.discountRangeMin || 
                          !newMatrix.discountRangeMax || 
                          newMatrix.approvalLevels.some(level => 
                            (level.approverType === 'role' && !level.approverRoleId) ||
                            (level.approverType === 'user' && !level.approverUserId) ||
                            !level.timeoutHours
                          ) ||
                          createMatrixMutation.isPending ||
                          updateMatrixMutation.isPending
                        }
                        className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                      >
                        {(createMatrixMutation.isPending || updateMatrixMutation.isPending) ? (
                          <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            {isMatrixEditMode ? 'Updating Rule...' : 'Creating Rule...'}
                          </div>
                        ) : (
                          <>
                            {isMatrixEditMode ? <Save className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                            {isMatrixEditMode ? 'Update Rule' : 'Create Approval Rule'}
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {matrixLoading ? (
                <div>Loading approval matrix...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Discount Range</TableHead>
                      <TableHead>Approval Levels</TableHead>
                      <TableHead>Primary Approver</TableHead>
                      <TableHead>Timeout</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvalMatrix.map((rule: ApprovalMatrix) => (
                      <TableRow key={rule.id}>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Percent className="h-3 w-3" />
                            {rule.minDiscountPercentage || '0'}% - {rule.maxDiscountPercentage || '100'}%
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {rule.requiredApproverRole === 'manager' ? (
                              <><Users className="h-3 w-3" />Manager</>
                            ) : rule.requiredApproverRole ? (
                              <><Shield className="h-3 w-3" />{rule.requiredApproverRole}</>
                            ) : rule.requiredApproverUserId ? (
                              <><Building className="h-3 w-3" />Specific User</>
                            ) : (
                              <span className="text-muted-foreground">Not set</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {rule.escalationApproverRole === 'manager' ? (
                              <><Users className="h-3 w-3" />Manager</>
                            ) : rule.escalationApproverRole ? (
                              <><Shield className="h-3 w-3" />{rule.escalationApproverRole}</>
                            ) : rule.escalationApproverUserId ? (
                              <><Building className="h-3 w-3" />Specific User</>
                            ) : (
                              <span className="text-muted-foreground">Auto-escalate</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{rule.escalationTimeHours}h</TableCell>
                        <TableCell>
                          <Badge variant={rule.isActive ? "default" : "secondary"}>
                            {rule.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleEditMatrix(rule)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                setMatrixToDelete(rule);
                                setShowMatrixDeleteDialog(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-red-500 hover:text-red-700" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
          </Tabs>

          {/* Delete Permission Confirmation Dialog */}
          <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
            <DialogContent className="max-w-md">
              <DialogHeader className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-red-100 p-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>
                  <DialogTitle className="text-lg font-semibold text-gray-900">
                    Delete Discount Permission?
                  </DialogTitle>
                </div>
                <DialogDescription className="text-sm text-gray-600 space-y-3">
                  <div>
                    This action will permanently remove the discount permission for{' '}
                    <span className="font-medium text-gray-900">
                      {permissionToDelete?.entityName}
                    </span>
                    .
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <div className="text-sm font-medium text-red-800 mb-2">
                      The following will be permanently removed:
                    </div>
                    <ul className="text-sm text-red-700 space-y-1">
                      <li>• Discount permission ({permissionToDelete?.permissionType})</li>
                      <li>• Maximum discount limit ({permissionToDelete?.maxDiscountPercentage}%)</li>
                      {permissionToDelete?.maxDiscountAmount && (
                        <li>• Amount limit (${permissionToDelete.maxDiscountAmount.toFixed(2)})</li>
                      )}
                      {permissionToDelete?.requiresApprovalAbove && (
                        <li>• Approval threshold ({permissionToDelete.requiresApprovalAbove}%)</li>
                      )}
                      <li>• All associated approval rules and settings</li>
                    </ul>
                  </div>
                  <div className="text-xs text-gray-500">
                    This action cannot be undone.
                  </div>
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDeleteDialog(false)}
                  disabled={deletePermissionMutation.isPending}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleConfirmDelete}
                  disabled={deletePermissionMutation.isPending}
                  className="flex-1 bg-red-600 hover:bg-red-700 focus:ring-red-500"
                >
                  {deletePermissionMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Deleting...
                    </div>
                  ) : (
                    'Delete Permission'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Approval Matrix Confirmation Dialog */}
          <Dialog open={showMatrixDeleteDialog} onOpenChange={setShowMatrixDeleteDialog}>
            <DialogContent className="max-w-md">
              <DialogHeader className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-red-100 p-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>
                  <DialogTitle className="text-lg font-semibold text-gray-900">
                    Delete Approval Matrix Rule?
                  </DialogTitle>
                </div>
                <DialogDescription className="text-gray-600 space-y-2">
                  <p>
                    You are about to permanently delete the approval matrix rule{' '}
                    <span className="font-medium">
                      {matrixToDelete?.name || `${matrixToDelete?.minDiscountPercentage}%-${matrixToDelete?.maxDiscountPercentage}%`}
                    </span>.
                  </p>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-3">
                    <p className="text-sm font-medium text-red-800 mb-2">This action will permanently remove:</p>
                    <ul className="text-sm text-red-700 space-y-1">
                      <li>• The discount approval rule and its conditions</li>
                      <li>• All associated approval workflows and escalation settings</li>
                      <li>• Historical references to this approval matrix</li>
                      <li>• Any pending approvals that depend on this rule</li>
                    </ul>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    <strong>This action cannot be undone.</strong> Consider deactivating the rule instead if you might need it later.
                  </p>
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowMatrixDeleteDialog(false)}
                  disabled={deleteMatrixMutation.isPending}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => matrixToDelete && deleteMatrixMutation.mutate(matrixToDelete.id)}
                  disabled={deleteMatrixMutation.isPending}
                  className="flex-1 bg-red-600 hover:bg-red-700"
                >
                  {deleteMatrixMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Deleting...
                    </div>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Rule
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </AppLayout>
  );
}