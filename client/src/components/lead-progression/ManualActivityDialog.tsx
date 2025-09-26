import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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

interface ActivityType {
  id: number;
  name: string;
  code: string;
  color: string;
  description?: string;
}

interface ManualProgressionActivity {
  id: number;
  activityTypeId: number;
  name: string;
  description?: string;
  defaultPoints: number;
  isRequired: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  activityType: ActivityType;
  template?: {
    id: number;
    name: string;
    isDefault: boolean;
  } | null;
}

interface ManualActivityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activityTypes: ActivityType[];
  activities: ManualProgressionActivity[];
  activity?: ManualProgressionActivity | null;
}

const manualActivityFormSchema = z.object({
  activityTypeId: z.number().min(1, 'Activity type is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  isRequired: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

type ManualActivityFormData = z.infer<typeof manualActivityFormSchema>;

export function ManualActivityDialog({ 
  open, 
  onOpenChange, 
  activityTypes,
  activities,
  activity 
}: ManualActivityDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!activity;

  const form = useForm<ManualActivityFormData>({
    resolver: zodResolver(manualActivityFormSchema),
    defaultValues: {
      activityTypeId: activity?.activityTypeId || 0,
      name: activity?.name || '',
      description: activity?.description || '',
      isRequired: activity?.isRequired || false,
      isActive: activity?.isActive !== false,
    },
  });

  useEffect(() => {
    if (activity) {
      form.reset({
        activityTypeId: activity.activityTypeId,
        name: activity.name,
        description: activity.description || '',
        isRequired: activity.isRequired,
        isActive: activity.isActive,
      });
    } else {
      form.reset({
        activityTypeId: 0,
        name: '',
        description: '',
        isRequired: false,
        isActive: true,
      });
    }
  }, [activity, form]);

  const createMutation = useMutation({
    mutationFn: async (data: ManualActivityFormData) => {
      return apiRequest('/api/manual-progression/activities', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stats'] });
      toast({ title: "Success", description: "Activity created successfully" });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to create activity', variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: ManualActivityFormData) => {
      return apiRequest(`/api/manual-progression/activities/${activity!.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stats'] });
      toast({ title: "Success", description: "Activity updated successfully" });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to update activity', variant: "destructive" });
    },
  });

  const onSubmit = (data: ManualActivityFormData) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Manual Progression Activity' : 'Create Manual Progression Activity'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Update the activity details below.' 
              : 'Configure a new activity for manual progression.'
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              {/* Activity Type Selection */}
              <FormField
                control={form.control}
                name="activityTypeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Type</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      value={field.value?.toString() || ''}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select activity type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activityTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: type.color }}
                              />
                              {type.name} ({type.code})
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Activity Name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter activity name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter activity description (optional)"
                        className="min-h-[80px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Switches */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="isRequired"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Required Activity</FormLabel>
                        <FormDescription>
                          Must be completed to advance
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
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active</FormLabel>
                        <FormDescription>
                          Available for use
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
            </div>

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                    {isEditing ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  isEditing ? 'Update Activity' : 'Create Activity'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}