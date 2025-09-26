import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Settings, Activity, CheckCircle2, AlertCircle } from 'lucide-react';

interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  requiredActivities?: number[];
}

interface Activity {
  id: number;
  name: string;
  description: string;
  phaseId: number;
  isMandatory: boolean;
  phase: {
    name: string;
    color: string;
  };
}

interface RequiredActivitiesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stage: LeadStage | null;
  phaseId: number;
}

export function RequiredActivitiesDialog({ 
  open, 
  onOpenChange, 
  stage, 
  phaseId 
}: RequiredActivitiesDialogProps) {
  const [selectedActivities, setSelectedActivities] = useState<number[]>([]);

  // Fetch activities for the current phase
  const { data: activities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: ['/api/lead-progression/activities', phaseId],
    queryFn: () => apiRequest(`/api/lead-progression/activities?phaseId=${phaseId}`),
    enabled: open && !!phaseId,
  });

  // Initialize selected activities when stage data changes
  useEffect(() => {
    if (stage && stage.requiredActivities) {
      setSelectedActivities(Array.isArray(stage.requiredActivities) ? stage.requiredActivities : []);
    } else {
      setSelectedActivities([]);
    }
  }, [stage]);

  // Update required activities mutation
  const updateRequiredActivitiesMutation = useMutation({
    mutationFn: async (data: { stageId: number; requiredActivities: number[] }) => {
      return apiRequest(`/api/lead-stages/${data.stageId}/required-activities`, {
        method: 'PUT',
        body: JSON.stringify({ requiredActivities: data.requiredActivities }),
        headers: { 'Content-Type': 'application/json' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-stages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phase-stages'] });
      onOpenChange(false);
      toast({ 
        title: "Success", 
        description: "Required activities updated successfully" 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error?.message || 'Failed to update required activities', 
        variant: "destructive" 
      });
    },
  });

  const handleActivityToggle = (activityId: number) => {
    setSelectedActivities(prev => 
      prev.includes(activityId)
        ? prev.filter(id => id !== activityId)
        : [...prev, activityId]
    );
  };

  const handleSave = () => {
    if (!stage) return;
    
    updateRequiredActivitiesMutation.mutate({
      stageId: stage.id,
      requiredActivities: selectedActivities,
    });
  };

  const handleSelectAll = () => {
    const allActivityIds = activities.map((activity: Activity) => activity.id);
    setSelectedActivities(allActivityIds);
  };

  const handleClearAll = () => {
    setSelectedActivities([]);
  };

  if (!stage) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-brand-blue" />
            Manage Required Activities
          </DialogTitle>
          <DialogDescription>
            Configure which activities must be completed before this stage can be marked as complete.
            Even if the stage's point threshold is met, these activities must be finished.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Stage Information */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: stage.color }}
              />
              <div>
                <h3 className="font-medium">{stage.name}</h3>
                <p className="text-sm text-gray-600">{stage.description}</p>
              </div>
            </div>
            <div className="mt-2">
              <Badge variant="outline" className="text-xs">
                {selectedActivities.length} required activities
              </Badge>
            </div>
          </div>

          {/* Bulk Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
              disabled={selectedActivities.length === activities.length}
            >
              Select All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              disabled={selectedActivities.length === 0}
            >
              Clear All
            </Button>
          </div>

          {/* Activities List */}
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Available Activities in Current Phase
            </Label>
            
            {activitiesLoading ? (
              <div className="text-center py-8 text-gray-500">
                Loading activities...
              </div>
            ) : activities.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No activities available in this phase</p>
                <p className="text-xs">Add activities to the phase first</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {activities.map((activity: Activity) => (
                  <div
                    key={activity.id}
                    className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                      selectedActivities.includes(activity.id)
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <Checkbox
                      checked={selectedActivities.includes(activity.id)}
                      onCheckedChange={() => handleActivityToggle(activity.id)}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{activity.name}</span>
                        {activity.isMandatory && (
                          <Badge variant="destructive" className="text-xs">
                            Mandatory
                          </Badge>
                        )}
                      </div>
                      {activity.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {activity.description}
                        </p>
                      )}
                    </div>
                    {selectedActivities.includes(activity.id) && (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={updateRequiredActivitiesMutation.isPending}
          >
            {updateRequiredActivitiesMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}