import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Edit2, Trash2, GripVertical, Star, Target, Settings, Users, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActivityTemplateAction } from '../../../../shared/schema';

interface ActionManagerProps {
  templateId: number;
}

const actionSchema = z.object({
  name: z.string().min(1, 'Action name is required'),
  description: z.string().optional(),
  points: z.number().min(-100, 'Points cannot be less than -100').max(100, 'Points cannot exceed 100'),
  isRequired: z.boolean().default(false),
  actionType: z.enum(['process', 'outcome']).default('process'),
  actionGroupId: z.string().optional(),
  groupSelectionType: z.enum(['single', 'multiple', 'required_single']).default('single'),
});

type ActionFormData = z.infer<typeof actionSchema>;

export function ActionManager({ templateId }: ActionManagerProps) {
  const [editingAction, setEditingAction] = useState<ActivityTemplateAction | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deletingAction, setDeletingAction] = useState<ActivityTemplateAction | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<ActionFormData>({
    resolver: zodResolver(actionSchema),
    defaultValues: {
      name: '',
      description: '',
      points: 10,
      isRequired: false,
      actionType: 'process',
      actionGroupId: '',
      groupSelectionType: 'single',
    },
  });

  // Fetch template actions
  const { data: actions = [], isLoading } = useQuery<ActivityTemplateAction[]>({
    queryKey: [`/api/activity-templates/${templateId}/actions`],
    queryFn: () => apiRequest(`/api/activity-templates/${templateId}/actions`)
  });

  // Create action mutation
  const createActionMutation = useMutation({
    mutationFn: (data: ActionFormData) => 
      apiRequest(`/api/activity-templates/${templateId}/actions`, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/activity-templates/${templateId}/actions`] });
      queryClient.invalidateQueries({ queryKey: [`/api/activity-templates/${templateId}/points`] });
      toast({ title: 'Action created successfully' });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error creating action', 
        description: error.message || 'Failed to create action',
        variant: 'destructive'
      });
    }
  });

  // Update action mutation
  const updateActionMutation = useMutation({
    mutationFn: ({ actionId, data }: { actionId: number; data: ActionFormData }) =>
      apiRequest(`/api/activity-templates/actions/${actionId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/activity-templates/${templateId}/actions`] });
      queryClient.invalidateQueries({ queryKey: [`/api/activity-templates/${templateId}/points`] });
      toast({ title: 'Action updated successfully' });
      setIsDialogOpen(false);
      setEditingAction(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error updating action', 
        description: error.message || 'Failed to update action',
        variant: 'destructive'
      });
    }
  });

  // Delete action mutation
  const deleteActionMutation = useMutation({
    mutationFn: (actionId: number) =>
      apiRequest(`/api/activity-templates/actions/${actionId}`, {
        method: 'DELETE'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/activity-templates/${templateId}/actions`] });
      queryClient.invalidateQueries({ queryKey: [`/api/activity-templates/${templateId}/points`] });
      toast({ title: 'Action deleted successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error deleting action', 
        description: error.message || 'Failed to delete action',
        variant: 'destructive'
      });
    }
  });

  const handleSubmit = (data: ActionFormData) => {
    if (editingAction) {
      updateActionMutation.mutate({ actionId: editingAction.id, data });
    } else {
      createActionMutation.mutate(data);
    }
  };

  const handleEdit = (action: ActivityTemplateAction) => {
    setEditingAction(action);
    form.reset({
      name: action.name,
      description: action.description || '',
      points: action.points,
      isRequired: action.isRequired || false,
      actionType: (action as any).actionType || 'process',
      actionGroupId: (action as any).actionGroupId || '',
      groupSelectionType: (action as any).groupSelectionType || 'single',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (action: ActivityTemplateAction) => {
    setDeletingAction(action);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (deletingAction) {
      deleteActionMutation.mutate(deletingAction.id);
      setIsDeleteDialogOpen(false);
      setDeletingAction(null);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingAction(null);
    form.reset();
  };

  // Enhanced calculation: Process Actions sum + Maximum single Outcome Action
  const processActions = actions.filter(action => (action as any).actionType !== 'outcome');
  const outcomeActions = actions.filter(action => (action as any).actionType === 'outcome');
  
  const processPoints = processActions.reduce((sum, action) => sum + action.points, 0);
  const maxOutcomePoints = outcomeActions.length > 0 
    ? Math.max(...outcomeActions.map(action => action.points))
    : 0;
  
  const totalPoints = processPoints + maxOutcomePoints;
  
  // Required points calculation using enhanced logic
  const requiredProcessActions = processActions.filter(action => action.isRequired);
  const requiredOutcomeActions = outcomeActions.filter(action => action.isRequired);
  
  const requiredProcessPoints = requiredProcessActions.reduce((sum, action) => sum + action.points, 0);
  const maxRequiredOutcomePoints = requiredOutcomeActions.length > 0 
    ? Math.max(...requiredOutcomeActions.map(action => action.points))
    : 0;
  
  const requiredPoints = requiredProcessPoints + maxRequiredOutcomePoints;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-brand-blue" />
              Actions & Points
            </CardTitle>
            <p className="text-gray-600 text-sm mt-1">
              Define specific actions with point values for this template
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                size="sm" 
                className="bg-brand-blue hover:bg-brand-blue/90"
                onClick={() => setEditingAction(null)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Action
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingAction ? 'Edit Action' : 'Create New Action'}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Action Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter action name..." {...field} />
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
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe what this action involves..."
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="points"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Points (-100 to +100)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="-100" 
                            max="100" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="actionType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Action Type</FormLabel>
                        <FormControl>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select action type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="process">
                                <div className="flex items-center gap-2">
                                  <Settings className="h-4 w-4" />
                                  Process Action (Must be done)
                                </div>
                              </SelectItem>
                              <SelectItem value="outcome">
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="h-4 w-4" />
                                  Outcome Action (Result of activity)
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {form.watch('actionType') === 'outcome' && (
                    <>
                      <FormField
                        control={form.control}
                        name="actionGroupId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Action Group ID (Optional)</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="e.g., call_outcomes, meeting_results"
                                {...field}
                              />
                            </FormControl>
                            <p className="text-xs text-gray-600">
                              Group mutually exclusive outcomes together using the same ID
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="groupSelectionType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Group Selection Type</FormLabel>
                            <FormControl>
                              <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select selection type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="single">Single - Only one can be selected</SelectItem>
                                  <SelectItem value="required_single">Required Single - Exactly one must be selected</SelectItem>
                                  <SelectItem value="multiple">Multiple - Any number can be selected</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                  
                  <FormField
                    control={form.control}
                    name="isRequired"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <div>
                          <FormLabel>Required Action</FormLabel>
                          <p className="text-sm text-gray-600">
                            Must be completed for activity to finish
                          </p>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value || false}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end gap-2 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleDialogClose}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit"
                      disabled={createActionMutation.isPending || updateActionMutation.isPending}
                      className="bg-brand-blue hover:bg-brand-blue/90"
                    >
                      {editingAction ? 'Update Action' : 'Create Action'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Points Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Total Points</div>
            <div className="text-2xl font-bold text-brand-blue">{totalPoints}</div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Process Actions</div>
            <div className="text-2xl font-bold text-green-600">
              {actions.filter(a => (a as any).actionType === 'process' || !(a as any).actionType).length}
            </div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Outcome Actions</div>
            <div className="text-2xl font-bold text-purple-600">
              {actions.filter(a => (a as any).actionType === 'outcome').length}
            </div>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Required Actions</div>
            <div className="text-2xl font-bold text-orange-600">
              {actions.filter(action => action.isRequired).length}
            </div>
          </div>
        </div>

        {/* Actions List */}
        {isLoading ? (
          <div className="text-center py-8">
            <div className="text-gray-500">Loading actions...</div>
          </div>
        ) : actions.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <div className="text-gray-500 text-lg mb-2">No actions defined</div>
            <div className="text-gray-400 text-sm">
              Add actions to create a structured activity template
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {actions.map((action, index) => (
              <div 
                key={action.id}
                className="flex items-center gap-3 p-4 border rounded-lg hover:bg-gray-50"
              >
                <GripVertical className="h-5 w-5 text-gray-400 cursor-move" />
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium">{action.name}</h4>
                    <div className="flex items-center gap-1">
                      {(action as any).actionType === 'outcome' ? (
                        <Badge variant="secondary" className="bg-purple-100 text-purple-700 text-xs">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Outcome
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                          <Settings className="h-3 w-3 mr-1" />
                          Process
                        </Badge>
                      )}
                      {action.isRequired && (
                        <Badge variant="outline" className="text-xs border-orange-300 text-orange-700">
                          Required
                        </Badge>
                      )}
                      {(action as any).actionGroupId && (
                        <Badge variant="outline" className="text-xs border-blue-300 text-blue-700">
                          <Users className="h-3 w-3 mr-1" />
                          {(action as any).actionGroupId}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {action.description && (
                    <p className="text-sm text-gray-600 mb-2">{action.description}</p>
                  )}
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className={`font-medium ${action.points >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {action.points >= 0 ? '+' : ''}{action.points} points
                    </span>
                    {(action as any).actionGroupId && (action as any).groupSelectionType && (
                      <span className="text-xs text-gray-500">
                        {(action as any).groupSelectionType === 'required_single' ? 'Required Single' : 
                         (action as any).groupSelectionType === 'single' ? 'Single Select' : 'Multiple'}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(action)}
                      className="h-8 w-8 p-0"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(action)}
                      className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={confirmDelete}
        title="Delete Action"
        description={`Are you sure you want to delete the action "${deletingAction?.name}"?`}
        confirmText="Delete Action"
        cancelText="Cancel"
        variant="destructive"
        warningText="This action will be permanently removed from the template and cannot be undone. Any lead progression that depends on this action may be affected."
      />
    </Card>
  );
}