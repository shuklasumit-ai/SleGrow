import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Activity, 
  Calendar,
  Clock,
  User,
  FileText,
  Award,
  Mail,
  CheckCircle2,
  Target
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

interface ActivityItem {
  id: string;
  title: string;
  description: string;
  activityType: string;
  completed: boolean;
  pointsEarned?: number;
  createdAt: string;
  completedBy?: number;
  source: string;
  type: 'progression' | 'custom' | 'general';
  templateId?: number;
  executionData?: {
    id?: number;
    status: string;
    pointsEarned?: number;
    notes?: string;
    completedAt?: string;
    templateFieldsData?: Record<string, any>;
    actionExecutions?: Array<{
      actionId: number;
      name: string;
      outcomeAchieved: boolean;
      notes: string;
      action?: any;
    }>;
    emailData?: {
      recipientEmail?: string;
      subject?: string;
      sentAt?: string;
      emailBody?: string;
      messageId?: string;
    };
    [key: string]: any;
  };
}

interface ActivityDetailsDialogProps {
  activity: ActivityItem;
  leadId: number;
  isOpen: boolean;
  onClose: () => void;
  mode: 'view' | 'edit';
}

export function ActivityDetailsDialog({ 
  activity, 
  leadId, 
  isOpen, 
  onClose, 
  mode 
}: ActivityDetailsDialogProps) {
  // Fetch detailed execution data
  const { data: executionDetails, isLoading } = useQuery({
    queryKey: [`/api/lead-progression/execution-details/${activity.executionData?.id}`],
    queryFn: async () => {
      if (!activity.executionData?.id) return null;
      const response = await fetch(`/api/lead-progression/execution-details/${activity.executionData.id}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!activity.executionData?.id && isOpen,
  });

  // Fetch full template structure for all activities with templateId to map field IDs to labels
  const { data: fullTemplate } = useQuery({
    queryKey: [`/api/activity-templates/${activity.templateId}/with-actions`],
    queryFn: async () => {
      const templateId = activity.templateId;
      if (!templateId) return null;
      const response = await fetch(`/api/activity-templates/${templateId}/with-actions`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!activity.templateId && isOpen,
  });

  // Fetch user information
  const { data: userInfo } = useQuery({
    queryKey: [`/api/users/${activity.completedBy}`],
    queryFn: async () => {
      const response = await fetch(`/api/users/${activity.completedBy}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!activity.completedBy && isOpen,
  });

  const activityTypeIcons = {
    'Phone Call': Activity,
    'Email': Mail,
    'Meeting': Target,
    'Demo': Activity,
    'Follow-up': Clock,
    'Activity': Activity,
    'Unknown': Activity,
    default: Activity
  };

  const getActivityIcon = (activityType: string) => {
    const IconComponent = activityTypeIcons[activityType as keyof typeof activityTypeIcons] || activityTypeIcons.default;
    return <IconComponent className="h-4 w-4" />;
  };

  // Map field IDs to labels using template structure
  const mapFieldIdToLabel = (fieldId: string): string => {
    // Use templateData structure from the full template
    const templateStructure = fullTemplate?.templateData || fullTemplate?.structure;
    
    if (!templateStructure?.sections) {
      return fieldId.replace(/_/g, ' ');
    }
    
    for (const section of templateStructure.sections) {
      for (const row of section.rows || []) {
        for (const field of row.fields || []) {
          if (field.id === fieldId) {
            return field.label || fieldId.replace(/_/g, ' ');
          }
        }
      }
    }
    return fieldId.replace(/_/g, ' ');
  };

  // Reconstruct template layout for displaying completed fields
  const reconstructTemplateLayout = (templateFieldsData: Record<string, any>) => {
    const templateStructure = fullTemplate?.templateData || fullTemplate?.structure;
    
    if (!templateStructure?.sections) {
      // Fallback to simple list if no template structure
      return Object.entries(templateFieldsData).map(([key, value]) => ({
        id: key,
        label: mapFieldIdToLabel(key),
        value,
        columnLayout: 1,
        rowId: 'fallback'
      }));
    }

    const layoutFields: Array<{
      id: string;
      label: string;
      value: any;
      columnLayout: number;
      rowId: string;
    }> = [];

    for (const section of templateStructure.sections) {
      for (const row of section.rows || []) {
        for (const field of row.fields || []) {
          if (templateFieldsData.hasOwnProperty(field.id)) {
            layoutFields.push({
              id: field.id,
              label: field.label || mapFieldIdToLabel(field.id),
              value: templateFieldsData[field.id],
              columnLayout: row.columnLayout || 1,
              rowId: row.id
            });
          }
        }
      }
    }

    return layoutFields;
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getActivityIcon(activity.activityType)}
            {mode === 'view' ? 'Activity Details' : 'Edit Activity'}
          </DialogTitle>
          <DialogDescription>
            {activity.title} - {activity.activityType}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Activity className="h-4 w-4 animate-spin mr-2" />
              <span className="text-sm">Loading activity details...</span>
            </div>
          )}
          <div className="space-y-6">
            {/* Activity Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Activity Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Activity Name</label>
                    <p className="text-sm font-semibold">{activity.title}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Type</label>
                    <div className="flex items-center gap-2">
                      {getActivityIcon(activity.activityType)}
                      <Badge variant="secondary" className="text-xs">
                        {activity.activityType}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Status</label>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-600 font-medium">Completed</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Points Earned</label>
                    <div className="flex items-center gap-1">
                      <Award className="h-4 w-4 text-yellow-600" />
                      <span className="text-sm font-semibold text-yellow-600">
                        {executionDetails?.pointsEarned || activity.executionData?.pointsEarned || activity.pointsEarned || 0} points
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600">Description</label>
                  <p className="text-sm text-gray-800 mt-1">{activity.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Completed At</label>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">
                        {format(new Date(activity.createdAt), 'MMM dd, yyyy at hh:mm a')}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Completed By</label>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{userInfo?.username || 'Unknown User'}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Email Details (if email activity) */}
            {activity.activityType === 'Email' && activity.executionData?.emailData && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Email Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-600">To</label>
                    <p className="text-sm">{activity.executionData.emailData.recipientEmail}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Subject</label>
                    <p className="text-sm">{activity.executionData.emailData.subject}</p>
                  </div>
                  {activity.executionData.emailData.sentAt && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Sent At</label>
                      <p className="text-sm">
                        {format(new Date(activity.executionData.emailData.sentAt), 'MMM dd, yyyy at hh:mm a')}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Template Fields */}
            {(() => {
              const templateFieldsData = executionDetails?.templateFieldsData || 
                                       activity.executionData?.templateFieldsData || 
                                       {};
              
              const hasTemplateData = Object.keys(templateFieldsData).length > 0;
              
              console.log('🔍 FRONTEND TEMPLATE DEBUG:', {
                activityId: activity.id,
                hasExecutionDetails: !!executionDetails,
                hasTemplateId: !!activity.templateId,
                templateId: activity.templateId,
                executionDetailsTemplateFields: executionDetails?.templateFieldsData,
                activityExecutionTemplateFields: activity.executionData?.templateFieldsData,
                templateFieldsData,
                hasTemplateData,
                fullTemplate: fullTemplate
              });
              
              // Show template fields section if there's data, otherwise show informational message
              return hasTemplateData || activity.templateId;
            })() && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Template Fields
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const templateFieldsData = executionDetails?.templateFieldsData || activity.executionData?.templateFieldsData || {};
                    const hasTemplateData = Object.keys(templateFieldsData).length > 0;
                    
                    if (!hasTemplateData) {
                      return (
                        <div className="text-center py-6">
                          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-sm text-gray-500 mb-2">No template fields available</p>
                          <p className="text-xs text-gray-400">
                            This activity was completed without using an activity template, or template data was not captured.
                          </p>
                        </div>
                      );
                    }

                    const layoutFields = reconstructTemplateLayout(templateFieldsData);

                    // Group fields by row for proper layout
                    const fieldsByRow = layoutFields.reduce((acc, field) => {
                      const rowId = field.rowId || 'default';
                      if (!acc[rowId]) {
                        acc[rowId] = {
                          fields: [],
                          columnLayout: field.columnLayout
                        };
                      }
                      acc[rowId].fields.push(field);
                      return acc;
                    }, {} as Record<string, { fields: any[], columnLayout: number }>);

                    return (
                      <div className="space-y-4">
                        {Object.entries(fieldsByRow).map(([rowId, rowData]) => (
                          <div 
                            key={rowId}
                            className={`grid gap-4 ${
                              rowData.columnLayout === 2 
                                ? 'grid-cols-1 sm:grid-cols-2' 
                                : 'grid-cols-1'
                            }`}
                          >
                            {rowData.fields.map((field) => (
                              <div key={field.id} className="space-y-2">
                                <label className="text-sm font-medium text-gray-600">
                                  {field.label}
                                </label>
                                <p className="text-sm text-gray-800 bg-gray-50 p-2 rounded">
                                  {typeof field.value === 'object' ? JSON.stringify(field.value, null, 2) : String(field.value)}
                                </p>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            )}

            {/* Action Executions - Show completed actions */}
            {(() => {
              const actionExecutions = executionDetails?.actionExecutions || activity.executionData?.actionExecutions || [];
              const completedActions = actionExecutions.filter((action: any) => action.outcomeAchieved || action.name);
              
              return completedActions.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Completed Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {completedActions.map((action: any, index: number) => (
                        <div key={index} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-sm">{action.action?.name || action.name || 'Action Completed'}</h4>
                            <Badge 
                              variant="default"
                              className="bg-green-100 text-green-800"
                            >
                              Completed
                            </Badge>
                          </div>
                          {(action.action?.description || action.notes) && (
                            <p className="text-xs text-gray-600 mt-1">
                              {action.action?.description || action.notes}
                            </p>
                          )}
                          {action.action?.points && (
                            <div className="flex items-center gap-1 mt-2">
                              <Award className="h-3 w-3 text-yellow-600" />
                              <span className="text-xs text-yellow-600 font-medium">
                                +{action.action.points} points
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })()}

            {/* Notes - Use executionDetails instead of activity.executionData */}
            {(executionDetails?.notes || activity.executionData?.notes) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">
                    {executionDetails?.notes || activity.executionData?.notes || 'No notes provided'}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}