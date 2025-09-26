import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, TrendingUp, Target, ArrowRight, Calendar } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

interface LeadProgressionManagerProps {
  leadId: number;
  isOpen: boolean;
  onClose: () => void;
  progressionData: {
    canAdvanceStage: boolean;
    canAdvancePhase: boolean;
    nextStage?: {
      id: number;
      name: string;
      color: string;
      pointsRequired: number;
      currentPoints: number;
    };
    nextPhase?: {
      id: number;
      name: string;
      color: string;
      pointsRequired: number;
      currentPoints: number;
    };
    currentStage?: string;
    currentPhase?: string;
  };
}

export function LeadProgressionManager({
  leadId,
  isOpen,
  onClose,
  progressionData,
}: LeadProgressionManagerProps) {
  const [progressionType, setProgressionType] = useState<"stage" | "phase" | null>(null);
  const queryClient = useQueryClient();

  // Advance stage mutation
  const advanceStage = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/lead-progression/advance-stage/${leadId}`, {
        method: 'POST',
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Stage Advanced Successfully",
        description: `Lead has been advanced to ${progressionData.nextStage?.name}.`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error Advancing Stage",
        description: error.message || "Failed to advance lead stage.",
        variant: "destructive",
      });
    },
  });

  // Advance phase mutation
  const advancePhase = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/lead-progression/advance-phase/${leadId}`, {
        method: 'POST',
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Phase Advanced Successfully",
        description: `Lead has been advanced to ${progressionData.nextPhase?.name}.`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error Advancing Phase",
        description: error.message || "Failed to advance lead phase.",
        variant: "destructive",
      });
    },
  });

  // End stage mutation (for completing current stage without advancing)
  const endStage = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/lead-progression/end-stage/${leadId}`, {
        method: 'POST',
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Stage Completed",
        description: "Current stage has been marked as completed.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error Completing Stage",
        description: error.message || "Failed to complete current stage.",
        variant: "destructive",
      });
    },
  });

  const handleAdvancement = () => {
    if (progressionType === "stage") {
      advanceStage.mutate();
    } else if (progressionType === "phase") {
      advancePhase.mutate();
    }
  };

  const handleStayInStage = () => {
    endStage.mutate();
  };

  if (!progressionData || (!progressionData.canAdvanceStage && !progressionData.canAdvancePhase)) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            Lead Progression Ready
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="font-medium text-green-900">Congratulations!</span>
            </div>
            <p className="text-sm text-green-800">
              You've earned enough points to advance in the sales progression. Choose how to proceed:
            </p>
          </div>

          {/* Stage Advancement Option */}
          {progressionData.canAdvanceStage && progressionData.nextStage && (
            <div 
              className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                progressionType === "stage" 
                  ? "border-blue-300 bg-blue-50" 
                  : "border-gray-200 hover:border-blue-200 hover:bg-blue-50"
              }`}
              onClick={() => setProgressionType("stage")}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">Advance to Next Stage</span>
                </div>
                <ArrowRight className="h-4 w-4 text-blue-600" />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Current: {progressionData.currentStage}</span>
                  <span>Next: {progressionData.nextStage.name}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: progressionData.nextStage.color }}
                  />
                  <Progress 
                    value={100} 
                    className="flex-1 h-2"
                  />
                  <Badge variant="secondary" className="text-xs">
                    {progressionData.nextStage.currentPoints}/{progressionData.nextStage.pointsRequired} pts
                  </Badge>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  Move to the next stage in your current phase. You'll maintain your current phase progress.
                </p>
              </div>
            </div>
          )}

          {/* Phase Advancement Option */}
          {progressionData.canAdvancePhase && progressionData.nextPhase && (
            <div 
              className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                progressionType === "phase" 
                  ? "border-purple-300 bg-purple-50" 
                  : "border-gray-200 hover:border-purple-200 hover:bg-purple-50"
              }`}
              onClick={() => setProgressionType("phase")}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                  <span className="font-medium">Advance to Next Phase</span>
                  <Badge variant="outline" className="text-xs text-purple-700 border-purple-300">
                    Major Milestone
                  </Badge>
                </div>
                <ArrowRight className="h-4 w-4 text-purple-600" />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Current: {progressionData.currentPhase}</span>
                  <span>Next: {progressionData.nextPhase.name}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: progressionData.nextPhase.color }}
                  />
                  <Progress 
                    value={100} 
                    className="flex-1 h-2"
                  />
                  <Badge variant="secondary" className="text-xs">
                    {progressionData.nextPhase.currentPoints}/{progressionData.nextPhase.pointsRequired} pts
                  </Badge>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  Major progression milestone! Move to the next phase of the sales process with new activities and stages.
                </p>
              </div>
            </div>
          )}

          {/* Expected Closure Date Reminder */}
          <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <Calendar className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-amber-800">Expected Closure Date Required</p>
              <p className="text-amber-700 mt-1">
                After advancing, you'll need to set an Expected Closure Date for the new stage unless it's an end stage.
              </p>
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <Button 
              variant="outline" 
              onClick={handleStayInStage}
              disabled={endStage.isPending}
            >
              {endStage.isPending ? "Completing..." : "Stay in Current Stage"}
            </Button>
            
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Decide Later
              </Button>
              <Button 
                onClick={handleAdvancement}
                disabled={!progressionType || advanceStage.isPending || advancePhase.isPending}
                className={progressionType === "phase" ? "bg-purple-600 hover:bg-purple-700" : ""}
              >
                {(advanceStage.isPending || advancePhase.isPending) ? "Advancing..." : 
                 progressionType === "stage" ? "Advance Stage" : 
                 progressionType === "phase" ? "Advance Phase" : "Select Option"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}