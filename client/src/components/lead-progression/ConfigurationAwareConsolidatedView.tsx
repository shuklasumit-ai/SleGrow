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
import { Link } from 'wouter';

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

interface ConfigurationAwareConsolidatedViewProps {
  isManualFlow?: boolean;
}

export function ConfigurationAwareConsolidatedView({ isManualFlow = false }: ConfigurationAwareConsolidatedViewProps) {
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading consolidated view...</div>
      </div>
    );
  }

  // Filter phases based on system configuration
  let relevantPhases: Phase[] = [];
  let configurationMode = '';
  let configurationDescription = '';
  
  // Use the exact database value for comparison
  const phaseMode = systemConfig?.phaseUsageMode;
  
  if (phaseMode === 'system_default') {
    // Show only system phases
    relevantPhases = phases.filter(phase => 
      ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
    configurationMode = 'System Default Phases';
    configurationDescription = 'Lead progression organized by built-in system phases';
  } else if (phaseMode === 'custom_phases') {
    // Show only custom phases
    relevantPhases = phases.filter(phase => 
      !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
    configurationMode = 'Custom Phases';
    configurationDescription = 'Lead progression organized by your custom phases';
  } else if (phaseMode === 'stages_only') {
    return renderStageOnlyView();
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
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-20 bg-gradient-to-br from-purple-50 via-white to-purple-50 dark:from-purple-950/10 dark:via-gray-900 dark:to-purple-950/10 rounded-xl border shadow-sm">
          <div className="space-y-8">
            {/* Header Section */}
            <div className="space-y-4">
              <div className="w-24 h-24 mx-auto bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <Target className="h-12 w-12 text-purple-600" />
              </div>
              <div className="space-y-2">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  Ready to Create Custom Phases?
                </h1>
                <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                  Your system is configured for <span className="font-semibold text-purple-600">Custom Phases</span> mode. 
                  Design a lead progression workflow that matches your unique business process.
                </p>
              </div>
            </div>

            {/* Benefits Grid */}
            <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border shadow-sm">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
                  <Settings className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2">Tailored Workflow</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Create phases that perfectly match your sales process and team structure
                </p>
              </div>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border shadow-sm">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2">Smart Progression</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Set custom point requirements and rules for advancing between phases
                </p>
              </div>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border shadow-sm">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
                  <Activity className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2">Visual Organization</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Assign colors and organize activities within each custom phase
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button size="lg" asChild className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3">
                <Link href="/lead-phase-settings?tab=phase-management" className="flex items-center gap-3">
                  <Plus className="h-5 w-5" />
                  Create Your First Custom Phase
                </Link>
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="px-8 py-3"
                onClick={() => {
                  const url = new URL('/lead-phase-settings', window.location.origin);
                  url.searchParams.set('tab', 'system-config');
                  window.location.href = url.toString();
                }}
              >
                <Settings className="h-5 w-5" />
                System Configuration
              </Button>
            </div>

            {/* Help Text */}
            <div className="bg-blue-50 dark:bg-blue-950/20 rounded-lg p-4 max-w-2xl mx-auto">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-left">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                    Getting Started Tip
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-200">
                    Start with 3-5 phases that represent your key sales milestones, such as "Initial Contact", 
                    "Needs Assessment", "Proposal", "Negotiation", and "Closing". You can always add more later.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Professional Header */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
              systemConfig?.phaseUsageMode === 'SYSTEM_DEFAULT' 
                ? 'bg-blue-100 dark:bg-blue-900/30' 
                : 'bg-purple-100 dark:bg-purple-900/30'
            }`}>
              <Target className={`h-6 w-6 ${
                systemConfig?.phaseUsageMode === 'SYSTEM_DEFAULT' 
                  ? 'text-blue-600' 
                  : 'text-purple-600'
              }`} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">
                {configurationMode} Workflow
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                {configurationDescription} with {sortedPhases.length} active phase{sortedPhases.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <Badge 
            variant="outline" 
            className={`px-3 py-1 text-sm font-medium ${
              systemConfig?.phaseUsageMode === 'SYSTEM_DEFAULT' 
                ? 'bg-blue-50 text-blue-700 border-blue-200' 
                : 'bg-purple-50 text-purple-700 border-purple-200'
            }`}
          >
            {systemConfig?.phaseUsageMode === 'system_default' ? 'System Default' : 'Custom Configuration'}
          </Badge>
        </div>
      </div>

      {/* Phase Cards */}
      <div className="space-y-4">
        {sortedPhases.map((phase) => {
          const phaseActivities = activities.filter(activity => activity.phaseId === phase.id);
          const isExpanded = expandedPhases.has(phase.id);

          return (
            <Card key={phase.id} className="overflow-hidden border shadow-sm hover:shadow-md transition-shadow" style={{ borderLeft: `6px solid ${phase.color || '#3B82F6'}` }}>
              <Collapsible open={isExpanded} onOpenChange={() => togglePhaseExpansion(phase.id)}>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all duration-200 bg-white dark:bg-gray-900">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3">
                          {isExpanded ? (
                            <ChevronDown className="h-5 w-5 text-gray-400" />
                          ) : (
                            <ChevronRight className="h-5 w-5 text-gray-400" />
                          )}
                          <div 
                            className="w-4 h-4 rounded-full border-2 border-white shadow-md"
                            style={{ backgroundColor: phase.color || '#3B82F6' }}
                          />
                        </div>
                        <div>
                          <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">
                            {phase.name}
                          </CardTitle>
                          {phase.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 max-w-2xl">
                              {phase.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="flex items-center gap-2 mb-1">
                            <Activity className="h-4 w-4 text-gray-400" />
                            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                              {phaseActivities.length} Activities
                            </span>
                          </div>
                          {phase.minPointsToAdvance && (
                            <div className="flex items-center gap-2">
                              <Zap className="h-4 w-4 text-amber-500" />
                              <span className="text-xs text-gray-500">
                                {phase.minPointsToAdvance} pts to advance
                              </span>
                            </div>
                          )}
                        </div>
                        <Badge 
                          variant="outline" 
                          className={`px-2 py-1 text-xs font-medium ${
                            systemConfig?.phaseUsageMode === 'SYSTEM_DEFAULT' 
                              ? 'bg-blue-50 text-blue-700 border-blue-200' 
                              : 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}
                        >
                          {systemConfig?.phaseUsageMode === 'system_default' ? 'System' : 'Custom'}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                
                <CollapsibleContent>
                  <CardContent className="pt-0 bg-gray-50 dark:bg-gray-800/30">
                    <div className="space-y-3">
                      {phaseActivities.length > 0 ? (
                        <div className="grid gap-3">
                          {phaseActivities.map((activity) => (
                            <div key={activity.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 rounded-lg border hover:shadow-sm transition-shadow">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                                  <Activity className="h-5 w-5 text-blue-600" />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900 dark:text-white">{activity.name}</p>
                                  {activity.description && (
                                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{activity.description}</p>
                                  )}
                                  <p className="text-xs text-gray-500 mt-1">
                                    Activity Type: {activity.activityType?.name || 'Unknown'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <div className="flex items-center gap-2">
                                    <Zap className="h-4 w-4 text-amber-500" />
                                    <span className="font-semibold text-amber-600">
                                      {activity.pointsValue || 0} pts
                                    </span>
                                  </div>
                                  {activity.isRequired && (
                                    <Badge variant="destructive" className="text-xs mt-1">
                                      Required
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12 bg-white dark:bg-gray-900/50 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700">
                          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Clock className="h-8 w-8 text-gray-400" />
                          </div>
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2">No Activities Yet</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 max-w-md mx-auto">
                            Activities for this phase haven't been configured yet. Set up activities in the Activities tab to see the progression workflow.
                          </p>
                          <Button variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-2" />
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

  function renderStageOnlyView() {
    // Sort stages by sort order
    const sortedStages = [...stages].sort((a, b) => {
      const aOrder = a.sortOrder ?? 999;
      const bOrder = b.sortOrder ?? 999;
      return aOrder - bOrder;
    });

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
            
            <Button variant="outline" size="lg" asChild>
              <Link href="/lead-phase-settings" className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                View Current Configuration
              </Link>
            </Button>
            
            <p className="text-sm text-muted-foreground">
              Stage-based progression data will be displayed here once activities are configured.
            </p>
          </div>
        </div>
      </div>
    );
  }
}