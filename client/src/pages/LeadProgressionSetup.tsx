import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Settings, 
  Plus, 
  Edit, 
  Trash2, 
  ArrowRight, 
  Target,
  Activity,
  Zap,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { Link } from 'wouter';
import { PhaseManagement } from '../components/lead-progression/PhaseManagement';
import { FilteredPhaseManagement } from '../components/lead-progression/FilteredPhaseManagement';
import { IntelligentConsolidatedView } from '../components/lead-progression/IntelligentConsolidatedView';
import { ConfigurationAwareConsolidatedView } from '../components/lead-progression/ConfigurationAwareConsolidatedView';
import { ActivityManagement } from '../components/lead-progression/ActivityManagement';
import { ConfiguredActivityManagement } from '../components/lead-progression/ConfiguredActivityManagement';
import { ActionManagement } from '../components/lead-progression/ActionManagement';
import { ProgressionStats } from '../components/lead-progression/ProgressionStats';
import { PhaseStageConfiguration } from '../components/lead-progression/PhaseStageConfiguration';
import { ConsolidatedProgressionView } from '../components/lead-progression/ConsolidatedProgressionView';
import { ManualProgression } from '../components/lead-progression/ManualProgression';
import { ManualConsolidatedProgressionView } from '../components/lead-progression/ManualConsolidatedProgressionView';
import { ManualPhaseManagement } from '../components/lead-progression/ManualPhaseManagement';
import { ManualStageConfiguration } from '../components/lead-progression/ManualStageConfiguration';
import { ActivityManagement as ManualActivityManagement } from '../components/lead-progression/ActivityManagement';
import { ManualActionResults } from '../components/lead-progression/ManualActionResults';



interface LeadProgressionPhase {
  id: number;
  name: string;
  code: string;
  description: string | null;
  sortOrder: number | null;
  color: string | null;
  minPointsToAdvance: number | null;
  isActive: boolean | null;
  createdBy: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

interface LeadProgressionActivity {
  id: number;
  phaseId: number;
  activityTypeId: number;
  name: string;
  description: string | null;
  isMandatory: boolean | null;
  sortOrder: number | null;
  isActive: boolean | null;
  createdBy: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  activityType?: {
    name: string;
    code: string;
  };
}

interface LeadProgressionAction {
  id: number;
  activityId: number;
  name: string;
  description: string | null;
  expectedOutcome: string;
  maxPoints: number | null;
  negativePoints: number | null;
  sortOrder: number | null;
  isActive: boolean | null;
  createdBy: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export default function LeadProgressionSetup() {
  const [activeTopTab, setActiveTopTab] = useState('configured');
  const [activeConfiguredTab, setActiveConfiguredTab] = useState('consolidated');
  const [activeManualTab, setActiveManualTab] = useState('consolidated');
  const queryClient = useQueryClient();



  // Fetch phases
  const { data: phases = [], isLoading: phasesLoading } = useQuery<LeadProgressionPhase[]>({
    queryKey: ['/api/lead-progression/phases'],
    refetchOnWindowFocus: false,
  });

  // Fetch activities
  const { data: activities = [], isLoading: activitiesLoading } = useQuery<LeadProgressionActivity[]>({
    queryKey: ['/api/lead-progression/activities'],
    refetchOnWindowFocus: false,
  });

  // Fetch actions
  const { data: actions = [], isLoading: actionsLoading } = useQuery<LeadProgressionAction[]>({
    queryKey: ['/api/lead-progression/actions'],
    refetchOnWindowFocus: false,
  });

  // Fetch stats
  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalPhases: number;
    totalActivities: number;
    totalActions: number;
    activeLeadsInProgression: number;
  }>({
    queryKey: ['/api/lead-progression/stats'],
    refetchOnWindowFocus: false,
  });

  // Fetch lead stages validation
  const { data: leadStagesValidation, isLoading: validationLoading } = useQuery<{
    isValid: boolean;
    leadStagesCount: number;
    activeLeadStagesCount: number;
    hasBeginStage: boolean;
    hasEndStage: boolean;
    issues: string[];
  }>({
    queryKey: ['/api/lead-progression/validate-lead-stages'],
    refetchOnWindowFocus: false,
  });

  // Fetch system phase configuration to check if it's configured
  const { data: systemConfig, isLoading: systemConfigLoading } = useQuery<{
    id: number;
    phaseUsageMode: 'system_default' | 'custom_phases' | 'stages_only';
    isActive: boolean;
    description: string;
  }>({
    queryKey: ['/api/lead-progression/system-config'],
    refetchOnWindowFocus: false,
  });

  const isLoading = phasesLoading || activitiesLoading || actionsLoading || statsLoading || validationLoading || systemConfigLoading;

  // Initialize default phases
  const initializeDefaultPhases = useMutation({
    mutationFn: async () => {
      const defaultPhases = [
        {
          name: 'Discovery',
          code: 'DISCOVERY',
          description: 'Initial lead discovery and qualification phase',
          sortOrder: 1,
          color: '#3B82F6',
          minPointsToAdvance: 50,
          isActive: true
        },
        {
          name: 'Prospect',
          code: 'PROSPECT',
          description: 'Lead prospecting and initial engagement',
          sortOrder: 2,
          color: '#10B981',
          minPointsToAdvance: 75,
          isActive: true
        },
        {
          name: 'Nurture',
          code: 'NURTURE',
          description: 'Lead nurturing and relationship building',
          sortOrder: 3,
          color: '#F59E0B',
          minPointsToAdvance: 100,
          isActive: true
        },
        {
          name: 'Negotiation',
          code: 'NEGOTIATION',
          description: 'Active negotiation and proposal phase',
          sortOrder: 4,
          color: '#EF4444',
          minPointsToAdvance: 125,
          isActive: true
        },
        {
          name: 'Closure',
          code: 'CLOSURE',
          description: 'Final closure and deal completion',
          sortOrder: 5,
          color: '#8B5CF6',
          minPointsToAdvance: null,
          isActive: true
        }
      ];

      const promises = defaultPhases.map(phase => 
        apiRequest('/api/lead-progression/phases', {
          method: 'POST',
          body: JSON.stringify(phase),
        })
      );

      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phases'] });
      toast({
        title: "Success",
        description: "Default progression phases initialized successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to initialize default phases",
        variant: "destructive",
      });
    },
  });

  const renderOverview = () => (
    <div className="space-y-6">
      {/* System Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Phases</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{phases.length}</div>
            <p className="text-xs text-muted-foreground">
              Active progression phases
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Activities</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activities.length}</div>
            <p className="text-xs text-muted-foreground">
              Configured activities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actions</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actions.length}</div>
            <p className="text-xs text-muted-foreground">
              Point-scoring actions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            {phases.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-yellow-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {phases.length > 0 ? 'Ready' : 'Setup Required'}
            </div>
            <p className="text-xs text-muted-foreground">
              {phases.length > 0 ? 'System configured' : 'Initialize phases first'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Setup Status */}
      {phases.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Initial Setup Required
            </CardTitle>
            <CardDescription>
              The lead progression system needs to be configured before it can be used.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">
              <p>To get started, you need to:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Initialize the 5 default progression phases</li>
                <li>Configure activities for each phase</li>
                <li>Set up point-scoring actions for activities</li>
              </ul>
            </div>
            <Button 
              onClick={() => initializeDefaultPhases.mutate()}
              disabled={initializeDefaultPhases.isPending}
              className="w-full"
            >
              {initializeDefaultPhases.isPending ? 'Initializing...' : 'Initialize Default Phases'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Phase Overview */}
      {phases.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progression Phases Overview</CardTitle>
            <CardDescription>
              Visual representation of your lead progression pipeline
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              {phases
                .sort((a: LeadProgressionPhase, b: LeadProgressionPhase) => (a.sortOrder || 0) - (b.sortOrder || 0))
                .map((phase: LeadProgressionPhase, index: number) => (
                  <React.Fragment key={phase.id}>
                    <div className="flex flex-col items-center space-y-2">
                      <div 
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm"
                        style={{ backgroundColor: phase.color || '#6B7280' }}
                      >
                        {index + 1}
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-sm">{phase.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {phase.minPointsToAdvance ? `${phase.minPointsToAdvance} pts` : 'Final'}
                        </p>
                      </div>
                    </div>
                    {index < phases.length - 1 && (
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </React.Fragment>
                ))}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="text-center">
                <p className="text-sm font-medium">Total Activities</p>
                <p className="text-2xl font-bold text-blue-600">{activities.length}</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium">Point Actions</p>
                <p className="text-2xl font-bold text-green-600">{actions.length}</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium">Mandatory Activities</p>
                <p className="text-2xl font-bold text-orange-600">
                  {activities.filter((a: LeadProgressionActivity) => a.isMandatory).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <ProgressionStats stats={stats || null} />
    </div>
  );

  if (isLoading) {
    return (
      <AppLayout title="Lead Progression Setup">
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Lead Progression Setup">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Settings className="h-8 w-8" />
              Lead Progression Setup
            </h1>
            <p className="text-muted-foreground mt-1">
              Configure your lead progression phases, activities, and scoring system
            </p>
          </div>
        </div>

        {/* System Configuration Warning */}
        {!systemConfig && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-medium">Lead Phase System Configuration Required</p>
                <p>
                  Before setting up lead progression workflows, you must first configure how phases are used in your system.
                </p>
                <div className="mt-3">
                  <Link to="/lead-phase-settings" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium">
                    <ExternalLink className="h-4 w-4" />
                    Go to Lead Phase Settings
                  </Link>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Lead Stages Validation Warning */}
        {leadStagesValidation && !leadStagesValidation.isValid && (
          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <h3 className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  Lead Stages Configuration Required
                </h3>
                <div className="mt-2 text-sm text-amber-700 dark:text-amber-300">
                  <p className="mb-2">Before setting up lead progression, you need to properly configure lead stages:</p>
                  <ul className="list-disc list-inside space-y-1">
                    {leadStagesValidation.issues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                  <p className="mt-3">
                    <Link 
                      to="/master-data-setup?tab=lead-stages" 
                      className="font-medium text-amber-800 dark:text-amber-200 underline hover:text-amber-900 dark:hover:text-amber-100"
                    >
                      Go to Master Data Setup to configure lead stages →
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {leadStagesValidation && leadStagesValidation.isValid && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-green-700 dark:text-green-300">
                  Lead stages are properly configured ({leadStagesValidation.activeLeadStagesCount} active stages with begin and end stages defined).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content - Two-Tier Tab Structure */}
        <Tabs value={activeTopTab} onValueChange={setActiveTopTab} className="space-y-6">
          {/* Top Level Tabs */}
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="configured" className="bg-[#0079f2] text-[#ffffff]">Configured Flow</TabsTrigger>
            <TabsTrigger value="manual" className="bg-[#0079f2] text-[#ffffff]">Manual Flow</TabsTrigger>
          </TabsList>

          {/* Configured Flow Tab Content */}
          <TabsContent value="configured" className="space-y-6">
            <Tabs value={activeConfiguredTab} onValueChange={setActiveConfiguredTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="consolidated">Consolidated</TabsTrigger>
                <TabsTrigger value="phases">Phases</TabsTrigger>
                <TabsTrigger value="stage-config">Stage Config</TabsTrigger>
                <TabsTrigger value="activities">Activities</TabsTrigger>
                <TabsTrigger value="actions">Actions</TabsTrigger>
              </TabsList>

              <TabsContent value="consolidated" className="space-y-6">
                <ConfigurationAwareConsolidatedView />
              </TabsContent>

              <TabsContent value="phases" className="space-y-6">
                <FilteredPhaseManagement phases={phases} />
              </TabsContent>

              <TabsContent value="stage-config" className="space-y-6">
                <PhaseStageConfiguration />
              </TabsContent>

              <TabsContent value="activities" className="space-y-6">
                <ConfiguredActivityManagement />
              </TabsContent>

              <TabsContent value="actions" className="space-y-6">
                <ActionManagement actions={actions} activities={activities} />
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Manual Flow Tab Content */}
          <TabsContent value="manual" className="space-y-6">
            <Tabs value={activeManualTab} onValueChange={setActiveManualTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="consolidated">Consolidated</TabsTrigger>
                <TabsTrigger value="phases">Phases</TabsTrigger>
                <TabsTrigger value="stage-config">Stage Config</TabsTrigger>
                <TabsTrigger value="activities">Activities</TabsTrigger>
                <TabsTrigger value="actions">Actions</TabsTrigger>
              </TabsList>

              <TabsContent value="consolidated" className="space-y-6">
                <ConfigurationAwareConsolidatedView isManualFlow={true} />
              </TabsContent>

              <TabsContent value="phases" className="space-y-6">
                <FilteredPhaseManagement phases={phases} />
              </TabsContent>

              <TabsContent value="stage-config" className="space-y-6">
                <ManualStageConfiguration />
              </TabsContent>

              <TabsContent value="activities" className="space-y-6">
                <ManualActivityManagement />
              </TabsContent>

              <TabsContent value="actions" className="space-y-6">
                <ManualActionResults />
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}