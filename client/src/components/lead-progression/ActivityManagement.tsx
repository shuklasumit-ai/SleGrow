import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Activity, AlertTriangle, CheckCircle, Link2, Shield } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { ManualActivityDialog } from './ManualActivityDialog';

interface ActivityType {
  id: number;
  name: string;
  code: string;
  color: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

interface LeadProgressionPhase {
  id: number;
  name: string;
  code: string;
  description?: string;
  color: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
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

export function ActivityManagement() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ManualProgressionActivity | null>(null);
  const [selectedActivityType, setSelectedActivityType] = useState<number | 'all'>('all');
  const [deleteActivity, setDeleteActivity] = useState<ManualProgressionActivity | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch manual progression data
  const { data: activities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: ['/api/manual-progression/activities'],
    queryFn: () => apiRequest('/api/manual-progression/activities'),
  });

  const { data: activityTypes = [] } = useQuery({
    queryKey: ['/api/activity-types'],
    queryFn: () => apiRequest('/api/activity-types'),
  });

  // Delete mutation for manual progression activities
  const deleteActivityMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/manual-progression/activities/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-types'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/available-activity-types'] });
      toast({ title: "Success", description: "Activity deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to delete activity', variant: "destructive" });
    },
  });

  const isLoading = activitiesLoading;

  const handleEdit = (activity: ManualProgressionActivity) => {
    setEditingActivity(activity);
    setIsDialogOpen(true);
  };

  const handleDelete = (activity: ManualProgressionActivity) => {
    setDeleteActivity(activity);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (deleteActivity) {
      deleteActivityMutation.mutate(deleteActivity.id);
      setIsDeleteDialogOpen(false);
      setDeleteActivity(null);
    }
  };

  // For manual progression, show all available activity types
  const filteredActivities = activities;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Activity Management</h2>
            <p className="text-muted-foreground">Configure activities for each progression phase</p>
          </div>
        </div>
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-100 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Professional Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Manual Activity Management</h2>
              <p className="text-sm text-muted-foreground">Configure activities for manual progression workflow with scoring and templates</p>
            </div>
          </div>
        </div>
        <Button 
          onClick={() => {
            setEditingActivity(null);
            setIsDialogOpen(true);
          }}
          className="bg-orange-600 hover:bg-orange-700 text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Activity
        </Button>
      </div>

      {/* Manual Progression Activities */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 mb-4">
          <Activity className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Available Activity Types</h3>
          <Badge variant="secondary" className="text-xs">
            {filteredActivities.length} activity types
          </Badge>
        </div>
        
        <div className="grid gap-4">
          {filteredActivities.map((activity: any) => (
            <Card 
              key={activity.id} 
              className="hover:shadow-lg transition-all duration-200 border-l-4 hover:border-l-orange-500"
              style={{ borderLeftColor: activity.activityType.color }}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
                        style={{ backgroundColor: activity.activityType.color }}
                      />
                      <h4 className="font-semibold text-lg text-gray-900">{activity.name}</h4>
                      <Badge variant="outline" className="text-xs font-medium">
                        {activity.activityType.code}
                      </Badge>
                      <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-700">
                        {activity.defaultPoints} pts
                      </Badge>
                      {activity.template && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                          <Link2 className="h-3 w-3 mr-1" />
                          {activity.template.name}
                        </Badge>
                      )}
                      {activity.isRequired && (
                        <Badge variant="destructive" className="text-xs">Required</Badge>
                      )}
                      {!activity.isActive && (
                        <Badge variant="secondary" className="text-xs opacity-70">Inactive</Badge>
                      )}
                    </div>
                    {activity.description && (
                      <p className="text-sm text-gray-600 leading-relaxed pl-6">
                        {activity.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-gray-500 pl-6">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Type: {activity.activityType.name}
                      </span>
                      <span>Sort Order: {activity.sortOrder}</span>
                      {activity.template && (
                        <span className="flex items-center gap-1 text-blue-600">
                          <Shield className="h-3 w-3" />
                          Template Linked
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(activity)}
                      className="h-8 px-3 hover:bg-gray-50"
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(activity)}
                      className="h-8 px-3 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {filteredActivities.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Activity className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No activity types available</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Manual Activity Dialog Component */}
      <ManualActivityDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        activityTypes={activityTypes}
        activities={activities}
        activity={editingActivity}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <DialogTitle className="text-left">Delete Activity?</DialogTitle>
                <DialogDescription className="text-left">
                  This action cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          
          <div className="py-4">
            <div className="rounded-md bg-red-50 border border-red-200 p-4">
              <p className="text-sm text-red-800">
                <strong>"{deleteActivity?.name}"</strong> activity will be permanently deleted along with:
              </p>
              <ul className="mt-2 text-sm text-red-700 list-disc list-inside space-y-1">
                <li>All activity executions and completion records</li>
                <li>All points and scoring data associated with this activity</li>
                <li>Any dependency relationships with other activities</li>
                <li>Historical tracking data for leads using this activity</li>
              </ul>
            </div>
          </div>

          <DialogFooter className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={deleteActivityMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteActivityMutation.isPending}
            >
              {deleteActivityMutation.isPending ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Activity
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}