import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { Activity, Plus, Edit3, Clock, Settings, Target } from 'lucide-react';

interface ActivityType {
  id: number;
  name: string;
  code: string;
}

interface LeadProgressionPhase {
  id: number;
  name: string;
  code: string;
  color: string | null;
}

interface LeadProgressionActivity {
  id: number;
  phaseId: number;
  activityTypeId: number;
  name: string;
  description?: string;
  isMandatory: boolean;
  sortOrder: number;
  isActive: boolean;
  isIndependent?: boolean;
  dependsOnActivityId?: number;
  dependencyType?: string;
  createdAt: string;
}

interface ActivityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phases: LeadProgressionPhase[];
  activities: LeadProgressionActivity[];
  preSelectedPhaseId?: number;
  activity?: LeadProgressionActivity | null;
}

const activityFormSchema = z.object({
  phaseId: z.number().min(1, 'Phase is required'),
  activityTypeId: z.number().min(1, 'Activity type is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  isMandatory: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isIndependent: z.boolean().default(true),
  dependsOnActivityId: z.number().optional(),
  dependencyType: z.string().optional(),
});

type ActivityFormData = z.infer<typeof activityFormSchema>;

export function ActivityDialog({ 
  open, 
  onOpenChange, 
  phases, 
  activities,
  preSelectedPhaseId,
  activity 
}: ActivityDialogProps) {
  const queryClient = useQueryClient();

  // Fetch activity types
  const { data: activityTypes = [] } = useQuery<ActivityType[]>({
    queryKey: ['/api/activity-types'],
    refetchOnWindowFocus: false,
  });

  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: {
      phaseId: 0,
      activityTypeId: 0,
      name: '',
      description: '',
      isMandatory: false,
      isActive: true,
      isIndependent: true,
      dependsOnActivityId: undefined,
      dependencyType: 'completion',
    },
  });

  // Set form values after data is loaded
  useEffect(() => {
    if (activity) {
      form.reset({
        phaseId: activity.phaseId,
        activityTypeId: activity.activityTypeId,
        name: activity.name,
        description: activity.description,
        isMandatory: activity.isMandatory,
        isActive: activity.isActive,
        isIndependent: activity.isIndependent,
        dependsOnActivityId: activity.dependsOnActivityId || undefined,
        dependencyType: activity.dependencyType || 'completion',
      });
    } else if (preSelectedPhaseId && phases.length > 0) {
      form.setValue('phaseId', preSelectedPhaseId);
    } else if (phases.length > 0) {
      form.setValue('phaseId', phases[0].id);
    }
  }, [activity, preSelectedPhaseId, phases, form]);

  // Create mutation
  const createActivityMutation = useMutation({
    mutationFn: async (data: ActivityFormData) => {
      return apiRequest('/api/lead-progression/activities', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          sortOrder: 1, // Will be handled by backend
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities-with-dependencies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities'] });
      onOpenChange(false);
      form.reset();
      toast({
        title: "Success",
        description: "Activity created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || 'Failed to create activity',
        variant: "destructive",
      });
    },
  });

  // Update mutation
  const updateActivityMutation = useMutation({
    mutationFn: async (data: ActivityFormData) => {
      return apiRequest(`/api/lead-progression/activities/${activity?.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities-with-dependencies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities'] });
      onOpenChange(false);
      form.reset();
      toast({
        title: "Success",
        description: "Activity updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || 'Failed to update activity',
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: ActivityFormData) => {
    if (activity) {
      updateActivityMutation.mutate(data);
    } else {
      createActivityMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
        <DialogHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 -m-6 mb-6 rounded-t-lg flex-shrink-0">
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            {activity ? (
              <>
                <Edit3 className="h-5 w-5" />
                Edit Activity
              </>
            ) : (
              <>
                <Plus className="h-5 w-5" />
                Create New Activity
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-blue-100">
            {activity 
              ? 'Update the activity details and configuration.'
              : 'Add a new activity to the selected phase with proper scoring setup.'
            }
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto px-1">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 pb-4">
            {/* Phase Selection Section */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-600" />
                <h3 className="font-medium text-blue-900">Phase Selection</h3>
              </div>
              <FormField
                control={form.control}
                name="phaseId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-blue-800">Target Phase</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      value={field.value.toString()}
                      disabled={!!preSelectedPhaseId}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-white border-blue-300 focus:border-blue-500 focus:ring-blue-500">
                          <SelectValue placeholder="Select phase" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {phases.map((phase) => (
                          <SelectItem key={phase.id} value={phase.id.toString()}>
                            {phase.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {/* Activity Type & Details Section */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-600" />
                <h3 className="font-medium text-gray-900">Activity Details</h3>
              </div>
              <FormField
                control={form.control}
                name="activityTypeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-gray-700">Activity Type</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      value={field.value.toString()}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                          <SelectValue placeholder="Select activity type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activityTypes.map((type) => (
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
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-gray-700">Activity Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Initial Contact Call" 
                        {...field} 
                        className="bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                      />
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
                    <FormLabel className="text-sm text-gray-700">Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Activity description..." 
                        {...field} 
                        rows={3}
                        className="bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {/* Activity Configuration Section */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-orange-600" />
                <h3 className="font-medium text-orange-900">Activity Configuration</h3>
              </div>
              <FormField
                control={form.control}
                name="isIndependent"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-orange-300 bg-white p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base text-gray-900">Independent Activity</FormLabel>
                      <FormDescription className="text-gray-600">
                        This activity can be started without waiting for other activities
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
              <FormField
                control={form.control}
                name="isMandatory"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-orange-300 bg-white p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base text-gray-900">Mandatory Activity</FormLabel>
                      <FormDescription className="text-gray-600">
                        This activity must be completed in the phase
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
            </div>
            
            {/* Show dependency selection only if activity is not independent */}
            {!form.watch('isIndependent') && (
              <>
                <FormField
                  control={form.control}
                  name="dependsOnActivityId"
                  render={({ field }) => {
                    const selectedPhaseId = form.watch('phaseId');
                    const availableActivities = activities.filter(act => 
                      act.phaseId === selectedPhaseId && 
                      act.id !== activity?.id // Don't allow self-dependency
                    );
                    
                    return (
                      <FormItem>
                        <FormLabel>Depends On Activity</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(value ? parseInt(value) : undefined)}
                          value={field.value?.toString() || ''}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select prerequisite activity" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableActivities.length > 0 ? (
                              availableActivities.map((act) => (
                                <SelectItem key={act.id} value={act.id.toString()}>
                                  {act.name}
                                </SelectItem>
                              ))
                            ) : (
                              <div className="px-2 py-1 text-sm text-gray-500">
                                No activities available in this phase
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          This activity will only be available after the selected activity is completed
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                
                <FormField
                  control={form.control}
                  name="dependencyType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dependency Type</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || 'completion'}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="completion">Must Complete First</SelectItem>
                          <SelectItem value="started">Can Start After Prerequisite Starts</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Define how this activity depends on the prerequisite
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
            
            </form>
          </Form>
        </div>
        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          
          <Button 
            onClick={form.handleSubmit(handleSubmit)}
            disabled={createActivityMutation.isPending || updateActivityMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
          >
            {createActivityMutation.isPending || updateActivityMutation.isPending ? (
              <>
                <Clock className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                {activity ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {activity ? 'Update Activity' : 'Create Activity'}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}