import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  Settings, 
  Users, 
  AlertTriangle, 
  Info,
  Target,
  Clock,
  Award,
  ChevronRight
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { EnhancedActivityExecutionModal } from '../activity-templates/EnhancedActivityExecutionModal';
import type { ActivityTemplateAction } from '../../../../shared/schema';

interface ActivityItem {
  id: number;
  leadId: number;
  activityTypeId: number;
  activityTemplateId?: number;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  completed: boolean;
  completedAt?: string;
  completedBy?: number;
  pointsEarned?: number;
  notes?: string;
  executionData?: any;
  activityType: string;
  type: 'manual' | 'progression';
  source: string;
  createdAt: string;
  updatedAt: string;
}

interface ActivityCompletionDialogProps {
  activity: ActivityItem;
  leadId: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ActivityCompletionDialog({
  activity,
  leadId,
  isOpen,
  onClose,
  onSuccess
}: ActivityCompletionDialogProps) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState('');
  const [showExecutionModal, setShowExecutionModal] = useState(false);
  const [activityActions, setActivityActions] = useState<ActivityTemplateAction[]>([]);

  // Fetch activity template actions if available
  const { data: templateData, isLoading: isLoadingTemplate } = useQuery({
    queryKey: ['/api/activity-templates', activity.activityTemplateId],
    queryFn: () => apiRequest(`/api/activity-templates/${activity.activityTemplateId}`),
    enabled: !!activity.activityTemplateId && isOpen
  });

  // Mutation to complete the activity
  const completeMutation = useMutation({
    mutationFn: async (data: { notes: string; pointsEarned?: number; actionData?: any }) => {
      return apiRequest(`/api/activities/${activity.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: data.notes,
          pointsEarned: data.pointsEarned || 0,
          actionData: data.actionData
        })
      });
    },
    onSuccess: () => {
      toast({
        title: "Activity Completed",
        description: `${activity.title} has been marked as complete.`,
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete activity",
        variant: "destructive"
      });
    }
  });

  const handleSimpleComplete = () => {
    completeMutation.mutate({
      notes,
      pointsEarned: 5 // Default points for simple completion
    });
  };

  const handleAdvancedComplete = () => {
    if (templateData?.actions && templateData.actions.length > 0) {
      setActivityActions(templateData.actions);
      setShowExecutionModal(true);
    } else {
      // No actions available, use simple completion
      handleSimpleComplete();
    }
  };

  const handleExecutionComplete = (completedActions: number[], executionNotes: string, totalPoints: number) => {
    completeMutation.mutate({
      notes: executionNotes || notes,
      pointsEarned: totalPoints,
      actionData: {
        completedActionIds: completedActions,
        executionDate: new Date().toISOString()
      }
    });
    setShowExecutionModal(false);
  };

  const hasActions = templateData?.actions && templateData.actions.length > 0;

  return (
    <>
      <Dialog open={isOpen && !showExecutionModal} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Complete Activity: {activity.title}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Activity Summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  Activity Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Type:</span>
                  <Badge variant="secondary">{activity.activityType}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Created:</span>
                  <span className="text-sm">{new Date(activity.createdAt).toLocaleDateString()}</span>
                </div>
                {activity.description && (
                  <div>
                    <span className="text-sm text-gray-600 block mb-1">Description:</span>
                    <p className="text-sm bg-gray-50 p-2 rounded">{activity.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Template Actions Info */}
            {isLoadingTemplate && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Clock className="h-4 w-4 animate-spin" />
                Loading activity template...
              </div>
            )}

            {templateData && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Settings className="h-4 w-4 text-blue-600" />
                    Template Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Template:</span>
                    <span className="text-sm font-medium">{templateData.name}</span>
                  </div>
                  {hasActions && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Available Actions:</span>
                      <Badge variant="outline" className="bg-green-50 text-green-700">
                        <Award className="h-3 w-3 mr-1" />
                        {templateData.actions.length} action{templateData.actions.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Completion Notes */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Completion Notes (Optional)</label>
              <Textarea
                placeholder="Add any notes about completing this activity..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              
              {hasActions ? (
                <>
                  <Button
                    variant="outline"
                    onClick={handleSimpleComplete}
                    disabled={completeMutation.isPending}
                  >
                    Quick Complete
                  </Button>
                  <Button
                    onClick={handleAdvancedComplete}
                    disabled={completeMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Award className="h-4 w-4 mr-2" />
                    Complete with Actions
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </>
              ) : (
                <Button
                  onClick={handleSimpleComplete}
                  disabled={completeMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {completeMutation.isPending ? 'Completing...' : 'Mark Complete'}
                </Button>
              )}
            </div>

            {/* Info Alert */}
            {hasActions && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  This activity has action points available. Use "Complete with Actions" to earn more progression points, 
                  or "Quick Complete" for basic completion.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Enhanced Activity Execution Modal */}
      {showExecutionModal && (
        <EnhancedActivityExecutionModal
          isOpen={showExecutionModal}
          onClose={() => setShowExecutionModal(false)}
          onComplete={handleExecutionComplete}
          actions={activityActions}
          activityName={activity.title}
          leadName={`Lead #${leadId}`}
        />
      )}
    </>
  );
}