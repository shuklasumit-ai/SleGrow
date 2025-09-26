import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { AlertCircle, Play, Settings, User, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

interface StartProgressionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: string;
  leadName: string;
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

export function StartProgressionDialog({ 
  open, 
  onOpenChange, 
  leadId, 
  leadName 
}: StartProgressionDialogProps) {
  const [selectedFlow, setSelectedFlow] = useState<'configured' | 'manual'>('configured');
  const queryClient = useQueryClient();

  // Fetch lead progression phases to check if configured flow is available
  const { data: phases = [], isLoading: phasesLoading } = useQuery<LeadProgressionPhase[]>({
    queryKey: ['/api/lead-progression/phases'],
    enabled: open,
  });

  // Check if lead stages are properly configured
  const { data: leadStagesValidation, isLoading: validationLoading } = useQuery<{
    isValid: boolean;
    leadStagesCount: number;
    activeLeadStagesCount: number;
    hasBeginStage: boolean;
    hasEndStage: boolean;
    issues: string[];
  }>({
    queryKey: ['/api/lead-progression/validate-lead-stages'],
    enabled: open,
  });

  // Check if manual progression is configured
  const { data: manualProgressionStats, isLoading: manualStatsLoading } = useQuery<{
    isEnabled: boolean;
    totalPhases: number;
    totalStages: number;
    totalActivities: number;
    totalActionResults: number;
  }>({
    queryKey: ['/api/manual-progression/stats'],
    enabled: open,
  });

  // Start progression mutation
  const startProgressionMutation = useMutation({
    mutationFn: async (data: { leadId: number; flowType: string; phaseId?: number }) => {
      if (data.flowType === 'manual') {
        // Start manual progression - this would be implemented when manual progression execution is ready
        return apiRequest(`/api/manual-progression/start`, {
          method: 'POST',
          body: JSON.stringify({
            leadId: data.leadId,
            status: 'active'
          })
        });
      } else {
        // Start configured flow with the first phase
        if (phases.length > 0) {
          const firstPhase = phases.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))[0];
          return apiRequest(`/api/lead-progression/start-phase`, {
            method: 'POST',
            body: JSON.stringify({
              leadId: data.leadId,
              phaseId: firstPhase.id,
              status: 'active'
            })
          });
        } else {
          throw new Error('No phases configured for progression');
        }
      }
    },
    onSuccess: () => {
      toast({
        title: "Lead Progression Started",
        description: `Progression flow has been started for ${leadName}`,
      });
      
      // Invalidate relevant queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/leads/with-progression'] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/manual-progression/lead-tracking`] });
      
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start lead progression",
        variant: "destructive",
      });
    },
  });

  const handleStartProgression = () => {
    startProgressionMutation.mutate({
      leadId: parseInt(leadId),
      flowType: selectedFlow,
    });
  };

  const isLoading = phasesLoading || validationLoading || manualStatsLoading;
  const hasConfiguredFlow = phases.length > 0 && leadStagesValidation?.isValid;
  const hasManualFlow = (manualProgressionStats?.totalPhases || 0) > 0 && leadStagesValidation?.isValid;
  const canUseConfiguredFlow = hasConfiguredFlow && !isLoading;
  const canUseManualFlow = hasManualFlow && !isLoading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="h-5 w-5 text-blue-600" />
            Start Lead Progression
          </DialogTitle>
          <DialogDescription>
            Choose a progression workflow type for <strong>{leadName}</strong> - either structured configured flow or flexible manual flow.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Configured Flow Option */}
              <Card 
                className={`border-2 transition-colors cursor-pointer ${
                  selectedFlow === 'configured'
                    ? canUseConfiguredFlow
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-300 bg-gray-50'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
                onClick={() => canUseConfiguredFlow && setSelectedFlow('configured')}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Settings className="h-4 w-4 text-blue-600" />
                      <CardTitle className={`text-base flex items-center gap-2 ${!canUseConfiguredFlow ? "opacity-50" : ""}`}>
                        Configured Flow
                        <Badge variant="secondary" className="text-xs">Structured</Badge>
                      </CardTitle>
                    </div>
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedFlow === 'configured' ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                    }`}>
                      {selectedFlow === 'configured' && (
                        <div className="w-full h-full rounded-full bg-blue-500 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <CardDescription className={!canUseConfiguredFlow ? "opacity-50" : ""}>
                    Follow predefined progression phases with structured activities and automated scoring.
                  </CardDescription>
                  
                  {!canUseConfiguredFlow && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-yellow-800">
                          <p className="font-medium mb-1">Configuration Required</p>
                          <p className="text-xs">
                            {!leadStagesValidation?.isValid 
                              ? "Lead stages need to be configured first."
                              : "No progression phases found."
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {canUseConfiguredFlow && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <div className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-blue-800">
                          <p className="font-medium mb-1">Ready to Start</p>
                          <p className="text-xs">
                            {phases.length} phases with {leadStagesValidation?.activeLeadStagesCount || 0} active stages.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Manual Flow Option */}
              <Card 
                className={`border-2 transition-colors cursor-pointer ${
                  selectedFlow === 'manual'
                    ? canUseManualFlow
                      ? 'border-green-500 bg-green-50' 
                      : 'border-gray-300 bg-gray-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
                onClick={() => canUseManualFlow && setSelectedFlow('manual')}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <User className="h-4 w-4 text-green-600" />
                      <CardTitle className={`text-base flex items-center gap-2 ${!canUseManualFlow ? "opacity-50" : ""}`}>
                        Manual Flow
                        <Badge variant="secondary" className="text-xs">Flexible</Badge>
                      </CardTitle>
                    </div>
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedFlow === 'manual' ? 'border-green-500 bg-green-500' : 'border-gray-300'
                    }`}>
                      {selectedFlow === 'manual' && (
                        <div className="w-full h-full rounded-full bg-green-500 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <CardDescription className={!canUseManualFlow ? "opacity-50" : ""}>
                    Flexible progression where sales team manually manages stage advancement and activities.
                  </CardDescription>
                  
                  {!canUseManualFlow && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-yellow-800">
                          <p className="font-medium mb-1">Configuration Required</p>
                          <p className="text-xs">
                            {!leadStagesValidation?.isValid 
                              ? "Lead stages need to be configured first."
                              : "Manual progression phases not configured."
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {canUseManualFlow && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-green-800">
                          <p className="font-medium mb-1">Ready to Start</p>
                          <p className="text-xs">
                            {manualProgressionStats?.totalPhases || 0} phases with {manualProgressionStats?.totalActivities || 0} activities configured.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleStartProgression}
            disabled={
              isLoading || 
              startProgressionMutation.isPending || 
              (selectedFlow === 'configured' && !canUseConfiguredFlow) ||
              (selectedFlow === 'manual' && !canUseManualFlow)
            }
            className="flex items-center gap-2"
          >
            {startProgressionMutation.isPending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Starting...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Start Progression
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}