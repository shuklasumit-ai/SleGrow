import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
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
  AlertTriangle,
  ExternalLink,
  Info
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface Phase {
  id: number;
  name: string;
  code: string;
  description: string;
  sortOrder: number;
  color: string;
  minPointsToAdvance?: number;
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

interface IntelligentConsolidatedViewProps {
  isManualFlow?: boolean;
}

export function IntelligentConsolidatedView({ isManualFlow = false }: IntelligentConsolidatedViewProps) {
  const [expandedPhases, setExpandedPhases] = useState<Set<number>>(new Set());
  const [expandedStages, setExpandedStages] = useState<Set<number>>(new Set());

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

  // Fetch phases
  const { data: phases = [], isLoading: phasesLoading } = useQuery<Phase[]>({
    queryKey: ['/api/lead-progression/phases'],
    refetchOnWindowFocus: false,
  });

  // Fetch stages
  const { data: stages = [], isLoading: stagesLoading } = useQuery<LeadStage[]>({
    queryKey: ['/api/lead-stages'],
    refetchOnWindowFocus: false,
  });

  // Fetch activities based on flow type
  const { data: activities = [], isLoading: activitiesLoading } = useQuery<Activity[]>({
    queryKey: isManualFlow ? ['/api/manual-progression/activities'] : ['/api/lead-progression/activities'],
    refetchOnWindowFocus: false,
  });

  const isLoading = systemConfigLoading || phasesLoading || stagesLoading || activitiesLoading;

  const togglePhaseExpansion = (phaseId: number) => {
    setExpandedPhases(prev => {
      const newSet = new Set(prev);
      if (newSet.has(phaseId)) {
        newSet.delete(phaseId);
      } else {
        newSet.add(phaseId);
      }
      return newSet;
    });
  };

  const toggleStageExpansion = (stageId: number) => {
    setExpandedStages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stageId)) {
        newSet.delete(stageId);
      } else {
        newSet.add(stageId);
      }
      return newSet;
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading consolidated view...</div>
      </div>
    );
  }

  // Check if system is configured for stage-only mode  
  const phaseMode = systemConfig?.phaseUsageMode;
  
  if (phaseMode === 'stages_only') {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <BarChart3 className="h-16 w-16 mx-auto text-blue-500" />
              <h2 className="text-2xl font-bold">Stage-Only Progression Mode</h2>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-blue-600">Stage-Only</span> progression
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h3 className="font-semibold mb-3 text-left">How it works:</h3>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Leads progress directly through stages without phase grouping
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Simplified workflow focused on stage-based activities
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Activities and scoring are organized by individual stages
                </li>
              </ul>
            </div>
            
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => {
                const url = new URL('/lead-phase-settings', window.location.origin);
                url.searchParams.set('tab', 'system-config');
                window.location.href = url.toString();
              }}
            >
              <Settings className="h-5 w-5" />
              View Current Configuration
            </Button>
            
            <p className="text-sm text-muted-foreground">
              Stage-based progression data will be displayed here once activities are configured.
            </p>
          </div>
        </div>
        
        {renderStageOnlyView()}
      </div>
    );
  }

  // Filter phases based on system configuration
  let relevantPhases: Phase[] = [];
  
  if (phaseMode === 'system_default') {
    // Show only system phases
    relevantPhases = phases.filter(phase => 
      ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
  } else if (phaseMode === 'custom_phases') {
    // Show only custom phases
    relevantPhases = phases.filter(phase => 
      !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
  }

  // Sort phases by sort order
  const sortedPhases = [...relevantPhases].sort((a, b) => {
    const aOrder = a.sortOrder ?? 999;
    const bOrder = b.sortOrder ?? 999;
    return aOrder - bOrder;
  });

  // If custom phases mode but no custom phases exist
  if (phaseMode === 'custom_phases' && sortedPhases.length === 0) {
    return (
      <div className="space-y-6">
        <div className="text-center py-16 bg-gradient-to-br from-muted/50 to-muted/30 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <Target className="h-20 w-20 mx-auto text-muted-foreground/40" />
              <h2 className="text-2xl font-bold">Custom Phases Required</h2>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-purple-600">Custom Phases</span> mode
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h3 className="font-semibold mb-3 text-left">What this means:</h3>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 font-bold">•</span>
                  You can create phases that perfectly match your business process
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 font-bold">•</span>
                  Define custom progression rules and point requirements
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 font-bold">•</span>
                  Full control over phase names, colors, and workflows
                </li>
              </ul>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild className="bg-purple-600 hover:bg-purple-700">
                <Link to="/lead-phase-settings?tab=phase-management#custom-phases" className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Create Your First Custom Phase
                </Link>
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                onClick={() => {
                  const url = new URL('/lead-phase-settings', window.location.origin);
                  url.searchParams.set('tab', 'system-config');
                  window.location.href = url.toString();
                }}
              >
                <Settings className="h-5 w-5" />
                Change System Configuration
              </Button>
            </div>
            
            <p className="text-sm text-muted-foreground">
              Once you create custom phases, they will appear here with their activities and progression data.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return renderPhaseBasedView(sortedPhases);

  function renderStageOnlyView() {
    // Sort stages by sort order
    const sortedStages = [...stages].sort((a, b) => {
      const aOrder = a.sortOrder ?? 999;
      const bOrder = b.sortOrder ?? 999;
      return aOrder - bOrder;
    });

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Stage-Based Progression View
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Lead progression organized by stages without phase grouping
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {sortedStages.map((stage) => {
            const stageActivities = activities.filter(activity => 
              // Filter activities relevant to this stage if applicable
              true // For now, show all activities under each stage
            );
            const isExpanded = expandedStages.has(stage.id);

            return (
              <Card key={stage.id} className="relative" style={{ borderLeft: `4px solid ${stage.color || '#6B7280'}` }}>
                <Collapsible open={isExpanded} onOpenChange={() => toggleStageExpansion(stage.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div 
                            className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: stage.color || '#6B7280' }}
                          />
                          <CardTitle className="text-lg">{stage.name}</CardTitle>
                          {stage.isBeginStage && (
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                              Begin Stage
                            </Badge>
                          )}
                          {stage.isEndStage && (
                            <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                              End Stage
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {stageActivities.length} Activities
                          </Badge>
                        </div>
                      </div>
                      {stage.description && (
                        <p className="text-sm text-muted-foreground ml-7">{stage.description}</p>
                      )}
                    </CardHeader>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <div className="ml-7 space-y-3">
                        {stageActivities.length > 0 ? (
                          stageActivities.map((activity) => (
                            <div key={activity.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                              <div className="flex items-center gap-3">
                                <Activity className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <p className="font-medium text-sm">{activity.name}</p>
                                  {activity.description && (
                                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {activity.pointsValue || 0} pts
                                </Badge>
                                {activity.isRequired && (
                                  <Badge variant="destructive" className="text-xs">
                                    Required
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-6 text-muted-foreground bg-muted/20 rounded-lg">
                            <Clock className="h-10 w-10 mx-auto mb-3 opacity-50" />
                            <p className="text-sm font-medium mb-1">No activities configured for this stage</p>
                            <p className="text-xs">Activities will appear here once configured</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  function renderPhaseBasedView(sortedPhases: Phase[]) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold">
              {phaseMode === 'SYSTEM_DEFAULT' ? 'System Default' : 'Custom'} Phases Progression View
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Lead progression organized by {phaseMode === 'SYSTEM_DEFAULT' ? 'system default' : 'custom'} phases with activities and stages
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {sortedPhases.map((phase) => {
            const phaseActivities = activities.filter(activity => activity.phaseId === phase.id);
            const isExpanded = expandedPhases.has(phase.id);

            return (
              <Card key={phase.id} className="relative" style={{ borderLeft: `4px solid ${phase.color || '#3B82F6'}` }}>
                <Collapsible open={isExpanded} onOpenChange={() => togglePhaseExpansion(phase.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div 
                            className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: phase.color || '#3B82F6' }}
                          />
                          <CardTitle className="text-lg">{phase.name}</CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {phaseActivities.length} Activities
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              phaseMode === 'SYSTEM_DEFAULT' 
                                ? 'bg-blue-50 text-blue-700 border-blue-200' 
                                : 'bg-purple-50 text-purple-700 border-purple-200'
                            }`}
                          >
                            {phaseMode === 'SYSTEM_DEFAULT' ? 'System' : 'Custom'}
                          </Badge>
                        </div>
                      </div>
                      {phase.description && (
                        <p className="text-sm text-muted-foreground ml-7">{phase.description}</p>
                      )}
                      {phase.minPointsToAdvance && (
                        <p className="text-xs text-muted-foreground ml-7">
                          Points to advance: {phase.minPointsToAdvance}
                        </p>
                      )}
                    </CardHeader>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <div className="ml-7 space-y-3">
                        {phaseActivities.length > 0 ? (
                          phaseActivities.map((activity) => (
                            <div key={activity.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                              <div className="flex items-center gap-3">
                                <Activity className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <p className="font-medium text-sm">{activity.name}</p>
                                  {activity.description && (
                                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {activity.pointsValue || 0} pts
                                </Badge>
                                {activity.isRequired && (
                                  <Badge variant="destructive" className="text-xs">
                                    Required
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-6 text-muted-foreground bg-muted/20 rounded-lg">
                            <Clock className="h-10 w-10 mx-auto mb-3 opacity-50" />
                            <p className="text-sm font-medium mb-1">No activities configured for this phase</p>
                            <p className="text-xs mb-3">Configure activities in the Activities tab to see them here</p>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                // Navigate to activities tab - this would need proper implementation
                                console.log('Navigate to activities tab');
                              }}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Configure Activities
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }
}