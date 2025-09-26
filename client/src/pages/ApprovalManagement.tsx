import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  Settings, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  User,
  Target,
  Layers,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Building,
  UserCheck,
  Clock,
  Filter,
  Shield,
  FileText
} from 'lucide-react';
import { ConditionBuilder, type ConditionGroup } from '@/components/approval/ConditionBuilder';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// Form schemas
const approvalTypeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  entityType: z.string().min(1, 'Entity type is required'),
  isActive: z.boolean().default(true),
});

const approvalRuleSchema = z.object({
  approvalTypeId: z.number(),
  ruleName: z.string().min(1, 'Rule name is required'),
  description: z.string().optional(),
  conditions: z.union([z.string(), z.array(z.any())]).optional(), // Allow both string and array
  requiresApproval: z.boolean().default(true),
  numberOfLevels: z.number().min(1).max(10),
  escalationTimeHours: z.number().min(1).default(24),
  priority: z.number().min(1).default(1),
  isActive: z.boolean().default(true),
});

const approvalLevelSchema = z.object({
  ruleId: z.number(),
  level: z.number().min(1),
  approverType: z.enum(['user', 'role', 'team']),
  approverUserId: z.number().optional(),
  approverRoleId: z.number().optional(),
  approverTeamId: z.number().optional(),
  requiresAllApprovers: z.boolean().default(false),
  escalationTimeHours: z.number().min(1).default(24),
});

export default function ApprovalManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [activeTab, setActiveTab] = useState('types');
  const [showTypeDialog, setShowTypeDialog] = useState(false);
  const [showRuleDialog, setShowRuleDialog] = useState(false);
  const [ruleConditions, setRuleConditions] = useState<ConditionGroup[]>([]);
  const [selectedApprovalTypeId, setSelectedApprovalTypeId] = useState<number | null>(null);
  const [editingType, setEditingType] = useState<any>(null);
  const [editingRule, setEditingRule] = useState<any>(null);
  const [editingLevel, setEditingLevel] = useState<any>(null);
  const [approvalLevels, setApprovalLevels] = useState([
    {
      level: 1,
      approverType: 'role' as 'role' | 'user' | 'team',
      approverRoleId: '',
      approverUserId: '',
      approverTeamId: '',
      timeoutHours: '24'
    },
    {
      level: 2,
      approverType: 'role' as 'role' | 'user' | 'team',
      approverRoleId: '',
      approverUserId: '',
      approverTeamId: '',
      timeoutHours: '48'
    }
  ]);

  // Fetch data
  const { data: approvalTypes = [], isLoading: typesLoading } = useQuery({
    queryKey: ['approval-types'],
    queryFn: () => apiRequest('/api/approvals/types')
  });

  const { data: approvalRules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['approval-rules'],
    queryFn: () => apiRequest('/api/approvals/rules'),
    enabled: activeTab === 'rules'
  });


  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiRequest('/api/users')
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['/api/rbac/roles'],
    queryFn: () => apiRequest('/api/rbac/roles')
  });

  // Forms
  const typeForm = useForm({
    resolver: zodResolver(approvalTypeSchema),
    defaultValues: {
      name: '',
      description: '',
      entityType: '',
      isActive: true,
    },
  });

  const ruleForm = useForm({
    resolver: zodResolver(approvalRuleSchema),
    defaultValues: {
      approvalTypeId: 0,
      ruleName: '',
      description: '',
      conditions: '{}',
      requiresApproval: true,
      numberOfLevels: 1,
      escalationTimeHours: 24,
      priority: 1,
      isActive: true,
    },
  });


  // Mutations
  const createTypeMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/approvals/types', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-types'] });
      setShowTypeDialog(false);
      typeForm.reset();
      toast({ title: 'Approval type created successfully' });
    },
    onError: () => {
      toast({ title: 'Error creating approval type', variant: 'destructive' });
    }
  });

  const createRuleMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/approvals/rules', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      setShowRuleDialog(false);
      ruleForm.reset();
      setRuleConditions([]);
      // Reset approval levels to default
      setApprovalLevels([
        {
          level: 1,
          approverType: 'role',
          approverRoleId: '',
          approverUserId: '',
          approverTeamId: '',
          timeoutHours: '24'
        },
        {
          level: 2,
          approverType: 'role',
          approverRoleId: '',
          approverUserId: '',
          approverTeamId: '',
          timeoutHours: '48'
        }
      ]);
      toast({ title: 'Approval rule created successfully' });
    },
    onError: () => {
      toast({ title: 'Error creating approval rule', variant: 'destructive' });
    }
  });


  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/approvals/types/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-types'] });
      setShowTypeDialog(false);
      setEditingType(null);
      typeForm.reset();
      toast({ title: 'Approval type updated successfully' });
    },
    onError: () => {
      toast({ title: 'Error updating approval type', variant: 'destructive' });
    }
  });

  const deleteTypeMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/approvals/types/${id}`, {
      method: 'DELETE'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-types'] });
      toast({ title: 'Approval type deleted successfully' });
    },
    onError: (error: any) => {
      console.error('Delete error:', error);
      toast({ 
        title: 'Error deleting approval type', 
        description: error?.message || 'An unexpected error occurred',
        variant: 'destructive' 
      });
    }
  });

  const updateRuleMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/approvals/rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: (updatedRule: any) => {
      console.log('Rule updated successfully:', updatedRule);
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      setShowRuleDialog(false);
      setEditingRule(null);
      ruleForm.reset();
      setRuleConditions([]);
      toast({ title: 'Approval rule updated successfully' });
    },
    onError: (error: any) => {
      console.error('Error updating approval rule:', error);
      toast({ 
        title: 'Error updating approval rule', 
        description: error?.message || 'An unexpected error occurred',
        variant: 'destructive' 
      });
    }
  });

  const deleteRuleMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/approvals/rules/${id}`, {
      method: 'DELETE'
    }),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      queryClient.invalidateQueries({ queryKey: ['approval-levels'] });
      const deletedLevels = data?.deletedLevelsCount || 0;
      toast({ 
        title: 'Approval rule deleted successfully',
        description: deletedLevels > 0 ? `Also deleted ${deletedLevels} associated approval level(s)` : undefined
      });
    },
    onError: (error: any) => {
      console.error('Delete rule error:', error);
      toast({ 
        title: 'Error deleting approval rule', 
        description: error?.message || 'An unexpected error occurred',
        variant: 'destructive' 
      });
    }
  });

  const handleCreateType = (data: any) => {
    if (editingType) {
      updateTypeMutation.mutate({ id: editingType.id, data });
    } else {
      createTypeMutation.mutate(data);
    }
  };

  const handleEditType = (type: any) => {
    setEditingType(type);
    typeForm.reset({
      name: type.name,
      description: type.description || '',
      entityType: type.entityType,
      isActive: type.isActive,
    });
    setShowTypeDialog(true);
  };

  const handleDeleteType = (id: number) => {
    deleteTypeMutation.mutate(id);
  };

  const handleCreateRule = (data: any) => {
    try {
      // Convert conditions to JSON string and include approval levels
      const ruleData = {
        ...data,
        conditions: JSON.stringify(ruleConditions),
        approvalLevels: approvalLevels.slice(0, data.numberOfLevels).map(level => ({
          level: level.level,
          approverType: level.approverType,
          approverRoleId: level.approverRoleId ? parseInt(level.approverRoleId) : null,
          approverUserId: level.approverUserId ? parseInt(level.approverUserId) : null,
          approverTeamId: level.approverTeamId ? parseInt(level.approverTeamId) : null,
          escalationTimeHours: parseInt(level.timeoutHours)
        }))
      };
      
      console.log('Submitting rule data:', ruleData);
      console.log('Editing rule:', editingRule);
      
      if (editingRule) {
        console.log('Updating rule with ID:', editingRule.id);
        updateRuleMutation.mutate({ id: editingRule.id, data: ruleData });
      } else {
        console.log('Creating new rule');
        createRuleMutation.mutate(ruleData);
      }
    } catch (error) {
      console.error('Error in handleCreateRule:', error);
      toast({ 
        title: 'Error saving rule', 
        description: 'Failed to save approval rule.',
        variant: 'destructive' 
      });
    }
  };

  const handleEditRule = (rule: any) => {
    setEditingRule(rule);
    
    // Set the approval type first
    setSelectedApprovalTypeId(rule.approvalTypeId);
    
    // Parse conditions back to objects
    let parsedConditions = [];
    try {
      let conditions = rule.conditions;
      
      // Handle potential double-encoding
      if (typeof conditions === 'string') {
        conditions = JSON.parse(conditions);
      }
      
      // If it's still a string, parse again (double-encoded)
      if (typeof conditions === 'string') {
        conditions = JSON.parse(conditions);
      }
      
      console.log('Parsed conditions:', conditions);
      parsedConditions = Array.isArray(conditions) ? conditions : [];
      setRuleConditions(parsedConditions);
    } catch (error) {
      console.error('Failed to parse conditions:', error, rule.conditions);
      setRuleConditions([]);
    }
    
    // Load existing approval levels or create defaults
    const loadApprovalLevels = async () => {
      try {
        const levels = await apiRequest(`/api/approvals/rules/${rule.id}/levels`);
        if (levels && levels.length > 0) {
          const formattedLevels = levels.map((level: any) => ({
            level: level.level,
            approverType: level.approverType,
            approverRoleId: level.approverRoleId?.toString() || '',
            approverUserId: level.approverUserId?.toString() || '',
            approverTeamId: level.approverTeamId?.toString() || '',
            timeoutHours: level.escalationTimeHours?.toString() || '24'
          }));
          setApprovalLevels(formattedLevels);
        } else {
          // Create default levels based on numberOfLevels
          handleNumberOfLevelsChange(rule.numberOfLevels.toString());
        }
      } catch (error) {
        console.error('Error loading approval levels:', error);
        // Create default levels based on numberOfLevels
        handleNumberOfLevelsChange(rule.numberOfLevels.toString());
      }
    };
    
    // Reset form with all values including the approval type
    ruleForm.reset({
      approvalTypeId: rule.approvalTypeId,
      ruleName: rule.ruleName,
      description: rule.description || '',
      conditions: typeof rule.conditions === 'string' ? rule.conditions : JSON.stringify(rule.conditions || []),
      requiresApproval: rule.requiresApproval,
      numberOfLevels: rule.numberOfLevels,
      escalationTimeHours: rule.escalationTimeHours,
      priority: rule.priority,
      isActive: rule.isActive,
    });
    
    loadApprovalLevels();
    setShowRuleDialog(true);
  };

  const handleDeleteRule = (id: number) => {
    deleteRuleMutation.mutate(id);
  };


  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge variant="outline" className="text-green-600 border-green-600">
        <CheckCircle className="h-3 w-3 mr-1" />Active
      </Badge>
    ) : (
      <Badge variant="outline" className="text-red-600 border-red-600">
        <XCircle className="h-3 w-3 mr-1" />Inactive
      </Badge>
    );
  };

  const getApproverIcon = (type: string) => {
    switch (type) {
      case 'user': return <User className="h-4 w-4" />;
      case 'role': return <UserCheck className="h-4 w-4" />;
      case 'team': return <Users className="h-4 w-4" />;
      default: return <User className="h-4 w-4" />;
    }
  };

  // Helper functions for dynamic approval levels management
  const handleNumberOfLevelsChange = (value: string) => {
    const levels = parseInt(value);
    const currentLevels = approvalLevels;
    const updatedLevels = [];

    // Preserve existing levels and add new ones if needed
    for (let i = 1; i <= levels; i++) {
      if (currentLevels[i - 1]) {
        updatedLevels.push({...currentLevels[i - 1], level: i});
      } else {
        updatedLevels.push({
          level: i,
          approverType: 'role' as 'role' | 'user' | 'team',
          approverRoleId: '',
          approverUserId: '',
          approverTeamId: '',
          timeoutHours: (24 * i).toString() // Incremental timeout
        });
      }
    }

    setApprovalLevels(updatedLevels);
  };

  const updateApprovalLevel = (levelIndex: number, field: string, value: string) => {
    setApprovalLevels(prev => 
      prev.map((level, index) => 
        index === levelIndex ? { ...level, [field]: value } : level
      )
    );
  };

  return (
    <AppLayout title="Approval Management">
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
                <BreadcrumbLink href="#">Approvals</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Management</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                  <Settings className="h-8 w-8" />
                  Approval Management
                </h1>
                <p className="text-gray-600 mt-1">
                  Configure approval types, rules, and hierarchy levels
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="types" className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Approval Types
              </TabsTrigger>
              <TabsTrigger value="rules" className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Rules & Hierarchy
              </TabsTrigger>
            </TabsList>

            {/* Approval Types Tab */}
            <TabsContent value="types" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Approval Types
                    </CardTitle>
                    <Dialog open={showTypeDialog} onOpenChange={(open) => {
                      setShowTypeDialog(open);
                      if (!open) {
                        setEditingType(null);
                        typeForm.reset();
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Type
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>{editingType ? 'Edit Approval Type' : 'Create Approval Type'}</DialogTitle>
                          <DialogDescription>
                            {editingType ? 'Update the approval type details' : 'Define a new approval type for different entities'}
                          </DialogDescription>
                        </DialogHeader>
                        <Form {...typeForm}>
                          <form onSubmit={typeForm.handleSubmit(handleCreateType)} className="space-y-4">
                            <FormField
                              control={typeForm.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g. High Value Quote Approval" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={typeForm.control}
                              name="description"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Description</FormLabel>
                                  <FormControl>
                                    <Textarea placeholder="Description of this approval type..." {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={typeForm.control}
                              name="entityType"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Entity Type</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select entity type" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="quote">Quote</SelectItem>
                                      <SelectItem value="proposal">Proposal</SelectItem>
                                      <SelectItem value="discount">Discount</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={typeForm.control}
                              name="isActive"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                  <div className="space-y-0.5">
                                    <FormLabel className="text-base">Active</FormLabel>
                                    <FormDescription>Enable this approval type</FormDescription>
                                  </div>
                                  <FormControl>
                                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <DialogFooter>
                              <Button type="button" variant="outline" onClick={() => setShowTypeDialog(false)}>
                                Cancel
                              </Button>
                              <Button type="submit" disabled={createTypeMutation.isPending || updateTypeMutation.isPending}>
                                {editingType ? 'Update Type' : 'Create Type'}
                              </Button>
                            </DialogFooter>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {typesLoading ? (
                    <div>Loading approval types...</div>
                  ) : approvalTypes.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No approval types configured</p>
                      <p className="text-sm">Create your first approval type to get started.</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Entity Type</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {approvalTypes.map((type: any) => (
                          <TableRow key={type.id}>
                            <TableCell className="font-medium">{type.name}</TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="capitalize">{type.entityType || 'Missing'}</Badge>
                            </TableCell>
                            <TableCell>{type.description || 'No description'}</TableCell>
                            <TableCell>{getStatusBadge(type.isActive)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" onClick={() => handleEditType(type)}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <ConfirmationDialog
                                  trigger={
                                    <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  }
                                  title="Delete Approval Type?"
                                  description="Are you sure you want to delete this approval type? This action cannot be undone."
                                  consequences={[
                                    "All approval rules associated with this type",
                                    "All approval levels and hierarchy settings",
                                    "All historical approval records"
                                  ]}
                                  onConfirm={() => handleDeleteType(type.id)}
                                  isLoading={deleteTypeMutation.isPending}
                                  destructive
                                />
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

            {/* Rules Tab */}
            <TabsContent value="rules" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="h-5 w-5" />
                      Approval Rules & Conditions
                    </CardTitle>
                    <Dialog open={showRuleDialog} onOpenChange={(open) => {
                      setShowRuleDialog(open);
                      if (!open) {
                        ruleForm.reset();
                        setRuleConditions([]);
                        setSelectedApprovalTypeId(null);
                        setEditingRule(null);
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button disabled={approvalTypes.length === 0}>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Rule
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>{editingRule ? 'Edit Approval Rule' : 'Create Approval Rule'}</DialogTitle>
                          <DialogDescription>
                            {editingRule ? 'Update the approval rule configuration' : 'Define conditions that trigger approval requests'}
                          </DialogDescription>
                        </DialogHeader>
                        <Form {...ruleForm}>
                          <form onSubmit={ruleForm.handleSubmit(handleCreateRule, (errors) => {
                            console.log('Form validation errors:', errors);
                            toast({
                              title: 'Form validation failed',
                              description: 'Please check the form fields for errors',
                              variant: 'destructive'
                            });
                          })} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <FormField
                                control={ruleForm.control}
                                name="approvalTypeId"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Approval Type</FormLabel>
                                    <Select 
                                      value={field.value ? field.value.toString() : ''}
                                      onValueChange={(value) => {
                                        const typeId = parseInt(value);
                                        field.onChange(typeId);
                                        setSelectedApprovalTypeId(typeId);
                                        if (!editingRule) {
                                          setRuleConditions([]); // Reset conditions only when creating new rule
                                        }
                                      }}
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        {approvalTypes.map((type: any) => (
                                          <SelectItem key={type.id} value={type.id.toString()}>
                                            {type.name}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={ruleForm.control}
                                name="priority"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Priority</FormLabel>
                                    <FormControl>
                                      <Input type="number" min="1" {...field} onChange={(e) => field.onChange(parseInt(e.target.value))} />
                                    </FormControl>
                                    <FormDescription>Higher numbers = higher priority</FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                            <FormField
                              control={ruleForm.control}
                              name="ruleName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Rule Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g. High Value Quote Rule" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={ruleForm.control}
                              name="description"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Description</FormLabel>
                                  <FormControl>
                                    <Textarea placeholder="Description of when this rule applies..." {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div>
                              <ConditionBuilder
                                approvalType={selectedApprovalTypeId ? approvalTypes?.find(t => t.id === selectedApprovalTypeId)?.entityType || 'quote' : 'quote'}
                                conditions={ruleConditions}
                                onChange={setRuleConditions}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <FormField
                                control={ruleForm.control}
                                name="priority"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Priority</FormLabel>
                                    <FormControl>
                                      <Input type="number" min="1" {...field} onChange={(e) => field.onChange(parseInt(e.target.value))} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                            <div className="flex items-center space-x-4">
                              <FormField
                                control={ruleForm.control}
                                name="requiresApproval"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                                    <FormControl>
                                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                                    </FormControl>
                                    <FormLabel>Requires Approval</FormLabel>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={ruleForm.control}
                                name="isActive"
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                                    <FormControl>
                                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                                    </FormControl>
                                    <FormLabel>Active</FormLabel>
                                  </FormItem>
                                )}
                              />
                            </div>

                            {/* Approval Levels Configuration */}
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
                              <div className="flex items-center gap-2 mb-4">
                                <Users className="h-5 w-5 text-green-600" />
                                <h3 className="font-semibold text-green-900">Approval Levels Configuration</h3>
                              </div>
                              
                              <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Number of Approval Levels</label>
                                <Select
                                  value={ruleForm.watch('numberOfLevels')?.toString() || '2'}
                                  onValueChange={(value) => {
                                    const levels = parseInt(value);
                                    ruleForm.setValue('numberOfLevels', levels);
                                    handleNumberOfLevelsChange(value);
                                  }}
                                >
                                  <SelectTrigger className="w-48">
                                    <SelectValue placeholder="Select levels" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="1">1 Level</SelectItem>
                                    <SelectItem value="2">2 Levels</SelectItem>
                                    <SelectItem value="3">3 Levels</SelectItem>
                                    <SelectItem value="4">4 Levels</SelectItem>
                                    <SelectItem value="5">5 Levels</SelectItem>
                                  </SelectContent>
                                </Select>
                                <p className="text-sm text-green-600 mt-2">
                                  Sequential approval levels required for this discount range
                                </p>
                              </div>
                            </div>

                            {/* Approval Levels Assignment */}
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
                              <div className="flex items-center gap-2 mb-4">
                                <Users className="h-5 w-5 text-green-600" />
                                <h3 className="font-semibold text-green-900">Approval Levels Assignment</h3>
                              </div>
                              
                              <div className="overflow-x-auto">
                                <table className="w-full">
                                  <thead>
                                    <tr className="border-b border-green-200">
                                      <th className="text-left py-3 px-4 text-sm font-semibold text-green-900">Level</th>
                                      <th className="text-left py-3 px-4 text-sm font-semibold text-green-900">Approver Type</th>
                                      <th className="text-left py-3 px-4 text-sm font-semibold text-green-900">Approver</th>
                                      <th className="text-left py-3 px-4 text-sm font-semibold text-green-900">Timeout (Hours)</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {approvalLevels.slice(0, ruleForm.watch('numberOfLevels') || 2).map((level, index) => (
                                      <tr key={`${level.level}-${index}`} className="border-b border-green-100">
                                        <td className="py-4 px-4">
                                          <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                                              {level.level}
                                            </div>
                                            <span className="text-sm font-medium text-gray-700">Level {level.level}</span>
                                          </div>
                                        </td>
                                        <td className="py-4 px-4">
                                          <Select
                                            value={level.approverType}
                                            onValueChange={(value: 'role' | 'user' | 'team') => 
                                              updateApprovalLevel(index, 'approverType', value)
                                            }
                                          >
                                            <SelectTrigger className="h-10 min-w-[120px]">
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="role">Role</SelectItem>
                                              <SelectItem value="user">User</SelectItem>
                                              <SelectItem value="team">Team</SelectItem>
                                            </SelectContent>
                                          </Select>
                                        </td>
                                        <td className="py-4 px-4">
                                          {level.approverType === 'role' && (
                                            <Select
                                              value={level.approverRoleId}
                                              onValueChange={(value) => 
                                                updateApprovalLevel(index, 'approverRoleId', value)
                                              }
                                            >
                                              <SelectTrigger className="h-10 min-w-[160px]">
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
                                              <SelectTrigger className="h-10 min-w-[160px]">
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
                                          {level.approverType === 'team' && (
                                            <div className="text-sm text-gray-600 bg-gray-100 px-3 py-2 rounded-md border min-w-[160px] h-10 flex items-center">
                                              Team Assignment
                                            </div>
                                          )}
                                        </td>
                                        <td className="py-4 px-4">
                                          <Input
                                            type="number"
                                            min="1"
                                            max="168"
                                            value={level.timeoutHours}
                                            onChange={(e) => 
                                              updateApprovalLevel(index, 'timeoutHours', e.target.value)
                                            }
                                            className="h-10 w-24"
                                          />
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                              <div className="mt-4 p-3 bg-green-100 rounded-lg border border-green-200">
                                <div className="flex items-center gap-2">
                                  <div className="w-4 h-4 bg-green-600 rounded-full flex items-center justify-center">
                                    <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  </div>
                                  <p className="text-sm text-green-800 font-medium">
                                    Approvals will be processed sequentially from Level 1 to Level {ruleForm.watch('numberOfLevels') || 2}. If a level times out, it will move to the next level.
                                  </p>
                                </div>
                              </div>
                            </div>

                            <DialogFooter>
                              <Button type="button" variant="outline" onClick={() => {
                                setShowRuleDialog(false);
                                setEditingRule(null);
                                setRuleConditions([]);
                                ruleForm.reset();
                                setApprovalLevels([
                                  {
                                    level: 1,
                                    approverType: 'role',
                                    approverRoleId: '',
                                    approverUserId: '',
                                    approverTeamId: '',
                                    timeoutHours: '24'
                                  },
                                  {
                                    level: 2,
                                    approverType: 'role',
                                    approverRoleId: '',
                                    approverUserId: '',
                                    approverTeamId: '',
                                    timeoutHours: '48'
                                  }
                                ]);
                              }}>
                                Cancel
                              </Button>
                              <Button 
                                type="submit" 
                                disabled={createRuleMutation.isPending || updateRuleMutation.isPending}
                                onClick={(e) => {
                                  console.log('Submit button clicked');
                                  console.log('Form state:', ruleForm.formState);
                                  console.log('Form errors:', ruleForm.formState.errors);
                                  console.log('Form values:', ruleForm.getValues());
                                }}
                              >
                                {editingRule ? 'Update Rule' : 'Create Rule'}
                              </Button>
                            </DialogFooter>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {rulesLoading ? (
                    <div>Loading approval rules...</div>
                  ) : approvalRules.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="mx-auto w-24 h-24 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl flex items-center justify-center mb-6 border border-blue-100">
                        <FileText className="h-10 w-10 text-blue-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-3">No approval rules configured</h3>
                      <p className="text-sm text-gray-500 mb-8 max-w-md mx-auto leading-relaxed">
                        Start building your approval workflow by creating your first approval rule with custom conditions and approval hierarchy.
                      </p>
                      <Button onClick={() => setShowRuleDialog(true)} className="bg-blue-600 hover:bg-blue-700 px-6 py-2.5">
                        <Plus className="h-4 w-4 mr-2" />
                        Create First Rule
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {approvalRules.map((rule: any) => (
                        <Card key={rule.id} className="border border-gray-200 hover:shadow-md transition-shadow duration-200 bg-white">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              {/* Left Section - Rule Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                  <h3 className="text-lg font-semibold text-gray-900 truncate">{rule.ruleName}</h3>
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                                    Priority {rule.priority}
                                  </Badge>
                                  {getStatusBadge(rule.isActive)}
                                </div>
                                <p className="text-sm text-gray-600 mb-2 line-clamp-1">{rule.description}</p>
                                <div className="flex items-center gap-4 text-sm">
                                  <span className="text-gray-500">
                                    {rule.approvalTypeDisplayName || rule.approvalTypeName || 'Unknown'}
                                  </span>
                                  <span className="text-gray-400">•</span>
                                  <span className="text-gray-500">{rule.escalationTimeHours || 24}h timeout</span>
                                </div>
                              </div>

                              {/* Middle Section - Approval Hierarchy */}
                              <div className="flex-1 px-6">
                                <div className="flex items-center gap-2 mb-2">
                                  <Layers className="h-4 w-4 text-blue-600" />
                                  <span className="text-sm font-medium text-gray-700">
                                    {rule.numberOfLevels} Level{rule.numberOfLevels > 1 ? 's' : ''}
                                  </span>
                                </div>
                                {rule.approvalLevels && rule.approvalLevels.length > 0 ? (
                                  <div className="flex items-center gap-2">
                                    {rule.approvalLevels.slice(0, 3).map((level: any, index: number) => {
                                      let approverDisplay = '';
                                      let approverIcon = null;
                                      
                                      if (level.approverType === 'role' && level.approverRoleId) {
                                        const role = roles.find((r: any) => r.id === level.approverRoleId);
                                        approverDisplay = role?.displayName || role?.name || `Role ${level.approverRoleId}`;
                                        approverIcon = <Shield className="h-3 w-3 text-purple-600" />;
                                      } else if (level.approverType === 'user' && level.approverUserId) {
                                        const user = users.find((u: any) => u.id === level.approverUserId);
                                        approverDisplay = user?.username || `User ${level.approverUserId}`;
                                        approverIcon = <User className="h-3 w-3 text-green-600" />;
                                      } else if (level.approverType === 'team') {
                                        approverDisplay = 'Team Lead';
                                        approverIcon = <Users className="h-3 w-3 text-blue-600" />;
                                      }
                                      
                                      return (
                                        <div key={level.id} className="flex items-center gap-1">
                                          <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md border">
                                            <span className="text-xs font-semibold text-blue-600">{level.level}</span>
                                            {approverIcon}
                                            <span className="text-xs text-gray-700 max-w-20 truncate">{approverDisplay}</span>
                                            <span className="text-xs text-gray-500">({level.escalationTimeHours}h)</span>
                                          </div>
                                          {index < Math.min(rule.approvalLevels.length - 1, 2) && (
                                            <div className="text-gray-400">→</div>
                                          )}
                                        </div>
                                      );
                                    })}
                                    {rule.approvalLevels.length > 3 && (
                                      <div className="text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded-md">
                                        +{rule.approvalLevels.length - 3} more
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded border-dashed border border-gray-300">
                                    No hierarchy configured
                                  </div>
                                )}
                              </div>

                              {/* Right Section - Actions */}
                              <div className="flex items-center gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleEditRule(rule)}
                                  className="border-gray-300 hover:bg-gray-50"
                                >
                                  <Edit className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                <ConfirmationDialog
                                  trigger={
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="border-red-200 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-4 w-4 mr-1" />
                                      Delete
                                    </Button>
                                  }
                                  title="Delete Approval Rule?"
                                  description="This action cannot be undone. This will permanently delete the approval rule and all its associated approval levels."
                                  consequences={[
                                    "The approval rule will be permanently removed",
                                    "All approval hierarchy levels for this rule will be deleted",
                                    "Any pending approvals using this rule may be affected",
                                    "This action cannot be reversed"
                                  ]}
                                  onConfirm={() => handleDeleteRule(rule.id)}
                                  isLoading={deleteRuleMutation.isPending}
                                  destructive={true}
                                />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}