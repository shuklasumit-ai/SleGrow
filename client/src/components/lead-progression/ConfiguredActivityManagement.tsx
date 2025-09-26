import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Edit, Trash2, Activity, AlertTriangle, CheckCircle, Link2, Shield, ExternalLink, Info, Settings } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { UnifiedActivityDialog } from '../activities/UnifiedActivityDialog';
import { Link } from 'wouter';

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

interface ConfiguredProgressionActivity {
  id: number;
  phaseId: number;
  activityTypeId: number;
  name: string;
  description?: string;
  pointsValue: number;
  isRequired: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  activityType: ActivityType;
  phase?: LeadProgressionPhase;
}

export function ConfiguredActivityManagement() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ConfiguredProgressionActivity | null>(null);
  const [selectedPhase, setSelectedPhase] = useState<number | 'all'>('all');
  const [deleteActivity, setDeleteActivity] = useState<ConfiguredProgressionActivity | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch system configuration
  const { data: systemConfig, isLoading: systemConfigLoading } = useQuery<{
    id: number;
    phaseUsageMode: string;
    isActive: boolean;
    description: string;
  }>({
    queryKey: ['/api/lead-progression/system-config'],
    refetchOnWindowFocus: false,
  });

  // Fetch configured progression activities
  const { data: activities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: ['/api/lead-progression/activities'],
    queryFn: () => apiRequest('/api/lead-progression/activities'),
  });

  // Fetch phases
  const { data: phases = [], isLoading: phasesLoading } = useQuery<LeadProgressionPhase[]>({
    queryKey: ['/api/lead-progression/phases'],
    refetchOnWindowFocus: false,
  });

  const { data: activityTypes = [] } = useQuery({
    queryKey: ['/api/activity-types'],
    queryFn: () => apiRequest('/api/activity-types'),
  });

  // Delete mutation for configured progression activities
  const deleteActivityMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/lead-progression/activities/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-types'] });
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/stats'] });
      toast({ title: "Success", description: "Activity deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to delete activity', variant: "destructive" });
    },
  });

  const isLoading = systemConfigLoading || activitiesLoading || phasesLoading;

  const handleEdit = (activity: ConfiguredProgressionActivity) => {
    setEditingActivity(activity);
    setIsDialogOpen(true);
  };

  const handleDelete = (activity: ConfiguredProgressionActivity) => {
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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Configured Activity Management</h2>
                <p className="text-sm text-muted-foreground">Configure activities for phase-based lead progression workflow</p>
              </div>
            </div>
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

  // Check system configuration
  if (!systemConfig) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Configured Activity Management</h2>
                <p className="text-sm text-muted-foreground">Configure activities for phase-based lead progression workflow</p>
              </div>
            </div>
          </div>
        </div>
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            System configuration not found. Please set up system configuration first.
            <Link href="/lead-phase-settings">
              <Button variant="outline" size="sm" className="ml-2">
                <ExternalLink className="h-4 w-4 mr-2" />
                Configure System
              </Button>
            </Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Handle stages-only mode
  if (systemConfig.phaseUsageMode === 'stages_only') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Configured Activity Management</h2>
                <p className="text-sm text-muted-foreground">Configure activities for phase-based lead progression workflow</p>
              </div>
            </div>
          </div>
        </div>
        {/* Professional Stage-Only Mode Card */}
        <div className="text-center py-12 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <Activity className="h-16 w-16 mx-auto text-blue-500" />
              <h3 className="text-2xl font-bold">Stage-Only Progression Mode</h3>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-blue-600">Stage-Only</span> progression
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h4 className="font-semibold mb-3 text-left">How it works:</h4>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Activity management is not applicable when using stages without phases
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Configure stages in Stage Config tab or change system configuration to use phases
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Simplified workflow focused on direct stage progression
                </li>
              </ul>
              
              <div className="mt-6 pt-4 border-t">
                <Link href="/lead-phase-settings">
                  <button className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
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

  // Filter phases based on system configuration
  let filteredPhases = phases;
  if (systemConfig.phaseUsageMode === 'system_default') {
    filteredPhases = phases.filter(phase => 
      ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
  } else if (systemConfig.phaseUsageMode === 'custom_phases') {
    filteredPhases = phases.filter(phase => 
      !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
  }

  // Filter activities by phase
  const filteredActivities = selectedPhase === 'all' 
    ? activities.filter((activity: any) => 
        filteredPhases.some(phase => phase.id === activity.phaseId)
      )
    : activities.filter((activity: any) => activity.phaseId === selectedPhase);

  // Get activity count for each phase
  const getActivityCountForPhase = (phaseId: number) => {
    return activities.filter((activity: any) => activity.phaseId === phaseId).length;
  };

  return (
    <div className="space-y-6">
      {/* Enterprise-Grade Professional Header */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 rounded-lg p-6 border">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Configured Activity Management</h2>
                <p className="text-sm text-gray-600">Configure activities for phase-based lead progression workflow with precision and control</p>
              </div>
            </div>
          </div>
          <Button 
            onClick={() => {
              setEditingActivity(null);
              setIsDialogOpen(true);
            }}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 px-6 py-2.5"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Activity
          </Button>
        </div>
      </div>

      {filteredPhases.length === 0 ? (
        <div className="text-center py-12 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <AlertTriangle className="h-16 w-16 mx-auto text-amber-500" />
              <h3 className="text-2xl font-bold">No Phases Available</h3>
              <p className="text-lg text-muted-foreground">
                No phases found for current configuration: <span className="font-semibold text-amber-600">{systemConfig.phaseUsageMode}</span>
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h4 className="font-semibold mb-3 text-left">Next Steps:</h4>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">•</span>
                  Configure phases first before creating activities for this configuration mode
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">•</span>
                  Or change system configuration to use different phase setup
                </li>
              </ul>
              
              <div className="mt-6 pt-4 border-t">
                <Link href="/lead-phase-settings">
                  <button className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-6 py-2.5 rounded-lg font-medium transition-all duration-200 shadow-lg hover:shadow-xl">
                    <ExternalLink className="h-4 w-4" />
                    Manage Phases
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Enterprise-Grade Phase Filter Card */}
          <Card className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-950/50 dark:to-gray-950/50 border shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                    <Shield className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-gray-900">Filter by Phase:</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    variant={selectedPhase === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedPhase('all')}
                    className={`h-9 px-4 transition-all duration-200 ${selectedPhase === 'all' ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md' : 'hover:bg-blue-50'}`}
                  >
                    All Phases
                    <Badge variant="secondary" className="ml-2 bg-white/20 text-current">{activities.filter((a: any) => filteredPhases.some(p => p.id === a.phaseId)).length}</Badge>
                  </Button>
                  {filteredPhases.map((phase) => (
                    <Button
                      key={phase.id}
                      variant={selectedPhase === phase.id ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedPhase(phase.id)}
                      className={`h-9 px-4 transition-all duration-200 ${selectedPhase === phase.id ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md' : 'hover:bg-blue-50'}`}
                    >
                      {phase.name}
                      <Badge variant="secondary" className={`ml-2 ${selectedPhase === phase.id ? 'bg-white/20 text-current' : 'bg-blue-100 text-blue-700'}`}>
                        {getActivityCountForPhase(phase.id)}
                      </Badge>
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Enterprise-Grade Activities Section */}
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 rounded-lg p-4 border">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
                  <Activity className="h-4 w-4" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedPhase === 'all' ? 'All Activities' : `${filteredPhases.find(p => p.id === selectedPhase)?.name} Activities`}
                </h3>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 px-3 py-1 text-sm font-medium">
                  {filteredActivities.length} {filteredActivities.length === 1 ? 'Activity' : 'Activities'}
                </Badge>
              </div>
            </div>
            
            {filteredActivities.length === 0 ? (
              <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/20 dark:to-slate-950/20 rounded-lg border border-dashed">
                <div className="max-w-md mx-auto space-y-4">
                  <Activity className="h-12 w-12 mx-auto text-gray-400" />
                  <h3 className="text-lg font-semibold text-gray-900">No Activities Found</h3>
                  <p className="text-sm text-gray-600">
                    {selectedPhase === 'all' 
                      ? 'No activities have been configured for any phase yet.' 
                      : `No activities configured for ${filteredPhases.find(p => p.id === selectedPhase)?.name} phase.`
                    }
                  </p>
                  <Button 
                    onClick={() => {
                      setEditingActivity(null);
                      setIsDialogOpen(true);
                    }}
                    className="mt-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Activity
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-6">
                {filteredActivities.map((activity: any) => (
                  <Card 
                    key={activity.id} 
                    className="hover:shadow-xl transition-all duration-300 border-l-4 hover:border-l-blue-500 bg-gradient-to-r from-white to-blue-50/30 dark:from-gray-900 dark:to-blue-950/20"
                    style={{ borderLeftColor: activity.activityType?.color || '#3B82F6' }}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-4 h-4 rounded-full border-2 border-white shadow-lg"
                              style={{ backgroundColor: activity.activityType?.color || '#3B82F6' }}
                            />
                            <h4 className="font-bold text-xl text-gray-900">{activity.name}</h4>
                            <div className="flex gap-2">
                              <Badge variant="outline" className="text-xs font-medium border-blue-200 text-blue-700">
                                {activity.activityType?.code || 'N/A'}
                              </Badge>
                              <Badge className="text-xs bg-gradient-to-r from-blue-600 to-cyan-600 text-white">
                                {activity.pointsValue || 0} pts
                              </Badge>
                              {activity.isRequired && (
                                <Badge className="text-xs bg-gradient-to-r from-red-500 to-pink-500 text-white">Required</Badge>
                              )}
                              {!activity.isActive && (
                                <Badge variant="secondary" className="text-xs opacity-70">Inactive</Badge>
                              )}
                            </div>
                          </div>
                          {activity.description && (
                            <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-4 border">
                              <p className="text-sm text-gray-700 leading-relaxed">
                                {activity.description}
                              </p>
                            </div>
                          )}
                          <div className="flex items-center gap-6 text-xs text-gray-600 bg-gray-50 dark:bg-gray-800 rounded-lg px-4 py-2">
                            <span className="flex items-center gap-2">
                              <CheckCircle className="h-3 w-3 text-green-600" />
                              <span className="font-medium">Type:</span> {activity.activityType?.name || 'Unknown'}
                            </span>
                            <span className="flex items-center gap-2">
                              <Activity className="h-3 w-3 text-blue-600" />
                              <span className="font-medium">Phase:</span> {filteredPhases.find(p => p.id === activity.phaseId)?.name || 'Unknown'}
                            </span>
                            <span className="flex items-center gap-2">
                              <Info className="h-3 w-3 text-gray-500" />
                              <span className="font-medium">Order:</span> {activity.sortOrder || 'N/A'}
                            </span>
                            {activity.isRequired && (
                              <span className="flex items-center gap-2 text-red-600">
                                <Shield className="h-3 w-3" />
                                <span className="font-medium">Required Activity</span>
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-6">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(activity)}
                            className="h-9 px-4 hover:bg-blue-50 hover:border-blue-200 transition-all duration-200"
                          >
                            <Edit className="h-3 w-3 mr-2" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(activity)}
                            className="h-9 px-4 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 hover:border-red-300 transition-all duration-200"
                          >
                            <Trash2 className="h-3 w-3 mr-2" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Unified Activity Dialog Component */}
      <UnifiedActivityDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        leadId="0" 
        mode={editingActivity ? 'edit' : 'create'}
        activityId={editingActivity?.id}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities-with-dependencies'] });
          queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities'] });
        }}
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