import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Plus, Edit, Trash2, Zap, TrendingUp, TrendingDown, Settings } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { Link } from 'wouter';

interface LeadProgressionActivity {
  id: number;
  phaseId: number;
  name: string;
  activityType?: {
    name: string;
    code: string;
  };
}

interface LeadProgressionAction {
  id: number;
  activityId: number;
  name: string;
  description: string | null;
  expectedOutcome: string;
  maxPoints: number | null;
  negativePoints: number | null;
  sortOrder: number | null;
  isActive: boolean | null;
  createdBy: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

interface ActionManagementProps {
  actions: LeadProgressionAction[];
  activities: LeadProgressionActivity[];
}

const actionFormSchema = z.object({
  activityId: z.number().min(1, 'Activity is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  expectedOutcome: z.string().min(1, 'Expected outcome is required'),
  maxPoints: z.number().min(0, 'Max points must be positive').nullable(),
  negativePoints: z.number().min(0, 'Negative points must be positive').nullable(),
  isActive: z.boolean().default(true),
});

type ActionFormData = z.infer<typeof actionFormSchema>;

export function ActionManagement({ actions, activities }: ActionManagementProps) {
  const [editingAction, setEditingAction] = useState<LeadProgressionAction | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<number | 'all'>('all');
  const queryClient = useQueryClient();

  // Fetch system configuration
  const { data: systemConfig, isLoading: configLoading } = useQuery({
    queryKey: ['/api/lead-progression/system-config'],
  });

  const form = useForm<ActionFormData>({
    resolver: zodResolver(actionFormSchema),
    defaultValues: {
      activityId: 0,
      name: '',
      description: '',
      expectedOutcome: '',
      maxPoints: null,
      negativePoints: null,
      isActive: true,
    },
  });

  const createActionMutation = useMutation({
    mutationFn: async (data: ActionFormData) => {
      const activityActions = actions.filter(a => a.activityId === data.activityId);
      return apiRequest('/api/lead-progression/actions', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          sortOrder: activityActions.length + 1,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/actions'] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Action created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create action",
        variant: "destructive",
      });
    },
  });

  const updateActionMutation = useMutation({
    mutationFn: async (data: ActionFormData & { id: number }) => {
      const { id, ...updateData } = data;
      return apiRequest(`/api/lead-progression/actions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/actions'] });
      setIsDialogOpen(false);
      setEditingAction(null);
      form.reset();
      toast({
        title: "Success",
        description: "Action updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update action",
        variant: "destructive",
      });
    },
  });

  const deleteActionMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/lead-progression/actions/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/actions'] });
      toast({
        title: "Success",
        description: "Action deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete action",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (action: LeadProgressionAction) => {
    setEditingAction(action);
    form.reset({
      activityId: action.activityId,
      name: action.name,
      description: action.description || '',
      expectedOutcome: action.expectedOutcome,
      maxPoints: action.maxPoints,
      negativePoints: action.negativePoints,
      isActive: action.isActive ?? true,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (action: LeadProgressionAction) => {
    if (confirm(`Are you sure you want to delete the "${action.name}" action? This action cannot be undone.`)) {
      deleteActionMutation.mutate(action.id);
    }
  };

  const onSubmit = (data: ActionFormData) => {
    if (editingAction) {
      updateActionMutation.mutate({ ...data, id: editingAction.id });
    } else {
      createActionMutation.mutate(data);
    }
  };

  const filteredActions = selectedActivity === 'all' 
    ? actions 
    : actions.filter(a => a.activityId === selectedActivity);

  const groupedActions = activities.reduce((acc, activity) => {
    acc[activity.id] = actions
      .filter(a => a.activityId === activity.id)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    return acc;
  }, {} as Record<number, LeadProgressionAction[]>);

  const getPointsColor = (points: number | null) => {
    if (!points) return 'text-muted-foreground';
    return points > 0 ? 'text-green-600' : 'text-red-600';
  };

  const getPointsIcon = (maxPoints: number | null, negativePoints: number | null) => {
    if (maxPoints && maxPoints > 0) {
      return <TrendingUp className="h-4 w-4 text-green-600" />;
    }
    if (negativePoints && negativePoints > 0) {
      return <TrendingDown className="h-4 w-4 text-red-600" />;
    }
    return <Zap className="h-4 w-4 text-muted-foreground" />;
  };

  // Handle loading state
  if (configLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Action Management</h2>
                <p className="text-sm text-muted-foreground">Configure scoring actions and outcomes for lead progression activities</p>
              </div>
            </div>
          </div>
        </div>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  // Handle stages-only mode
  if (systemConfig?.phaseUsageMode === 'stages_only') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Action Management</h2>
                <p className="text-sm text-muted-foreground">Configure scoring actions and outcomes for lead progression activities</p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center py-12 bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950/20 dark:to-purple-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <Zap className="h-16 w-16 mx-auto text-violet-500" />
              <h3 className="text-2xl font-bold">Stage-Only Progression Mode</h3>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-violet-600">Stage-Only</span> progression
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h4 className="font-semibold mb-3 text-left">How it works:</h4>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-violet-500 font-bold">•</span>
                  Action management is not applicable when using stages without phases
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-500 font-bold">•</span>
                  Scoring actions are managed directly at the stage level instead of activity-based workflows
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-500 font-bold">•</span>
                  Simplified workflow focused on direct stage progression without action-based scoring
                </li>
              </ul>
              
              <div className="mt-6 pt-4 border-t">
                <Link href="/lead-phase-settings">
                  <button className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
                    <Settings className="h-4 w-4" />
                    Change Configuration
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30 rounded-lg p-6 border">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 text-white shadow-lg">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Action Management</h2>
                <p className="text-sm text-gray-600">Configure scoring actions and outcomes for lead progression activities</p>
              </div>
            </div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                onClick={() => {
                  setEditingAction(null);
                  form.reset();
                }}
                className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 px-6 py-2.5"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Action
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>
                  {editingAction ? 'Edit Action' : 'Create New Action'}
                </DialogTitle>
                <DialogDescription>
                  {editingAction 
                    ? 'Update the action details below.' 
                    : 'Add a new point-scoring action to an activity.'
                  }
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="activityId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Activity</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          value={field.value.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select an activity" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {activities.map((activity) => (
                              <SelectItem key={activity.id} value={activity.id.toString()}>
                                {activity.name}
                                {activity.activityType && (
                                  <span className="text-muted-foreground ml-2">
                                    ({activity.activityType.name})
                                  </span>
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Successful Call" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Action description..." 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="expectedOutcome"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expected Outcome</FormLabel>
                        <FormControl>
                          <Input placeholder="Lead responds positively" {...field} />
                        </FormControl>
                        <FormDescription>
                          What should happen when this action is performed successfully
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="maxPoints"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Max Points (Positive)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="10"
                              value={field.value || ''}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                            />
                          </FormControl>
                          <FormDescription>
                            Points awarded for success
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="negativePoints"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Negative Points</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="5"
                              value={field.value || ''}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                            />
                          </FormControl>
                          <FormDescription>
                            Points deducted for failure
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Active</FormLabel>
                          <FormDescription>
                            Make this action available for use
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button 
                      type="submit" 
                      disabled={createActionMutation.isPending || updateActionMutation.isPending}
                    >
                      {editingAction ? 'Update Action' : 'Create Action'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium">Filter by Activity:</label>
        <Select
          value={selectedActivity.toString()}
          onValueChange={(value) => setSelectedActivity(value === 'all' ? 'all' : parseInt(value))}
        >
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Activities</SelectItem>
            {activities.map((activity) => (
              <SelectItem key={activity.id} value={activity.id.toString()}>
                {activity.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Actions List */}
      <div className="space-y-6">
        {actions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10">
              <Zap className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Actions Configured</h3>
              <p className="text-muted-foreground text-center mb-4">
                Create point-scoring actions for your activities to enable progression tracking.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Action
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {filteredActions.map((action) => (
              <Card key={action.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getPointsIcon(action.maxPoints, action.negativePoints)}
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{action.name}</h3>
                          {action.isActive ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </div>
                        {action.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {action.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <span className="text-muted-foreground">
                            Expected: {action.expectedOutcome}
                          </span>
                          <div className="flex items-center gap-2">
                            {action.maxPoints && (
                              <span className={getPointsColor(action.maxPoints)}>
                                +{action.maxPoints} points
                              </span>
                            )}
                            {action.negativePoints && (
                              <span className={getPointsColor(-action.negativePoints)}>
                                -{action.negativePoints} points
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(action)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(action)}
                        disabled={deleteActionMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}