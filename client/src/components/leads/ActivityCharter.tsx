import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CheckCircle2, 
  Clock, 
  Plus, 
  Target, 
  Activity,
  TrendingUp,
  Calendar,
  Mail,
  Phone,
  Users,
  FileText,
  AlertCircle,
  Play,
  Edit3,
  Eye,
  RotateCcw,
  Settings
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";
import { UnifiedActivityDialog } from "../activities/UnifiedActivityDialog";
import { ActivityDetailsDialog } from "./ActivityDetailsDialog";
import { LeadStageSelector } from "./LeadStageSelector";
import { LeadClosureDialog } from "./LeadClosureDialog";
import { StartProgressionDialog } from "./StartProgressionDialog";

interface ActivityCharterProps {
  leadId: string;
  currentPhase?: string;
  currentStage?: string;
  progressionScore?: number;
}

interface LeadProgressionPhase {
  id: number;
  name: string;
  code: string;
  description: string | null;
  sortOrder: number | null;
  color: string | null;
  minPointsToAdvance: number | null;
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
  maxPoints?: number; // Max points available for this activity
  activityType?: {
    name: string;
    code: string;
  };
}

interface ActivityExecution {
  id: number;
  leadId: number;
  activityId: number;
  phaseTrackingId?: number;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  startedAt?: string;
  completedAt?: string;
  notes?: string;
  executedBy?: number;
  pointsAwarded?: number;
  pointsEarned?: number; // Database field name
}

const activityTypeIcons = {
  email: Mail,
  call: Phone,
  meeting: Users,
  task: CheckCircle2,
  document: FileText,
  followup: Calendar,
  default: Activity
};

// Utility function to calculate points from action execution data
function calculateActivityPoints(actionExecutionData: any, template: any): number {
  if (!actionExecutionData || !template?.actions) return 0;
  
  const { completedActionIds = [] } = actionExecutionData;
  const actions = template.actions || [];
  
  let processPoints = 0;
  let maxOutcomePoints = 0;
  
  completedActionIds.forEach((actionId: number) => {
    const action = actions.find((a: any) => a.id === actionId);
    if (!action) return;
    
    if (action.actionType === 'process') {
      processPoints += action.points || 0;
    } else if (action.actionType === 'outcome') {
      maxOutcomePoints = Math.max(maxOutcomePoints, action.points || 0);
    }
  });
  
  return processPoints + maxOutcomePoints;
}

export function ActivityCharter({ leadId, currentPhase, currentStage, progressionScore }: ActivityCharterProps) {
  const [showUnifiedActivityDialog, setShowUnifiedActivityDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'configured' | 'custom'>('configured');
  const [selectedActivity, setSelectedActivity] = useState<LeadProgressionActivity | null>(null);
  const [selectedExecution, setSelectedExecution] = useState<ActivityExecution | null>(null);
  const [showExecutionModal, setShowExecutionModal] = useState(false);
  const [showStageSelector, setShowStageSelector] = useState(false);
  const [showClosureDialog, setShowClosureDialog] = useState(false);
  const [showStartProgressionDialog, setShowStartProgressionDialog] = useState(false);
  const [modalMode, setModalMode] = useState<'new' | 'view' | 'edit'>('new');
  const [editingCustomActivity, setEditingCustomActivity] = useState<any>(null);
  const [selectedCustomActivity, setSelectedCustomActivity] = useState<any>(null);
  const [showCustomActivityDetailsDialog, setShowCustomActivityDetailsDialog] = useState(false);
  const queryClient = useQueryClient();

  // Development reset mutation (only for development mode)
  const resetProgressionMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/lead-progression/reset/${leadId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      toast({
        title: "Progression Reset",
        description: "Lead progression data has been cleared for testing.",
      });
      // Invalidate all relevant queries to refresh the UI (both configured and manual progression)
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/manual-progression/lead-tracking`, { leadId }] });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/activity-executions/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/activities-with-dependencies/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", leadId, "activities"] });
    },
    onError: (error: any) => {
      toast({
        title: "Reset Failed",
        description: error.message || "Failed to reset lead progression data.",
        variant: "destructive",
      });
    }
  });

  // Check if lead has started progression (guided flow only)

  // Quick advance function for tick badge
  const handleQuickAdvance = async () => {
    if (!currentTrackingData || !leadData) return;
    
    try {
      console.log('Quick advance debug:', {
        currentStageId: leadData?.currentStageId,
        currentStageName: leadData?.currentStage?.name,
        propCurrentStage: currentStage,
        currentPhaseStages: currentPhaseStages.map(s => ({ id: s.leadStageId, name: s.leadStage?.name }))
      });

      // Find next stage - use stage ID instead of name for more reliable matching
      const currentStageMapping = currentPhaseStages.find(
        stage => stage.leadStageId === leadData?.currentStageId
      );
      
      // Find next stage mapping within current phase
      const sortedCurrentPhaseStages = [...currentPhaseStages].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      const currentIndex = sortedCurrentPhaseStages.findIndex(stage => stage.leadStage?.name === (leadData?.currentStage?.name || currentStage));
      const nextStageInPhase = currentIndex >= 0 && currentIndex < sortedCurrentPhaseStages.length - 1 
        ? sortedCurrentPhaseStages[currentIndex + 1] 
        : null;

      let nextStageMapping = nextStageInPhase;
      
      // If no next stage in current phase, find next phase's first stage
      if (!nextStageInPhase && currentStageMapping) {
        const allPhaseStages = phaseStageMapping || [];
        const currentPhaseOrder = currentTrackingData?.phase?.sortOrder || 0;
        const nextPhaseStages = allPhaseStages.filter((stage: any) => 
          (stage.phase?.sortOrder || 0) > currentPhaseOrder
        ).sort((a: any, b: any) => (a.phase?.sortOrder || 0) - (b.phase?.sortOrder || 0));
        
        if (nextPhaseStages.length > 0) {
          const nextPhaseId = nextPhaseStages[0].phaseId;
          const nextPhaseFirstStage = nextPhaseStages
            .filter((stage: any) => stage.phaseId === nextPhaseId)
            .sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0))[0];
          
          nextStageMapping = nextPhaseFirstStage;
        }
      }

      if (nextStageMapping?.leadStageId) {
        // Check if next stage is an end stage
        const nextStage = nextStageMapping.leadStage;
        const payload: any = {
          newStageId: nextStageMapping.leadStageId,
          notes: 'Quick advancement via progression tracker'
        };

        // Only add expected closure date if it's not an end stage
        if (!nextStage?.isEndStage) {
          // Use current expected closure date if exists, otherwise set to 30 days from now
          const currentExpectedDate = leadData?.expectedClosureDate;
          const expectedDate = currentExpectedDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          payload.expectedClosureDate = expectedDate.toISOString();
        }

        // Advance to next stage
        const response = await apiRequest(`/api/leads/${leadId}/advance-stage`, {
          method: 'POST',
          body: payload
        });

        if (response.success) {
          // Show success notification
          toast({
            title: "Stage Advanced",
            description: response.message || `Lead advanced to ${nextStage?.name}`,
          });

          // Refresh data
          queryClient.invalidateQueries({ queryKey: [`/api/leads`, leadId] });
          queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
        } else {
          toast({
            title: "Error",
            description: response.error || "Failed to advance stage",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Error advancing stage:', error);
    }
  };

  // Fetch system phase configuration to determine if we're using phases or stages-only mode
  const { data: systemPhaseConfig } = useQuery<any>({
    queryKey: ['/api/lead-progression/system-config'],
    queryFn: async () => {
      const response = await fetch('/api/lead-progression/system-config');
      if (!response.ok) return null;
      return response.json();
    },
  });

  // Always fetch progression tracking data to check if lead has started progression
  const { data: leadProgressionData } = useQuery<any>({
    queryKey: [`/api/lead-progression/tracking/${leadId}`],
    queryFn: async () => {
      const response = await fetch(`/api/lead-progression/tracking/${leadId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!leadId,
  });

  // Fetch manual progression tracking data to check if manual progression has started
  const { data: manualProgressionData, isLoading: manualProgressionLoading } = useQuery<any>({
    queryKey: [`/api/manual-progression/lead-tracking`, { leadId }],
    queryFn: async () => {
      const response = await fetch(`/api/manual-progression/lead-tracking?leadId=${leadId}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!leadId,
  });

  // Fetch current lead data to get current stage information
  const { data: leadData } = useQuery<any>({
    queryKey: [`/api/leads/${leadId}`],
    queryFn: async () => {
      const response = await fetch(`/api/leads/${leadId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!leadId,
  });

  // Check if phases are enabled in system configuration
  const phasesEnabled = systemPhaseConfig?.phaseUsage !== 'no_phases';
  
  // Check if progression has started based on actual tracking data (either configured or manual)
  const hasConfiguredProgression = Array.isArray(leadProgressionData) ? leadProgressionData.length > 0 : !!leadProgressionData;
  const hasManualProgression = Array.isArray(manualProgressionData) ? manualProgressionData.length > 0 : !!manualProgressionData;
  const hasStartedProgression = hasConfiguredProgression || hasManualProgression;
  
  // Determine the progression type for display
  const progressionType = hasConfiguredProgression ? 'Configured Flow' : hasManualProgression ? 'Manual Flow' : null;
  
  // Don't show anything while still loading progression data
  const isLoadingProgression = manualProgressionLoading;

  // Get the current phase ID from progression tracking (data is an array, get the latest active tracking)
  const currentTrackingData = Array.isArray(leadProgressionData) ? 
    leadProgressionData.find(data => data.status === 'active') || leadProgressionData[0] : 
    leadProgressionData;
  const currentPhaseId = currentTrackingData?.phaseId;
  
  // Get manual progression data for combined display (manual progression uses different field names)
  const currentManualProgressionData = Array.isArray(manualProgressionData) ? 
    manualProgressionData.find(data => data.status === 'active') || manualProgressionData[0] : 
    manualProgressionData;
    

  
  // Get current stage from lead data instead of props for real-time updates
  const actualCurrentStage = leadData?.currentStage?.name || currentStage || 'Not Set';



  // Fetch configured activities with dependency status for current phase
  const { data: configuredActivities = [] } = useQuery<LeadProgressionActivity[]>({
    queryKey: [`/api/lead-progression/activities-with-dependencies/${leadId}`, currentPhaseId],
    queryFn: async () => {
      if (!currentPhaseId) return [];
      const response = await fetch(`/api/lead-progression/activities-with-dependencies/${leadId}?phaseId=${currentPhaseId}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!currentPhaseId && !!hasStartedProgression,
  });

  // Fetch activity executions for this lead
  const { data: activityExecutions = [] } = useQuery<ActivityExecution[]>({
    queryKey: [`/api/lead-progression/activity-executions/${leadId}`, currentTrackingData?.id],
    queryFn: async () => {
      const response = await fetch(`/api/lead-progression/activity-executions/${leadId}?phaseTrackingId=${currentTrackingData?.id}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!currentTrackingData?.id,
  });

  // Fetch all activities using unified route and filter for custom ones
  const { data: allActivities = [] } = useQuery<any[]>({
    queryKey: [`/api/leads/${leadId}/activities`],
    enabled: !!hasStartedProgression,
  });

  // Filter custom activities from unified activities response
  const customActivities = allActivities.filter(activity => activity.type === 'custom');

  // Fetch activity actions to calculate real max points
  const { data: activityActions = [] } = useQuery<any[]>({
    queryKey: ['/api/lead-progression/actions'],
    queryFn: async () => {
      const response = await fetch('/api/lead-progression/actions');
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Fetch phase-stage mappings to show stage progression intelligence
  const { data: phaseStageMapping = [] } = useQuery<any[]>({
    queryKey: ['/api/lead-progression/phase-stages'],
    queryFn: async () => {
      const response = await fetch('/api/lead-progression/phase-stages');
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Get current phase stage mappings for stage progression intelligence
  const currentPhaseStages = phaseStageMapping.filter(
    mapping => mapping.phaseId === currentTrackingData?.phaseId
  ).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  // Debug logging with detailed breakdown
  console.log('ActivityCharter Debug - DETAILED:', {
    leadId,
    rawLeadProgressionData: leadProgressionData,
    rawManualProgressionData: manualProgressionData,
    hasConfiguredProgression,
    hasManualProgression,
    hasStartedProgression,
    isLoadingProgression,
    currentStage: leadData?.currentStage?.name || currentStage,
    configuredActivitiesLength: configuredActivities.length,
    configuredActivitiesQueryEnabled: !!currentPhaseId,
    progressionDataQueryEnabled: !!hasStartedProgression,
    manualProgressionData: manualProgressionData?.length || 0
  });

  // CRITICAL DEBUG: Log what will render
  if (isLoadingProgression) {
    console.log('RENDER: Loading spinner');
  } else if (!hasStartedProgression) {
    console.log('RENDER: Start Progression button - THIS IS THE PROBLEM!');
  } else {
    console.log('RENDER: Activity Charter (progression started)');
  }

  // Calculate progress
  const totalConfiguredActivities = configuredActivities.length;
  const completedConfiguredActivities = activityExecutions.filter(
    exec => exec.status === 'completed' && 
    configuredActivities.some(activity => activity.id === exec.activityId)
  ).length;
  const progressPercentage = totalConfiguredActivities > 0 
    ? (completedConfiguredActivities / totalConfiguredActivities) * 100 
    : 0;

  const getActivityIcon = (activityType?: string) => {
    const IconComponent = activityTypeIcons[activityType as keyof typeof activityTypeIcons] || activityTypeIcons.default;
    return IconComponent;
  };

  const getExecutionStatus = (activityId: number) => {
    return activityExecutions.find(exec => exec.activityId === activityId);
  };

  // Check if progression has changed since activity completion (prevents editing)
  const hasProgressionChanged = (execution: ActivityExecution) => {
    if (!execution || !leadData) return false;
    
    // Get the phase tracking data at the time of activity completion
    const completionPhaseTrackingId = execution.phaseTrackingId;
    const currentActiveTracking = Array.isArray(leadProgressionData) ? 
      leadProgressionData.find(track => track.isActive) : leadProgressionData;
    
    // If phase tracking has changed since completion, prevent editing
    return completionPhaseTrackingId && currentActiveTracking && 
           completionPhaseTrackingId !== currentActiveTracking.id;
  };

  const calculateMaxPointsForActivity = (activityId: number) => {
    const actionsForActivity = activityActions.filter(action => action.activityId === activityId && action.isActive);
    if (actionsForActivity.length === 0) return 0;
    
    // Maximum possible points is the highest single action's max points
    // (since only one action can be achieved per activity execution)
    return Math.max(...actionsForActivity.map(action => action.maxPoints || 0));
  };

  const renderActivityStatus = (activity: LeadProgressionActivity) => {
    const execution = getExecutionStatus(activity.id);
    const IconComponent = getActivityIcon(activity.activityType?.code);
    
    // Calculate real max points for this activity based on actions
    const maxPoints = calculateMaxPointsForActivity(activity.id);
    const achievedPoints = execution?.pointsEarned || execution?.pointsAwarded || 0;
    
    // Check dependency status - assume the activity has canStart property from API
    const canStart = (activity as any).canStart !== false; // Default to true if not specified
    const dependencyReason = (activity as any).dependencyReason || '';
    const isBlocked = !canStart;
    
    // Debug execution data
    if (execution?.status === 'completed') {
      console.log('Activity execution data:', { 
        activityId: activity.id, 
        execution,
        achievedPoints,
        maxPoints
      });
    }

    if (!execution || execution.status === 'pending') {
      return (
        <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-full">
              <IconComponent className="h-4 w-4 text-gray-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">{activity.name}</p>
              {activity.description && (
                <p className="text-xs text-muted-foreground">{activity.description}</p>
              )}
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-xs bg-gray-50">
                  Max: {maxPoints} pts
                </Badge>
                {activity.isMandatory && (
                  <Badge variant="outline" className="text-xs text-orange-700 border-orange-300">Required</Badge>
                )}
                {isBlocked && (activity as any).dependsOnActivity && (
                  <Badge variant="outline" className="text-xs text-red-700 border-red-300 bg-red-50">
                    Dependent on {(activity as any).dependsOnActivity.name}
                  </Badge>
                )}
                {!isBlocked && (activity as any).dependsOnActivity && (
                  <Badge variant="outline" className="text-xs text-blue-700 border-blue-300 bg-blue-50">
                    Dependent on {(activity as any).dependsOnActivity.name}
                  </Badge>
                )}
              </div>
              {isBlocked && dependencyReason && (
                <p className="text-xs text-red-600 mt-1">
                  {dependencyReason}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              variant={isBlocked ? "ghost" : "outline"}
              className={`text-xs ${isBlocked ? 'opacity-50 cursor-not-allowed' : ''}`}
              disabled={isBlocked}
              onClick={() => {
                if (!isBlocked) {
                  setSelectedActivity(activity);
                  setSelectedExecution(null); // Reset for new execution
                  setModalMode('new');
                  setShowExecutionModal(true);
                }
              }}
              title={isBlocked ? (dependencyReason || `Blocked - depends on ${(activity as any).dependsOnActivity?.name || 'another activity'}`) : 'Start activity'}
            >
              <Play className="h-3 w-3 mr-1" />
              {isBlocked ? 'Blocked' : 'Start'}
            </Button>
          </div>
        </div>
      );
    }

    if (execution.status === 'completed') {
      return (
        <div className="flex items-center justify-between p-3 border rounded-lg bg-green-50 border-green-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-full">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">{activity.name}</p>
              {execution.notes && (
                <p className="text-xs text-muted-foreground">{execution.notes}</p>
              )}
              {execution.completedAt && (
                <p className="text-xs text-green-600">
                  Completed {new Date(execution.completedAt).toLocaleDateString()}
                </p>
              )}
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                  Scored: {achievedPoints}/{maxPoints} pts
                </Badge>
                {achievedPoints === maxPoints && (
                  <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">
                    Perfect Score!
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              variant="ghost" 
              className="text-xs"
              onClick={() => {
                setSelectedActivity(activity);
                setSelectedExecution(execution);
                setModalMode('view'); // Set mode to view
                setShowExecutionModal(true);
              }}
            >
              <Eye className="h-3 w-3" />
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              className="text-xs"
              disabled={hasProgressionChanged(execution)}
              onClick={() => {
                if (!hasProgressionChanged(execution)) {
                  setSelectedActivity(activity);
                  setSelectedExecution(execution);
                  setModalMode('edit');
                  setShowExecutionModal(true);
                }
              }}
              title={hasProgressionChanged(execution) ? "Cannot edit - stage/phase has changed due to progression" : "Edit activity execution"}
            >
              <Edit3 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      );
    }

    if (execution.status === 'in_progress') {
      return (
        <div className="flex items-center justify-between p-3 border rounded-lg bg-blue-50 border-blue-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Clock className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-sm">{activity.name}</p>
              {activity.description && (
                <p className="text-xs text-muted-foreground">{activity.description}</p>
              )}
              {execution.startedAt && (
                <p className="text-xs text-blue-600">
                  Started {new Date(execution.startedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
              In Progress
            </Badge>
            <Button 
              size="sm" 
              variant="outline" 
              className="text-xs"
              onClick={() => {
                setSelectedActivity(activity);
                setSelectedExecution(execution);
                setModalMode('edit'); // Open in edit mode to complete the activity
                setShowExecutionModal(true);
              }}
            >
              <Edit3 className="h-3 w-3 mr-1" />
              Edit
            </Button>
          </div>
        </div>
      );
    }

    return null;
  };

  // Show loading state while checking for progression data
  if (isLoadingProgression) {
    return (
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!hasStartedProgression) {
    return (
      <>
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <Target className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold text-lg mb-2">Lead Progression Not Started</h3>
                <p className="text-muted-foreground mb-4">
                  Start the lead progression to track activities and manage the sales flow.
                </p>
                <Button 
                  onClick={() => setShowStartProgressionDialog(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start Progression
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Start Progression Dialog */}
        <StartProgressionDialog
          open={showStartProgressionDialog}
          onOpenChange={setShowStartProgressionDialog}
          leadId={leadId}
          leadName={leadData?.leadName || leadData?.name || `Lead ${leadId}`}
        />
      </>
    );
  }

  return (
    <Card className="mb-6">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Activity Charter {progressionType && `[${progressionType}]`}
            </CardTitle>
            <CardDescription>
              Track and manage activities for this lead's progression
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {/* Development Reset Button (only in development mode) */}
            {process.env.NODE_ENV === 'development' && hasStartedProgression && (
              <Button 
                size="sm" 
                variant="outline"
                className="text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200"
                onClick={() => resetProgressionMutation.mutate()}
                disabled={resetProgressionMutation.isPending}
                title="Development Only: Reset all progression data for testing"
              >
                {resetProgressionMutation.isPending ? (
                  <Settings className="h-3 w-3 animate-spin mr-1" />
                ) : (
                  <RotateCcw className="h-3 w-3 mr-1" />
                )}
                Reset Progress
              </Button>
            )}
            <div className="text-right">
              {phasesEnabled ? (
                <>
                  <div className="text-sm font-medium">{currentPhase}</div>
                </>
              ) : (
                <>
                  <div className="text-sm font-medium">Stages Only</div>
                  <div className="text-xs text-muted-foreground">
                    Current: {actualCurrentStage || 'Not Set'}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Intelligence Panel - Phase and Stage Status */}
        {(currentTrackingData || !phasesEnabled || (hasManualProgression && currentManualProgressionData)) && (
          <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Current Status */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Current Status
                </h4>
                <div className="space-y-2">
                  <div className="space-y-1">
                    {phasesEnabled && currentTrackingData && (
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: currentTrackingData?.phase?.color || '#6B7280' }}
                        />
                        <span className="text-xs font-medium">
                          Phase: {currentTrackingData?.phase?.name}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-2 h-2 rounded-full bg-gray-400"
                      />
                      <span className="text-xs font-medium">
                        Stage: {actualCurrentStage || 'Not Set'}
                      </span>
                    </div>
                    {!phasesEnabled && (
                      <div className="text-xs text-blue-700 font-medium">
                        Stages-Only Mode
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="text-xs h-6 px-2"
                      onClick={() => setShowStageSelector(true)}
                      disabled={true}
                      title="Stage changes follow automatic progression rules"
                    >
                      {actualCurrentStage ? 'Change Stage' : 'Set Stage'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="text-xs h-6 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => setShowClosureDialog(true)}
                    >
                      Close Lead
                    </Button>
                  </div>
                </div>
              </div>

              {/* Stage Progress */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Stage Progress
                </h4>
                <div className="space-y-1">
                  {(() => {
                    // Find current stage mapping
                    const currentStageMapping = currentPhaseStages.find(
                      stage => stage.leadStage?.name === actualCurrentStage
                    );
                    
                    // Find next stage mapping within current phase
                    const sortedCurrentPhaseStages = [...currentPhaseStages].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
                    const currentIndex = sortedCurrentPhaseStages.findIndex(stage => stage.leadStage?.name === actualCurrentStage);
                    const nextStageInPhase = currentIndex >= 0 && currentIndex < sortedCurrentPhaseStages.length - 1 
                      ? sortedCurrentPhaseStages[currentIndex + 1] 
                      : null;

                    // If no next stage in current phase, find next phase's first stage
                    let nextStageMapping = nextStageInPhase;
                    let isNextPhase = false;
                    
                    if (!nextStageInPhase && currentStageMapping) {
                      // Find next phase
                      const allPhaseStages = phaseStageMapping || [];
                      const currentPhaseOrder = currentTrackingData?.phase?.sortOrder || 0;
                      const nextPhaseStages = allPhaseStages.filter((stage: any) => 
                        (stage.phase?.sortOrder || 0) > currentPhaseOrder
                      ).sort((a: any, b: any) => (a.phase?.sortOrder || 0) - (b.phase?.sortOrder || 0));
                      
                      if (nextPhaseStages.length > 0) {
                        // Get first stage of next phase
                        const nextPhaseId = nextPhaseStages[0].phaseId;
                        const nextPhaseFirstStage = nextPhaseStages
                          .filter((stage: any) => stage.phaseId === nextPhaseId)
                          .sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0))[0];
                        
                        nextStageMapping = nextPhaseFirstStage;
                        isNextPhase = true;
                      }
                    }

                    if (currentStageMapping && nextStageMapping) {
                      const pointsNeeded = isNextPhase 
                        ? (currentTrackingData?.phase?.minPointsToAdvance || 0) // Phase points needed for next phase
                        : (nextStageMapping.minPointsToStage || 0); // Stage points for next stage in same phase
                      
                      const currentPoints = currentTrackingData?.currentPoints || 0;
                      const progressPercent = Math.min((currentPoints / pointsNeeded) * 100, 100);
                      const canAdvance = currentPoints >= pointsNeeded;

                      return (
                        <>
                          <div className="flex justify-between text-xs">
                            <span>To {nextStageMapping.leadStage?.name}{isNextPhase ? ` (${nextStageMapping.phase?.name})` : ''}: {pointsNeeded} pts</span>
                            <span>Current: {currentPoints} pts</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-green-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>
                              {canAdvance ? 
                                'Ready to advance stage!' :
                                `${pointsNeeded - currentPoints} pts to next stage`
                              }
                            </span>
                            {canAdvance && (
                              <button 
                                onClick={() => handleQuickAdvance()}
                                className="flex items-center gap-1 bg-green-100 hover:bg-green-200 text-green-800 px-2 py-1 rounded cursor-pointer transition-colors"
                                title="Click to advance to next stage"
                              >
                                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                <span className="text-xs font-medium">Advance</span>
                              </button>
                            )}
                          </div>
                        </>
                      );
                    } else {
                      return (
                        <div className="text-xs text-muted-foreground">
                          Stage progression not configured
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>

              {/* Phase Progress */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Phase Progress
                </h4>
                <div className="space-y-1">
                  {(() => {
                    // Determine which data source to use - prioritize manual progression
                    const isManualFlow = hasManualProgression && currentManualProgressionData;
                    const currentPhasePoints = isManualFlow ? 
                      (currentManualProgressionData.currentPhasePoints || 0) : 
                      (currentTrackingData?.currentPoints || 0);
                    const phaseName = isManualFlow ? 
                      (currentManualProgressionData.currentPhase?.name || 'Current Phase') :
                      (currentTrackingData?.phase?.name || 'Current Phase');
                    const minPointsToAdvance = currentTrackingData?.phase?.minPointsToAdvance;
                    

                    
                    if (isManualFlow) {
                      // Manual progression display
                      const progressWidth = Math.min((currentPhasePoints / 50) * 100, 100);
                      return (
                        <>
                          <div className="flex justify-between text-xs">
                            <span>Phase: {phaseName}</span>
                            <span>Score: [{currentPhasePoints}]</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${progressWidth}%` }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Points earned in current phase: {currentPhasePoints}
                          </div>
                        </>
                      );
                    } else {
                      // Configured progression display
                      const progressWidth = minPointsToAdvance ? 
                        Math.min((currentPhasePoints / minPointsToAdvance) * 100, 100) : 0;
                      return (
                        <>
                          <div className="flex justify-between text-xs">
                            <span>Phase: {phaseName}</span>
                            <span>Score: [{currentPhasePoints}/{minPointsToAdvance || 'N/A'}]</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${progressWidth}%` }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {minPointsToAdvance ? 
                              `${Math.max(0, minPointsToAdvance - currentPhasePoints)} pts to next phase` :
                              'Phase advancement not configured'
                            }
                          </div>
                        </>
                      );
                    }
                  })()}
                </div>
              </div>

              {/* Next Action */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Recommended Next
                </h4>
                <div className="space-y-1">
                  {(() => {
                    // Find next mandatory activity that's not completed
                    const nextMandatory = configuredActivities
                      .filter(activity => activity.isMandatory && !getExecutionStatus(activity.id))
                      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))[0];
                    
                    // Find next non-mandatory activity that's not completed
                    const nextOptional = configuredActivities
                      .filter(activity => !activity.isMandatory && !getExecutionStatus(activity.id))
                      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))[0];

                    if (nextMandatory) {
                      return (
                        <div className="text-xs">
                          <div className="flex items-center gap-1 text-red-600 font-medium">
                            <AlertCircle className="h-3 w-3" />
                            Required: {nextMandatory.name}
                          </div>
                          <div className="text-muted-foreground text-xs mt-1">
                            Complete mandatory activities to advance
                          </div>
                        </div>
                      );
                    } else if (nextOptional) {
                      return (
                        <div className="text-xs">
                          <div className="flex items-center gap-1 text-blue-600 font-medium">
                            <Play className="h-3 w-3" />
                            Suggested: {nextOptional.name}
                          </div>
                          <div className="text-muted-foreground text-xs mt-1">
                            Continue building phase score
                          </div>
                        </div>
                      );
                    } else {
                      return (
                        <div className="text-xs">
                          <div className="flex items-center gap-1 text-green-600 font-medium">
                            <CheckCircle2 className="h-3 w-3" />
                            All activities completed
                          </div>
                          <div className="text-muted-foreground text-xs mt-1">
                            Ready for next phase or stage
                          </div>
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Progress</span>
            <span>
              {totalConfiguredActivities === 0 && hasManualProgression 
                ? "User to manage custom activities"
                : `${completedConfiguredActivities}/${totalConfiguredActivities} activities completed`
              }
            </span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'configured' | 'custom')}>
          <div className="flex items-center justify-between mb-4">
            <TabsList className="grid w-auto grid-cols-2">
              <TabsTrigger value="configured" className="flex items-center gap-2">
                <Target className="h-3 w-3" />
                Configured Activities
              </TabsTrigger>
              <TabsTrigger value="custom" className="flex items-center gap-2">
                <Plus className="h-3 w-3" />
                Custom Activities
              </TabsTrigger>
            </TabsList>
            
            <Button 
              size="sm" 
              onClick={() => setShowUnifiedActivityDialog(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-3 w-3" />
              Add Activity
            </Button>
          </div>

          <TabsContent value="configured" className="space-y-3">
            {configuredActivities.length > 0 ? (
              <div className="space-y-2">
                {configuredActivities
                  .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
                  .map((activity) => (
                    <div key={activity.id}>
                      {renderActivityStatus(activity)}
                    </div>
                  ))
                }
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold mb-2">No Configured Activities</h3>
                <p className="text-muted-foreground text-sm">
                  No activities are configured for the current phase. Contact your administrator to set up activities.
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="custom" className="space-y-3">
            {customActivities.length > 0 ? (
              <div className="space-y-2">
                {customActivities.map((activity) => (
                  <div key={activity.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 rounded-full">
                        <Activity className="h-4 w-4 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{activity.title}</p>
                        <p className="text-xs text-muted-foreground">{activity.description}</p>
                        <p className="text-xs text-purple-600">Custom Activity</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {activity.status}
                      </Badge>
                      {activity.pointsEarned && activity.pointsEarned > 0 && (
                        <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                          +{activity.pointsEarned} pts
                        </Badge>
                      )}
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-xs"
                        onClick={() => {
                          console.log('🔍 CLICKED CUSTOM ACTIVITY DEBUG:', {
                            activityRaw: activity,
                            hasTemplateId: !!activity.templateId,
                            templateId: activity.templateId,
                            hasTemplate: !!activity.template,
                            template: activity.template,
                            templateData: activity.templateData
                          });
                          setSelectedCustomActivity(activity);
                          setShowCustomActivityDetailsDialog(true);
                        }}
                      >
                        <Eye className="h-3 w-3" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-xs"
                        onClick={() => {
                          setEditingCustomActivity(activity);
                          setShowUnifiedActivityDialog(true);
                        }}
                      >
                        <Edit3 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Plus className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold mb-2">No Custom Activities</h3>
                <p className="text-muted-foreground text-sm">
                  Add custom activities to track additional tasks and follow-ups for this lead.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Unified Activity Dialog */}
        <UnifiedActivityDialog
          isOpen={showUnifiedActivityDialog}
          onClose={() => {
            setShowUnifiedActivityDialog(false);
            setEditingCustomActivity(null);
          }}
          leadId={leadId}
          mode={editingCustomActivity ? "edit" : "create"}
          existingActivity={editingCustomActivity}
        />

        {/* Activity Execution - Using Unified Dialog */}
        {selectedActivity && currentTrackingData && (
          <UnifiedActivityDialog
            isOpen={showExecutionModal}
            onClose={() => {
              setShowExecutionModal(false);
              setSelectedActivity(null);
              setSelectedExecution(null);
              setModalMode('new');
            }}
            leadId={leadId}
            mode="create"
            onSuccess={() => {
              // Invalidate all lead-related queries to refresh the entire lead detail view
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/activity-executions/${leadId}`] });
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
              queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
              queryClient.invalidateQueries({ queryKey: [`/api/leads`, leadId] });
              queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}/activities`] });
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/activities-with-dependencies/${leadId}`] });
              queryClient.invalidateQueries({ queryKey: ['/api/leads/with-progression'] });
            }}
          />
        )}

        {/* Lead Stage Selector */}
        <LeadStageSelector
          leadId={leadId}
          currentPhaseId={currentTrackingData?.phaseId}
          currentStage={actualCurrentStage}
          isOpen={showStageSelector}
          onClose={() => setShowStageSelector(false)}
          onStageUpdate={(stage) => {
            queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
          }}
        />

        {/* Lead Closure Dialog */}
        <LeadClosureDialog
          leadId={leadId}
          leadName={`Lead ${leadId}`} // TODO: Get actual lead name from props or query
          isOpen={showClosureDialog}
          onClose={() => setShowClosureDialog(false)}
          onLeadClosed={(data) => {
            queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
            queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
          }}
        />

        {/* Custom Activity Details Dialog */}
        {selectedCustomActivity && (
          <ActivityDetailsDialog
            activity={{
              id: `custom-${selectedCustomActivity.id}`,
              title: selectedCustomActivity.title,
              description: selectedCustomActivity.description,
              type: 'custom',
              completed: selectedCustomActivity.status === 'completed',
              createdAt: selectedCustomActivity.createdAt,
              completedBy: selectedCustomActivity.createdBy,
              pointsEarned: calculateActivityPoints(selectedCustomActivity.actionExecutionData, selectedCustomActivity.template),
              activityType: selectedCustomActivity.activityType?.name || 'Custom Activity',
              source: 'Manual Entry',
              templateId: selectedCustomActivity.templateId,
              executionData: {
                id: selectedCustomActivity.id,
                status: selectedCustomActivity.status,
                pointsEarned: selectedCustomActivity.pointsEarned || calculateActivityPoints(selectedCustomActivity.actionExecutionData, selectedCustomActivity.template),
                notes: selectedCustomActivity.notes,
                completedAt: selectedCustomActivity.completedAt,
                templateFieldsData: selectedCustomActivity.templateData,
                actionExecutions: selectedCustomActivity.actionExecutionData?.completedActionIds?.map((actionId: number) => {
                  const action = selectedCustomActivity.template?.actions?.find((a: any) => a.id === actionId);
                  return {
                    actionId,
                    name: action?.name || 'Unknown Action',
                    outcomeAchieved: true,
                    notes: action?.description || '',
                    action: action
                  };
                }) || []
              }
            }}
            leadId={parseInt(leadId)}
            isOpen={showCustomActivityDetailsDialog}
            onClose={() => {
              setSelectedCustomActivity(null);
              setShowCustomActivityDetailsDialog(false);
            }}
            mode="view"
          />
        )}
      </CardContent>
    </Card>
  );
}