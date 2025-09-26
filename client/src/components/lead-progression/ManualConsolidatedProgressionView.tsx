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
  Settings
} from 'lucide-react';

interface ManualPhase {
  id: number;
  phaseId: number;
  requiredPointsToPass: number;
  isActive: boolean;
  sortOrder: number;
  phase: {
    id: number;
    name: string;
    code: string;
    description: string;
    color: string;
    sortOrder: number;
    isActive: boolean;
  };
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

interface ManualActivityScoring {
  id: number;
  activityTypeId: number;
  pointsPerActivity: number;
  isActive: boolean;
  activityType?: ActivityType;
}

interface ManualStageRequirement {
  id: number;
  manualPhaseId: number;
  leadStageId: number;
  requiredPoints: number;
  isRequired: boolean;
  leadStage?: LeadStage;
}

export const ManualConsolidatedProgressionView: React.FC = () => {
  const [openPhases, setOpenPhases] = useState<Record<number, boolean>>({});
  const queryClient = useQueryClient();

  // Fetch manual progression data
  const { data: phases = [], isLoading: phasesLoading } = useQuery<ManualPhase[]>({
    queryKey: ['/api/manual-progression/phases'],
  });

  const { data: availableStages = [], isLoading: stagesLoading } = useQuery<LeadStage[]>({
    queryKey: ['/api/manual-progression/available-stages'],
  });

  const { data: activityScoring = [], isLoading: scoringLoading } = useQuery<ManualActivityScoring[]>({
    queryKey: ['/api/manual-progression/activity-scoring'],
  });

  const { data: stageRequirements = [], isLoading: requirementsLoading } = useQuery<ManualStageRequirement[]>({
    queryKey: ['/api/manual-progression/stage-requirements'],
  });

  const { data: availableActivityTypes = [] } = useQuery<ActivityType[]>({
    queryKey: ['/api/manual-progression/available-activity-types'],
  });

  // Fetch actual manual progression activities
  const { data: activities = [] } = useQuery<any[]>({
    queryKey: ['/api/manual-progression/activities'],
  });

  // Fetch actions from Activity Templates (same as Configured Flow)
  const { data: actions = [] } = useQuery<any[]>({
    queryKey: ['/api/manual-progression/action-results'],
  });

  const { data: stats } = useQuery({
    queryKey: ['/api/manual-progression/stats'],
  });

  const isLoading = phasesLoading || stagesLoading || scoringLoading || requirementsLoading;

  const togglePhase = (phaseId: number) => {
    setOpenPhases(prev => ({
      ...prev,
      [phaseId]: !prev[phaseId]
    }));
  };

  const getStagesForPhase = (phaseId: number): LeadStage[] => {
    const phaseStageRequirements = stageRequirements.filter(req => req.manualPhaseId === phaseId);
    return phaseStageRequirements
      .map(req => availableStages.find(stage => stage.id === req.leadStageId))
      .filter(Boolean) as LeadStage[];
  };

  const getActivitiesForPhase = (phaseId: number): any[] => {
    // For manual progression, return actual activities created for this phase
    return activities.filter((activity: any) => activity.phaseId === phaseId);
  };

  const renderPhaseCard = (phase: ManualPhase) => {
    const isOpen = openPhases[phase.id];
    const stagesInPhase = getStagesForPhase(phase.id);
    const activitiesInPhase = getActivitiesForPhase(phase.id);
    
    return (
      <Card key={phase.id} className="border-l-4" style={{ borderLeftColor: phase.phase?.color || '#3B82F6' }}>
        <Collapsible open={isOpen} onOpenChange={() => togglePhase(phase.id)}>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-3 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-500" />
                  )}
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: phase.phase?.color || '#3B82F6' }}
                  />
                  <div>
                    <CardTitle className="text-lg">{phase.phase?.name || 'Unnamed Phase'}</CardTitle>
                    <p className="text-sm text-gray-600 mt-1">{phase.phase?.description || 'No description available'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Phase {phase.phaseId}</Badge>
                  <Badge variant="secondary">{phase.requiredPointsToPass} pts required</Badge>
                </div>
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <CardContent className="space-y-4 pt-0">
              
              {/* Lead Stages Section (moved to top) */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-5 w-5 text-blue-600" />
                  <h4 className="font-semibold text-gray-900">Lead Stages</h4>
                  <Badge variant="outline" className="text-xs">
                    {stagesInPhase.length} stages
                  </Badge>
                </div>
                
                {stagesInPhase.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {stagesInPhase.map((stage, index) => {
                      const requirement = stageRequirements.find(
                        req => req.manualPhaseId === phase.id && req.leadStageId === stage.id
                      );
                      
                      return (
                        <div 
                          key={stage.id}
                          className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="text-sm font-medium text-gray-500">
                            {index + 1}.
                          </div>
                          <div 
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: stage.color }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-sm truncate">
                              {stage.name}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              {requirement && (
                                <Badge variant="outline" className="text-xs">
                                  {requirement.requiredPoints} pts
                                </Badge>
                              )}
                              {stage.isBeginStage && (
                                <Badge variant="secondary" className="text-xs">
                                  Start
                                </Badge>
                              )}
                              {stage.isEndStage && (
                                <Badge variant="default" className="text-xs">
                                  End
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-500 bg-gray-50 rounded-lg">
                    <Target className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">No stages configured for this phase</p>
                    <p className="text-xs text-gray-400 mt-1">Configure stages in the Stage Config tab</p>
                  </div>
                )}
              </div>

              {/* Activities & Actions Section */}
              {activitiesInPhase.length > 0 ? (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="h-5 w-5 text-orange-600" />
                    <h4 className="font-semibold text-gray-900">Activities & Actions</h4>
                    <Badge variant="outline" className="text-xs">
                      {activitiesInPhase.length} activities
                    </Badge>
                  </div>
                  
                  <div className="space-y-4">
                    {activitiesInPhase.map((activity) => {
                      const activityType = availableActivityTypes.find(type => type.id === activity.activityTypeId);
                      // Filter actions by activityType name since Manual Flow actions are linked differently
                      const activityActions = actions.filter((action: any) => 
                        action.activity?.activityType?.name === activityType?.name
                      );
                      
                      // Calculate total points using same formula as Configured Flow
                      const processActions = activityActions.filter((action: any) => action.resultType === 'process');
                      const outcomeActions = activityActions.filter((action: any) => action.resultType === 'outcome');
                      
                      const processPoints = processActions.reduce((sum: number, action: any) => sum + (action.points || 0), 0);
                      const maxOutcomePoints = outcomeActions.length > 0 
                        ? Math.max(...outcomeActions.map((action: any) => action.points || 0))
                        : 0;
                      
                      const activityTotal = processPoints + maxOutcomePoints;
                      
                      return (
                        <div key={activity.id} className="border rounded-md p-3 bg-white">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: activityType?.color || '#3B82F6' }}
                              />
                              <span className="font-medium text-sm">{activityType?.name || 'Unknown Activity'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs">{activityTotal} pts total</Badge>
                            </div>
                          </div>
                          <p className="text-xs text-gray-600 mb-2">{activityType?.description || 'No description'}</p>
                          
                          {/* Actions for this activity */}
                          {activityActions.length > 0 && (
                            <div className="mt-2 pt-2 border-t">
                              <div className="flex items-center gap-1 mb-2">
                                <Zap className="h-3 w-3 text-purple-600" />
                                <span className="text-xs font-medium text-gray-700">Actions ({activityActions.length})</span>
                              </div>
                              
                              {/* Group actions by type (same as Configured Flow) */}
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
                                        .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
                                        .map((action: any) => (
                                          <div key={action.id} className="flex items-center justify-between p-2 bg-green-50 rounded text-xs">
                                            <div className="flex items-center gap-1">
                                              <span>{action.name}</span>
                                            </div>
                                            <Badge variant="outline" className="text-xs border-green-200">{action.points || 0} pts</Badge>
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
                                        .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
                                        .map((action: any) => (
                                          <div key={action.id} className="flex items-center justify-between p-2 bg-purple-50 rounded text-xs">
                                            <div className="flex items-center gap-1">
                                              <span>{action.name}</span>
                                            </div>
                                            <Badge variant="outline" className="text-xs border-purple-200">{action.points || 0} pts</Badge>
                                          </div>
                                        ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500 bg-gray-50 rounded-lg">
                  <Activity className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No activities created for this phase</p>
                  <p className="text-xs text-gray-400 mt-1">Create activities in the Activities tab</p>
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-3">
                <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full overflow-hidden">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-brand-blue" />
          <h2 className="text-2xl font-semibold text-brand-blue">Manual Lead Progression Overview</h2>
        </div>
        <p className="text-gray-600 text-sm">
          Complete view of manual phases, stages, activities, and actions in your manual progression system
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
                <p className="text-lg font-semibold">{stageRequirements.length}</p>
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

      {/* Phase Accordion */}
      <div className="space-y-4">
        {phases.length > 0 ? (
          phases
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
            .map(phase => renderPhaseCard(phase))
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No Manual Phases Configured
              </h3>
              <p className="text-gray-600 mb-4">
                Set up manual progression phases to get started with the workflow.
              </p>
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Configure Manual Phases
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};