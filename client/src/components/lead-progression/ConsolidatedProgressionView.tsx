import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { UnifiedActivityDialog } from '../activities/UnifiedActivityDialog';
import { toast } from '@/hooks/use-toast';
import { 
  Target, 
  Activity, 
  Zap, 
  CheckCircle, 
  Clock,
  Users,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Plus,
  Settings,
  AlertTriangle
} from 'lucide-react';

interface Phase {
  id: number;
  name: string;
  code: string;
  description: string;
  sortOrder: number;
  color: string;
}

interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  sortOrder: number;
  isBeginStage: boolean;
  isEndStage: boolean;
  requiredActivities?: number[];
}

interface ActivityType {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  icon: string;
}

interface Activity {
  id: number;
  phaseId: number;
  activityTypeId: number;
  name: string;
  description: string;
  pointsValue: number;
  isRequired: boolean;
  sortOrder: number;
  activityType: ActivityType;
}

interface Action {
  id: number;
  activityId: number;
  name: string;
  description: string | null;
  expectedOutcome: string;
  maxPoints: number | null;
  negativePoints: number | null;
  sortOrder: number;
  isActive: boolean | null;
  isRequired?: boolean; // backwards compatibility
}

interface PhaseStageMapping {
  id: number;
  phaseId: number;
  leadStageId: number;
  minPointsToStage: number;
  sortOrder: number;
  phase: Phase;
  leadStage: LeadStage;
}

// Form schemas for enterprise-grade validation
const actionFormSchema = z.object({
  activityId: z.number().min(1, 'Activity is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  expectedOutcome: z.string().min(1, 'Expected outcome is required'),
  maxPoints: z.number().min(0, 'Max points must be positive').nullable(),
  negativePoints: z.number().min(0, 'Negative points must be positive').nullable(),
  isActive: z.boolean().default(true),
});

const activityFormSchema = z.object({
  phaseId: z.number().min(1, 'Phase is required'),
  activityTypeId: z.number().min(1, 'Activity type is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  isMandatory: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const stageMappingFormSchema = z.object({
  phaseId: z.number().min(1, 'Phase is required'),
  stageId: z.number().min(1, 'Lead stage is required'),
  minPointsToStage: z.number().min(0, 'Points must be positive'),
});

type ActionFormData = z.infer<typeof actionFormSchema>;
type ActivityFormData = z.infer<typeof activityFormSchema>;
type StageMappingFormData = z.infer<typeof stageMappingFormSchema>;

export function ConsolidatedProgressionView() {
  const queryClient = useQueryClient();
  const [openPhases, setOpenPhases] = useState<Record<number, boolean>>({});
  const [isAddActivityOpen, setIsAddActivityOpen] = useState(false);
  const [isAddActionOpen, setIsAddActionOpen] = useState(false);
  const [isAddStageOpen, setIsAddStageOpen] = useState(false);
  const [selectedPhaseId, setSelectedPhaseId] = useState<number>(0);
  const [selectedActivityId, setSelectedActivityId] = useState<number>(0);
  const [selectedRequiredActivities, setSelectedRequiredActivities] = useState<number[]>([]);

  // Forms using react-hook-form with proper validation
  const actionForm = useForm<ActionFormData>({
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

  const activityForm = useForm<ActivityFormData>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: {
      phaseId: 0,
      activityTypeId: 0,
      name: '',
      description: '',
      isMandatory: false,
      isActive: true,
    },
  });

  const stageMappingForm = useForm<StageMappingFormData>({
    resolver: zodResolver(stageMappingFormSchema),
    defaultValues: {
      phaseId: 0,
      stageId: 0,
      minPointsToStage: 0,
    },
  });

  // Fetch all data
  const { data: phases = [], isLoading: phasesLoading } = useQuery({
    queryKey: ['/api/lead-progression/phases'],
    queryFn: () => apiRequest('/api/lead-progression/phases'),
  });

  const { data: activities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: ['/api/lead-progression/activities'],
    queryFn: () => apiRequest('/api/lead-progression/activities'),
  });

  const { data: actions = [], isLoading: actionsLoading } = useQuery({
    queryKey: ['/api/lead-progression/actions'],
    queryFn: () => apiRequest('/api/lead-progression/actions'),
  });

  const { data: phaseStageMappings = [], isLoading: mappingsLoading } = useQuery({
    queryKey: ['/api/lead-progression/phase-stages'],
    queryFn: () => apiRequest('/api/lead-progression/phase-stages'),
  });

  // Fetch activity types for dropdown
  const { data: activityTypes = [] } = useQuery({
    queryKey: ['/api/activity-types'],
    queryFn: () => apiRequest('/api/activity-types'),
  });

  // Fetch available lead stages for stage mapping
  const { data: leadStages = [] } = useQuery({
    queryKey: ['/api/lead-stages'],
    queryFn: () => apiRequest('/api/lead-stages'),
  });

  const isLoading = phasesLoading || activitiesLoading || actionsLoading || mappingsLoading;

  // Mutations using proper form data

  const addActionMutation = useMutation({
    mutationFn: async (data: ActionFormData) => {
      const activityActions = actions.filter((a: Action) => a.activityId === data.activityId);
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
      setIsAddActionOpen(false);
      actionForm.reset();
      toast({ title: "Success", description: "Action added successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to add action', variant: "destructive" });
    },
  });

  const addStageMappingMutation = useMutation({
    mutationFn: async (data: StageMappingFormData) => {
      // First add the stage to the phase
      const result = await apiRequest(`/api/lead-progression/phases/${data.phaseId}/stages/${data.stageId}`, {
        method: 'POST',
        body: JSON.stringify({
          minPointsToStage: data.minPointsToStage,
          sortOrder: 1
        })
      });

      // Then update required activities if any are selected
      if (selectedRequiredActivities.length > 0) {
        await apiRequest(`/api/lead-stages/${data.stageId}/required-activities`, {
          method: 'PUT',
          body: JSON.stringify({ requiredActivities: selectedRequiredActivities }),
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phase-stages'] });
      setIsAddStageOpen(false);
      stageMappingForm.reset();
      setSelectedRequiredActivities([]);
      toast({ 
        title: "Success", 
        description: selectedRequiredActivities.length > 0 
          ? `Lead stage added with ${selectedRequiredActivities.length} required activities`
          : "Lead stage added to phase successfully"
      });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to add lead stage to phase', variant: "destructive" });
    },
  });

  const togglePhase = (phaseId: number) => {
    setOpenPhases(prev => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Group activities by phase
  const activitiesByPhase = activities.reduce((acc: Record<number, Activity[]>, activity: Activity) => {
    if (!acc[activity.phaseId]) {
      acc[activity.phaseId] = [];
    }
    acc[activity.phaseId].push(activity);
    return acc;
  }, {});

  // Group actions by activity
  const actionsByActivity = actions.reduce((acc: Record<number, Action[]>, action: Action) => {
    if (!acc[action.activityId]) {
      acc[action.activityId] = [];
    }
    acc[action.activityId].push(action);
    return acc;
  }, {});

  // Group stage mappings by phase
  const stagesByPhase = phaseStageMappings.reduce((acc: Record<number, PhaseStageMapping[]>, mapping: PhaseStageMapping) => {
    if (!acc[mapping.phaseId]) {
      acc[mapping.phaseId] = [];
    }
    acc[mapping.phaseId].push(mapping);
    return acc;
  }, {});

  return (
    <div className="space-y-6 w-full overflow-hidden">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-brand-blue" />
          <h2 className="text-2xl font-semibold text-brand-blue">Consolidated Lead Progression Overview</h2>
        </div>
        <p className="text-gray-600 text-sm">
          Complete view of phases, stages, activities, and actions in your lead progression system
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-xs text-gray-600">Total Phases</p>
                <p className="text-lg font-semibold">{phases.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-xs text-gray-600">Lead Stages</p>
                <p className="text-lg font-semibold">{phaseStageMappings.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-xs text-gray-600">Activities</p>
                <p className="text-lg font-semibold">{activities.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-xs text-gray-600">Actions</p>
                <p className="text-lg font-semibold">{actions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Phase-by-Phase Breakdown */}
      <div className="space-y-4">
        {phases
          .sort((a: Phase, b: Phase) => a.sortOrder - b.sortOrder)
          .map((phase: Phase, index: number) => {
            const phaseActivities = activitiesByPhase[phase.id] || [];
            const phaseStages = stagesByPhase[phase.id] || [];
            const totalPhasePoints = phaseActivities.reduce((sum: number, activity: Activity) => {
              const activityActions = actionsByActivity[activity.id] || [];
              
              // Enhanced calculation: Process Actions sum + Maximum single Outcome Action
              const processActions = activityActions.filter((action: Action) => 
                (action as any).actionType !== 'outcome'
              );
              const outcomeActions = activityActions.filter((action: Action) => 
                (action as any).actionType === 'outcome'
              );
              
              const processPoints = processActions.reduce((processSum: number, action: Action) => 
                processSum + ((action as any).points || action.maxPoints || 0), 0);
              const maxOutcomePoints = outcomeActions.length > 0 
                ? Math.max(...outcomeActions.map((action: Action) => (action as any).points || action.maxPoints || 0))
                : 0;
              
              const activityTotal = (activity.pointsValue || 0) + processPoints + maxOutcomePoints;
              return sum + activityTotal;
            }, 0);

            return (
              <Card key={phase.id} className="border-l-4" style={{ borderLeftColor: phase.color }}>
                <Collapsible 
                  open={openPhases[phase.id] || false} 
                  onOpenChange={() => togglePhase(phase.id)}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="pb-3 cursor-pointer hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {openPhases[phase.id] ? (
                            <ChevronDown className="h-4 w-4 text-gray-500" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-gray-500" />
                          )}
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: phase.color }}
                          />
                          <div>
                            <CardTitle className="text-lg">{phase.name}</CardTitle>
                            <p className="text-sm text-gray-600 mt-1">{phase.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">Phase {phase.sortOrder}</Badge>
                          <Badge variant="secondary">{totalPhasePoints} pts total</Badge>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <CardContent className="space-y-4 pt-0">
                      {/* Quick Actions */}
                      <div className="flex items-center gap-2 mb-4 p-3 bg-gray-50 rounded-md">
                        <span className="text-sm font-medium text-gray-700">Quick Actions:</span>
                        <Dialog open={isAddStageOpen} onOpenChange={setIsAddStageOpen}>
                          <DialogTrigger asChild>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedPhaseId(phase.id);
                                stageMappingForm.setValue('phaseId', phase.id);
                              }}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add Stage
                            </Button>
                          </DialogTrigger>
                        </Dialog>
                        <Dialog open={isAddActivityOpen} onOpenChange={setIsAddActivityOpen}>
                          <DialogTrigger asChild>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedPhaseId(phase.id);
                                activityForm.setValue('phaseId', phase.id);
                              }}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add Activity
                            </Button>
                          </DialogTrigger>
                        </Dialog>
                      </div>

                      {/* Phase Stages */}
                      {phaseStages.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <h4 className="font-medium text-sm">Lead Stages ({phaseStages.length})</h4>
                          </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 ml-6">
                        {phaseStages
                          .sort((a: PhaseStageMapping, b: PhaseStageMapping) => a.sortOrder - b.sortOrder)
                          .map((mapping: PhaseStageMapping) => (
                            <div key={mapping.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
                              <div 
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: mapping.leadStage.color }}
                              />
                              <span className="text-xs font-medium">{mapping.leadStage.name}</span>
                              <Badge variant="outline" className="text-xs">{mapping.minPointsToStage} pts</Badge>
                              {mapping.leadStage.requiredActivities && mapping.leadStage.requiredActivities.length > 0 && (
                                <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                                  {mapping.leadStage.requiredActivities.length} req
                                </Badge>
                              )}
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Phase Activities and Actions */}
                  {phaseActivities.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Activity className="h-4 w-4 text-orange-600" />
                        <h4 className="font-medium text-sm">Activities & Actions ({phaseActivities.length})</h4>
                      </div>
                      <div className="space-y-3 ml-6">
                        {phaseActivities
                          .sort((a: Activity, b: Activity) => a.sortOrder - b.sortOrder)
                          .map((activity: Activity) => {
                            const activityActions = actionsByActivity[activity.id] || [];
                            
                            // Enhanced calculation: Process Actions sum + Maximum single Outcome Action
                            const processActions = activityActions.filter((action: Action) => 
                              (action as any).actionType !== 'outcome'
                            );
                            const outcomeActions = activityActions.filter((action: Action) => 
                              (action as any).actionType === 'outcome'
                            );
                            
                            const processPoints = processActions.reduce((processSum: number, action: Action) => 
                              processSum + ((action as any).points || action.maxPoints || 0), 0);
                            const maxOutcomePoints = outcomeActions.length > 0 
                              ? Math.max(...outcomeActions.map((action: Action) => (action as any).points || action.maxPoints || 0))
                              : 0;
                            
                            const activityTotal = (activity.pointsValue || 0) + processPoints + maxOutcomePoints;
                            return (
                              <div key={activity.id} className="border rounded-md p-3 bg-white">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <div 
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: activity.activityType.color }}
                                    />
                                    <span className="font-medium text-sm">{activity.name}</span>
                                    {activity.isRequired && (
                                      <Badge variant="destructive" className="text-xs">Required</Badge>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="text-xs">{activityTotal} pts total</Badge>
                                    <Dialog open={isAddActionOpen} onOpenChange={setIsAddActionOpen}>
                                      <DialogTrigger asChild>
                                        <Button 
                                          size="sm" 
                                          variant="ghost"
                                          className="h-6 w-6 p-0"
                                          onClick={() => {
                                            setSelectedActivityId(activity.id);
                                            actionForm.setValue('activityId', activity.id);
                                          }}
                                        >
                                          <Plus className="h-3 w-3" />
                                        </Button>
                                      </DialogTrigger>
                                    </Dialog>
                                  </div>
                                </div>
                                <p className="text-xs text-gray-600 mb-2">{activity.description}</p>
                                
                                {/* Actions for this activity */}
                                {activityActions.length > 0 && (
                                  <div className="mt-2 pt-2 border-t">
                                    <div className="flex items-center gap-1 mb-2">
                                      <Zap className="h-3 w-3 text-purple-600" />
                                      <span className="text-xs font-medium text-gray-700">Actions ({activityActions.length})</span>
                                    </div>
                                    
                                    {/* Group actions by type */}
                                    {(() => {
                                      const processActions = activityActions.filter((action: Action) => 
                                        (action as any).actionType !== 'outcome'
                                      );
                                      const outcomeActions = activityActions.filter((action: Action) => 
                                        (action as any).actionType === 'outcome'
                                      );
                                      
                                      return (
                                        <div className="space-y-3">
                                          {/* Process Actions */}
                                          {processActions.length > 0 && (
                                            <div>
                                              <div className="flex items-center gap-2 mb-2">
                                                <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                                                  Process Actions
                                                </Badge>
                                                <span className="text-xs text-gray-500">All actions sum up</span>
                                              </div>
                                              <div className="grid grid-cols-1 gap-1">
                                                {processActions
                                                  .sort((a: Action, b: Action) => a.sortOrder - b.sortOrder)
                                                  .map((action: Action) => (
                                                    <div key={action.id} className="flex items-center justify-between p-2 bg-green-50 rounded text-xs">
                                                      <div className="flex items-center gap-1">
                                                        <span>{action.name}</span>
                                                        {action.isRequired && (
                                                          <Badge variant="destructive" className="text-xs">Req</Badge>
                                                        )}
                                                      </div>
                                                      <Badge variant="outline" className="text-xs border-green-200">{(action as any).points || action.maxPoints || 0} pts</Badge>
                                                    </div>
                                                  ))}
                                              </div>
                                            </div>
                                          )}
                                          
                                          {/* Outcome Actions */}
                                          {outcomeActions.length > 0 && (
                                            <div>
                                              <div className="flex items-center gap-2 mb-2">
                                                <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                                                  Outcome Actions
                                                </Badge>
                                                <span className="text-xs text-gray-500">Only highest counts</span>
                                              </div>
                                              <div className="grid grid-cols-1 gap-1">
                                                {outcomeActions
                                                  .sort((a: Action, b: Action) => a.sortOrder - b.sortOrder)
                                                  .map((action: Action) => (
                                                    <div key={action.id} className="flex items-center justify-between p-2 bg-purple-50 rounded text-xs">
                                                      <div className="flex items-center gap-1">
                                                        <span>{action.name}</span>
                                                        {action.isRequired && (
                                                          <Badge variant="destructive" className="text-xs">Req</Badge>
                                                        )}
                                                      </div>
                                                      <Badge variant="outline" className="text-xs border-purple-200">{(action as any).points || action.maxPoints || 0} pts</Badge>
                                                    </div>
                                                  ))}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                      {/* Empty state */}
                      {phaseActivities.length === 0 && phaseStages.length === 0 && (
                        <div className="text-center py-4 text-gray-500">
                          <Clock className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p className="text-sm">No activities or stages configured for this phase yet</p>
                        </div>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>


              </Card>
            );
          })}
      </div>

      {/* Empty state for no phases */}
      {phases.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Target className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Lead Progression Configured</h3>
            <p className="text-gray-600">
              Set up your lead progression phases, activities, and actions to get started.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Reusable UnifiedActivityDialog Component */}
      <UnifiedActivityDialog
        isOpen={isAddActivityOpen}
        onClose={() => setIsAddActivityOpen(false)}
        leadId="2"
        mode="create"
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities-with-dependencies'] });
          queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/activities'] });
        }}
      />

      {/* Add Action Dialog - Matching ActionManagement style */}
      <Dialog open={isAddActionOpen} onOpenChange={setIsAddActionOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Action</DialogTitle>
            <DialogDescription>
              Add a new point-scoring action to an activity.
            </DialogDescription>
          </DialogHeader>
          <Form {...actionForm}>
            <form onSubmit={actionForm.handleSubmit((data) => addActionMutation.mutate(data))} className="space-y-4">
              <FormField
                control={actionForm.control}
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
                control={actionForm.control}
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
                control={actionForm.control}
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
                  control={actionForm.control}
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
                  control={actionForm.control}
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
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddActionOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addActionMutation.isPending}>
                  {addActionMutation.isPending ? 'Creating...' : 'Create Action'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Add Stage Mapping Dialog */}
      <Dialog 
        open={isAddStageOpen} 
        onOpenChange={(open) => {
          setIsAddStageOpen(open);
          if (!open) {
            // Reset form and required activities when dialog closes
            stageMappingForm.reset();
            setSelectedRequiredActivities([]);
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Lead Stage to Phase</DialogTitle>
            <DialogDescription>
              Associate a lead stage with this phase and set the points required.
            </DialogDescription>
          </DialogHeader>
          <Form {...stageMappingForm}>
            <form onSubmit={stageMappingForm.handleSubmit((data) => addStageMappingMutation.mutate(data))} className="space-y-4">
              <FormField
                control={stageMappingForm.control}
                name="stageId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lead Stage</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      value={field.value.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a lead stage" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {leadStages.map((stage: any) => (
                          <SelectItem key={stage.id} value={stage.id.toString()}>
                            {stage.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={stageMappingForm.control}
                name="minPointsToStage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Points Required to Reach Stage</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="0"
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Minimum points needed to reach this stage
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Required Activities Section */}
              {(() => {
                const phaseActivities = activities.filter((activity: Activity) => activity.phaseId === selectedPhaseId);
                
                if (phaseActivities.length > 0) {
                  return (
                    <div>
                      <Label className="text-sm font-medium">Required Activities (Optional)</Label>
                      <div className="mt-2 p-3 border rounded-lg bg-gray-50">
                        <p className="text-xs text-gray-600 mb-3">
                          Select activities that must be completed before advancing to this stage
                        </p>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                          {phaseActivities.map((activity: Activity) => (
                            <div key={activity.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`activity-${activity.id}`}
                                checked={selectedRequiredActivities.includes(activity.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedRequiredActivities(prev => [...prev, activity.id]);
                                  } else {
                                    setSelectedRequiredActivities(prev => prev.filter(id => id !== activity.id));
                                  }
                                }}
                              />
                              <Label 
                                htmlFor={`activity-${activity.id}`}
                                className="text-xs font-normal cursor-pointer flex-1"
                              >
                                {activity.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }
                
                if (selectedPhaseId > 0) {
                  return (
                    <div className="p-3 border rounded-lg bg-yellow-50 border-yellow-200">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-600" />
                        <p className="text-xs text-yellow-700">
                          No activities available in this phase. Add activities first to set requirements.
                        </p>
                      </div>
                    </div>
                  );
                }
                
                return null;
              })()}
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddStageOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addStageMappingMutation.isPending}>
                  {addStageMappingMutation.isPending ? 'Adding...' : 'Add Stage'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}