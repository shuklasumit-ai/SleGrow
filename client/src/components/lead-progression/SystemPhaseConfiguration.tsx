import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Settings, 
  CheckCircle2, 
  AlertCircle, 
  Star,
  Crown,
  Layers,
  Ban,
  RefreshCw,
  Play,
  Plus
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SystemPhaseConfig {
  id: number;
  phaseUsageMode: string;
  isActive: boolean;
  description: string | null;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

interface LeadProgressionPhase {
  id: number;
  name: string;
  code: string;
  description: string | null;
  sortOrder: number | null;
  color: string | null;
  minPointsToAdvance: number | null;
  isStartingPhase: boolean;
  isSystemDefault: boolean;
  isDeletable: boolean;
  isActive: boolean;
  createdBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export function SystemPhaseConfiguration() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedMode, setSelectedMode] = useState<string>("");

  // Fetch current system configuration
  const { data: systemConfig, isLoading: configLoading } = useQuery<SystemPhaseConfig | null>({
    queryKey: ["/api/lead-progression/system-config"],
  });

  // Fetch all phases
  const { data: phases = [], isLoading: phasesLoading } = useQuery<LeadProgressionPhase[]>({
    queryKey: ["/api/lead-progression/phases"],
  });

  // Fetch starting phase
  const { data: startingPhase } = useQuery<LeadProgressionPhase | null>({
    queryKey: ["/api/lead-progression/starting-phase"],
  });

  // Synchronize selectedMode with current configuration when it loads
  useEffect(() => {
    if (systemConfig && !selectedMode) {
      setSelectedMode(systemConfig.phaseUsageMode);
    }
  }, [systemConfig, selectedMode]);

  // Update system configuration
  const updateConfigMutation = useMutation({
    mutationFn: async (phaseUsageMode: string) => {
      return apiRequest("/api/lead-progression/system-config", {
        method: "POST",
        body: JSON.stringify({ 
          phaseUsageMode,
          description: `Phase usage mode set to: ${phaseUsageMode}`
        }),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-progression/system-config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-progression/phases"] });
      toast({
        title: "Success",
        description: "Phase configuration updated successfully",
      });
    },
    onError: (error: any) => {
      console.error("Update config error:", error);
      toast({
        title: "Error",
        description: "Failed to update phase configuration",
        variant: "destructive",
      });
    },
  });

  // Initialize default phases
  const initializePhasesMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/lead-progression/initialize-default-phases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-progression/phases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-progression/starting-phase"] });
      toast({
        title: "Success",
        description: "System default phases initialized successfully",
      });
    },
    onError: (error: any) => {
      console.error("Initialize phases error:", error);
      toast({
        title: "Error", 
        description: "Failed to initialize system default phases",
        variant: "destructive",
      });
    },
  });

  // Set starting phase
  const setStartingPhaseMutation = useMutation({
    mutationFn: async (phaseId: number) => {
      const response = await fetch(`/api/lead-progression/set-starting-phase/${phaseId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-progression/starting-phase"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-progression/phases"] });
      toast({
        title: "Success",
        description: "Starting phase updated successfully",
      });
    },
    onError: (error: any) => {
      console.error("Set starting phase error:", error);
      toast({
        title: "Error",
        description: `Failed to update starting phase: ${error.message || error}`,
        variant: "destructive",
      });
    },
  });

  const handleModeChange = async () => {
    await updateConfigMutation.mutateAsync(selectedMode);
    
    // If switching to system_default mode and no system phases exist, initialize them
    if (selectedMode === "system_default") {
      const systemPhases = phases.filter(p => p.isSystemDefault);
      if (systemPhases.length === 0) {
        await initializePhasesMutation.mutateAsync();
      }
    }
  };

  const handleSetStartingPhase = (phaseId: number) => {
    setStartingPhaseMutation.mutate(phaseId);
  };

  const currentMode = systemConfig?.phaseUsageMode || "system_default";
  
  // Fix the phase filtering logic based on current mode and isSystemDefault field
  const systemPhases = currentMode === "system_default" ? phases.filter(p => p.isSystemDefault) : [];
  const customPhases = currentMode === "custom_phases" ? phases.filter(p => !p.isSystemDefault) : [];
  
  // For stages_only mode, we don't show any phases
  const shouldShowStartingPhaseConfig = currentMode !== "stages_only";

  if (configLoading || phasesLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
        <span className="ml-2">Loading phase configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-blue-600" />
            System Phase Configuration
          </CardTitle>
          <CardDescription>
            Configure how phases are used system-wide. Choose between system default phases, custom phases, or stages-only mode.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Configuration Display */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900">Current Configuration</p>
                <p className="text-sm text-gray-600">
                  {currentMode === "system_default" && "Using System Default Phases"}
                  {currentMode === "custom_phases" && "Using Custom Phases"}
                  {currentMode === "stages_only" && "Stages Only (No Phases)"}
                </p>
              </div>
              <Badge variant={currentMode === "system_default" ? "default" : "secondary"}>
                {currentMode.replace("_", " ").toUpperCase()}
              </Badge>
            </div>
          </div>

          {/* Phase Mode Selection */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Select Phase Usage Mode</Label>
            
            <RadioGroup
              value={selectedMode}
              onValueChange={setSelectedMode}
              className="space-y-4"
            >
              {/* System Default Phases */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="system_default" id="system_default" />
                  <Label htmlFor="system_default" className="flex items-center gap-2 cursor-pointer">
                    <Crown className="h-4 w-4 text-yellow-600" />
                    <span className="font-medium">System Default Phases</span>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                      Recommended
                    </Badge>
                  </Label>
                </div>
                <div className="ml-6 text-sm text-gray-600">
                  Use the 5 predefined phases: Discovery, Prospect, Nurture, Negotiation, Closure. 
                  These phases cannot be deleted but can be modified for activities, points, and stages.
                </div>
                
                {selectedMode === "system_default" && (
                  <div className="ml-6 space-y-2">
                    {systemPhases.length > 0 ? (
                      <Alert>
                        <CheckCircle2 className="h-4 w-4" />
                        <AlertDescription>
                          System default phases are already initialized ({systemPhases.length} phases).
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          System default phases will be automatically created when you apply this configuration.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </div>

              {/* Custom Phases */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="custom_phases" id="custom_phases" />
                  <Label htmlFor="custom_phases" className="flex items-center gap-2 cursor-pointer">
                    <Layers className="h-4 w-4 text-purple-600" />
                    <span className="font-medium">Custom Phases</span>
                  </Label>
                </div>
                <div className="ml-6 text-sm text-gray-600">
                  Create and manage your own custom phases. Go to <strong>Settings → Lead Phase Settings → Phase Management</strong> to create custom phases.
                </div>
                
                {selectedMode === "custom_phases" && customPhases.length > 0 && (
                  <div className="ml-6">
                    <Alert>
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        {customPhases.length} custom phase{customPhases.length !== 1 ? 's' : ''} available.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}
              </div>

              {/* Stages Only */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="stages_only" id="stages_only" />
                  <Label htmlFor="stages_only" className="flex items-center gap-2 cursor-pointer">
                    <Ban className="h-4 w-4 text-red-600" />
                    <span className="font-medium">Stages Only (No Phases)</span>
                  </Label>
                </div>
                <div className="ml-6 text-sm text-gray-600">
                  Don't use phases at all. Only use Lead Stages for progression tracking. 
                  Phase-related features will be marked as "Not Applicable".
                </div>
                
                {selectedMode === "stages_only" && (
                  <div className="ml-6">
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Lead Stages must be configured for this mode to work properly.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}
              </div>
            </RadioGroup>

            {/* Apply Configuration Button */}
            <div className="pt-4">
              <Button
                onClick={handleModeChange}
                disabled={selectedMode === currentMode || updateConfigMutation.isPending || initializePhasesMutation.isPending}
                className="flex items-center gap-2"
              >
                {(updateConfigMutation.isPending || initializePhasesMutation.isPending) ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Apply Configuration
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Starting Phase Configuration */}
      {currentMode !== "stages_only" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-green-600" />
              Starting Phase Configuration
            </CardTitle>
            <CardDescription>
              {currentMode === "system_default" 
                ? "Discovery Phase is automatically set as the starting phase for System Default mode."
                : currentMode === "custom_phases"
                ? "Select which custom phase should be the default starting phase for new leads."
                : "Starting phase configuration is not applicable in stages-only mode."
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* System Default Mode - Show all phases with Discovery highlighted */}
              {currentMode === "system_default" && (
                <div className="space-y-4">
                  {systemPhases.length > 0 ? (
                    <div className="space-y-4">
                      <Alert>
                        <CheckCircle2 className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Discovery Phase</strong> is automatically set as the starting phase. 
                          All new leads will begin in the Discovery phase when using System Default configuration.
                        </AlertDescription>
                      </Alert>
                      
                      {/* Show all system default phases */}
                      <div className="space-y-3">
                        {systemPhases
                          .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
                          .map((phase, index) => {
                            const isStartingPhase = phase.id === startingPhase?.id;
                            
                            return (
                              <div 
                                key={phase.id}
                                className={`p-4 rounded-lg border-2 ${
                                  isStartingPhase 
                                    ? 'border-green-500 bg-green-50' 
                                    : 'border-gray-200 bg-gray-50'
                                }`}
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-3">
                                    <div 
                                      className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                                      style={{ backgroundColor: phase.color || '#6B7280' }}
                                    >
                                      {index + 1}
                                    </div>
                                    <div>
                                      <span className="font-medium">{phase.name}</span>
                                      <div className="flex items-center gap-2 mt-1">
                                        <Badge variant="outline" className="text-xs">{phase.code}</Badge>
                                        {isStartingPhase && (
                                          <Badge variant="default" className="bg-green-600">
                                            <Star className="h-3 w-3 mr-1" />
                                            Starting Phase
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                
                                {phase.description && (
                                  <p className="text-sm text-gray-600 mb-2">
                                    {phase.description}
                                  </p>
                                )}
                                
                                <div className="flex items-center justify-between text-xs text-gray-500">
                                  <span>
                                    {phase.minPointsToAdvance 
                                      ? `${phase.minPointsToAdvance} points to advance`
                                      : 'Final phase'
                                    }
                                  </span>
                                  <Badge variant="outline" className="text-xs">
                                    System Default
                                  </Badge>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        System default phases need to be initialized first. Apply the System Default configuration above.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* Custom Phases Mode - User Selection */}
              {currentMode === "custom_phases" && (
                <div className="space-y-4">
                  {customPhases.length === 0 ? (
                    <div className="space-y-4">
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          No custom phases found. Create your first phase to enable starting phase selection.
                        </AlertDescription>
                      </Alert>
                      <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-blue-900">Ready to create custom phases?</p>
                          <p className="text-xs text-blue-700">
                            Navigate to the <strong>Phases tab</strong> to create your first custom phase, then return here to set the starting phase.
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-blue-700 border-blue-300 hover:bg-blue-100"
                          onClick={() => {
                            // Navigate to phases tab - this will be handled by parent component state
                            const event = new CustomEvent('navigate-to-phases-tab');
                            window.dispatchEvent(event);
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Create Phases
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {customPhases
                          .filter(p => p.isActive)
                          .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
                          .map((phase) => (
                            <div
                              key={phase.id}
                              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                                phase.isStartingPhase
                                  ? "border-green-500 bg-green-50"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                              onClick={() => handleSetStartingPhase(phase.id)}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: phase.color || "#6b7280" }}
                                  />
                                  <span className="font-medium">{phase.name}</span>
                                </div>
                                {phase.isStartingPhase && (
                                  <Badge variant="default" className="bg-green-600">
                                    <Star className="h-3 w-3 mr-1" />
                                    Starting
                                  </Badge>
                                )}
                              </div>
                              
                              <p className="text-sm text-gray-600 mb-2">
                                {phase.description || "No description"}
                              </p>
                              
                              <div className="flex items-center justify-between text-xs text-gray-500">
                                <span>Sort: {phase.sortOrder}</span>
                                <Badge variant="outline" className="text-xs">
                                  Custom
                                </Badge>
                              </div>
                            </div>
                          ))}
                      </div>
                      
                      {startingPhase && customPhases.some(p => p.id === startingPhase.id) && (
                        <Alert>
                          <CheckCircle2 className="h-4 w-4" />
                          <AlertDescription>
                            <strong>{startingPhase.name}</strong> is currently set as the starting phase. 
                            New leads will automatically begin in this phase.
                          </AlertDescription>
                        </Alert>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}