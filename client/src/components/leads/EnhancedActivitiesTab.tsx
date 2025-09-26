import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Activity, 
  Calendar, 
  User, 
  Award, 
  Eye, 
  Edit3, 
  Mail, 
  Phone, 
  Users, 
  Monitor, 
  Clock, 
  CheckCircle2,
  Target,
  FileText,
  MessageSquare
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { format } from 'date-fns';
import { UnifiedActivityDialog } from '../activities/UnifiedActivityDialog';
import { ActivityDetailsDialog } from './ActivityDetailsDialog';
import { ActivityCompletionDialog } from '../activities/ActivityCompletionDialog';

interface EnhancedActivitiesTabProps {
  leadId: number;
}

interface ActivityItem {
  id: string;
  title: string;
  description: string;
  type: 'progression' | 'custom' | 'general';
  completed: boolean;
  createdAt: string;
  completedBy?: number;
  pointsEarned?: number;
  activityType: string;
  source: string;
  templateId?: number;
  executionData?: {
    id?: number;
    status: string;
    pointsEarned?: number;
    notes?: string;
    completedAt?: string;
    emailData?: {
      subject: string;
      recipientEmail: string;
      emailBody: string;
      sentAt: string;
      messageId?: string;
    };
    templateFieldsData?: Record<string, any>;
    actionExecutions?: any[];
    [key: string]: any;
  };
}

interface User {
  id: number;
  username: string;
  email: string;
}

const activityTypeIcons = {
  'Phone Call': Phone,
  'Email': Mail,
  'Meeting': Users,
  'Demo': Monitor,
  'Follow-up': Clock,
  'Activity': Activity,
  'Unknown': Activity,
  // Add fallback for any activity type
  default: Activity
};

const activityTypeColors = {
  'Phone Call': 'bg-green-100 text-green-800',
  'Email': 'bg-blue-100 text-blue-800',
  'Meeting': 'bg-purple-100 text-purple-800',
  'Demo': 'bg-yellow-100 text-yellow-800',
  'Follow-up': 'bg-red-100 text-red-800',
  'Activity': 'bg-gray-100 text-gray-800',
  'Unknown': 'bg-gray-100 text-gray-800',
  // Add fallback for any activity type
  default: 'bg-gray-100 text-gray-800'
};

export function EnhancedActivitiesTab({ leadId }: EnhancedActivitiesTabProps) {
  const queryClient = useQueryClient();
  const [viewingActivity, setViewingActivity] = useState<ActivityItem | null>(null);
  const [editingActivity, setEditingActivity] = useState<ActivityItem | null>(null);
  const [completingActivity, setCompletingActivity] = useState<ActivityItem | null>(null);

  // Fetch activities
  const { data: activities = [], isLoading } = useQuery<ActivityItem[]>({
    queryKey: ["/api/leads", leadId, "activities"],
    queryFn: () => apiRequest(`/api/leads/${leadId}/activities`),
    enabled: !!leadId
  });

  // Get unique user IDs from activities
  const userIds = Array.from(new Set(activities.map(activity => activity.completedBy).filter(Boolean)));

  // Fetch users for activity completion info
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users/batch", userIds],
    queryFn: async () => {
      if (userIds.length === 0) return [];
      const userPromises = userIds.map(id => apiRequest(`/api/users/${id}`));
      return Promise.all(userPromises);
    },
    enabled: userIds.length > 0
  });

  const getUserInfo = (userId?: number) => {
    if (!userId) return null;
    return users.find(user => user.id === userId);
  };

  const handleViewActivity = (activity: ActivityItem) => {
    setViewingActivity(activity);
  };

  const handleEditActivity = (activity: ActivityItem) => {
    setEditingActivity(activity);
  };

  const handleCompleteActivity = (activity: ActivityItem) => {
    setCompletingActivity(activity);
  };

  const getActivityIcon = (activityType: string) => {
    const IconComponent = activityTypeIcons[activityType as keyof typeof activityTypeIcons] || activityTypeIcons.default;
    return <IconComponent className="h-4 w-4" />;
  };

  const getActivityTypeColor = (activityType: string) => {
    return activityTypeColors[activityType as keyof typeof activityTypeColors] || activityTypeColors.default;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 animate-spin" />
          <span className="text-sm text-gray-600">Loading activities...</span>
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-12">
        <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Activities Yet</h3>
        <p className="text-sm text-gray-500 mb-4">
          Activities completed in the lead progression flow will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Activities Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Activities</p>
                <p className="text-2xl font-bold text-gray-900">{activities.length}</p>
              </div>
              <Activity className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Points Earned</p>
                <p className="text-2xl font-bold text-green-600">
                  {activities.reduce((total, activity) => total + (activity.pointsEarned || 0), 0)}
                </p>
              </div>
              <Award className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Progression Activities</p>
                <p className="text-2xl font-bold text-purple-600">
                  {activities.filter(activity => activity.type === 'progression').length}
                </p>
              </div>
              <Target className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activities List */}
      <ScrollArea className="h-[600px]">
        <div className="space-y-4">
          {activities.map((activity) => {
            const user = getUserInfo(activity.completedBy);
            const isEmailActivity = activity.activityType === 'Email';
            
            return (
              <Card key={activity.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {getActivityIcon(activity.activityType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                          <span className="truncate">{activity.title}</span>
                          {activity.completed && (
                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                          )}
                        </CardTitle>
                        <CardDescription className="text-sm text-gray-600 mt-1">
                          {activity.description}
                        </CardDescription>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewActivity(activity)}
                        className="h-8 px-3 text-xs"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        View
                      </Button>
                      
                      {/* Mark Complete button for non-completed activities */}
                      {!activity.completed && activity.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleCompleteActivity(activity)}
                          className="h-8 px-3 text-xs bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Mark Complete
                        </Button>
                      )}
                      
                      {activity.type === 'progression' && activity.executionData && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditActivity(activity)}
                          className="h-8 px-3 text-xs"
                        >
                          <Edit3 className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{(() => {
                          try {
                            const date = new Date(activity.createdAt);
                            const formattedDate = date.toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            }) + ' at ' + date.toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true
                            });
                            return formattedDate;
                          } catch (error) {
                            console.error('Date formatting error:', error, activity.createdAt);
                            return 'Invalid Date';
                          }
                        })()}</span>
                      </div>
                      
                      {user && (
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span>{user.username}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        <span>{activity.source}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${getActivityTypeColor(activity.activityType)}`}
                      >
                        {activity.activityType}
                      </Badge>
                      
                      {activity.pointsEarned && activity.pointsEarned > 0 && (
                        <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                          <Award className="h-3 w-3 mr-1" />
                          +{activity.pointsEarned} pts
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Email-specific preview */}
                  {isEmailActivity && activity.executionData?.emailData && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Mail className="h-3 w-3 text-blue-600" />
                        <span className="text-xs font-medium text-blue-800">Email Details</span>
                      </div>
                      <div className="text-xs text-blue-700 space-y-1">
                        <div><strong>To:</strong> {activity.executionData.emailData.recipientEmail}</div>
                        <div><strong>Subject:</strong> {activity.executionData.emailData.subject}</div>
                        {activity.executionData.emailData.sentAt && (
                          <div><strong>Sent:</strong> {format(new Date(activity.executionData.emailData.sentAt), 'MMM dd, yyyy at hh:mm a')}</div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Template fields summary */}
                  {activity.executionData?.templateFieldsData && Object.keys(activity.executionData.templateFieldsData).length > 0 && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="h-3 w-3 text-gray-600" />
                        <span className="text-xs font-medium text-gray-800">Template Fields Completed</span>
                      </div>
                      <div className="text-xs text-gray-600">
                        {Object.keys(activity.executionData.templateFieldsData).length} field(s) completed
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollArea>

      {/* Activity Details Dialog for View/Edit */}
      {viewingActivity && (
        <ActivityDetailsDialog
          activity={viewingActivity}
          leadId={leadId}
          isOpen={!!viewingActivity}
          onClose={() => setViewingActivity(null)}
          mode="view"
        />
      )}

      {editingActivity && (
        <ActivityDetailsDialog
          activity={editingActivity}
          leadId={leadId}
          isOpen={!!editingActivity}
          onClose={() => {
            setEditingActivity(null);
            // Refresh all activities and lead data when closing edit dialog
            queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}/activities`] });
            queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/activity-executions/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/leads`, leadId] });
          }}
          mode="edit"
        />
      )}

      {/* Complete Activity Dialog */}
      {completingActivity && (
        <ActivityCompletionDialog
          activity={completingActivity}
          leadId={leadId}
          isOpen={!!completingActivity}
          onClose={() => setCompletingActivity(null)}
          onSuccess={() => {
            setCompletingActivity(null);
            // Refresh activities list
            queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}/activities`] });
            queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/activity-executions/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/leads`, leadId] });
          }}
        />
      )}
    </div>
  );
}