import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Target, Calendar, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

interface LeadStageSelectorProps {
  leadId: string;
  currentPhaseId?: number;
  currentStage?: string;
  isOpen: boolean;
  onClose: () => void;
  onStageUpdate: (stage: any) => void;
}

interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  isEndStage: boolean;
  isBeginStage: boolean;
}

export function LeadStageSelector({ 
  leadId, 
  currentPhaseId, 
  currentStage, 
  isOpen, 
  onClose, 
  onStageUpdate 
}: LeadStageSelectorProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [expectedClosureDate, setExpectedClosureDate] = useState<Date | undefined>();
  const queryClient = useQueryClient();

  // Fetch all lead stages (not phase-specific)
  const { data: availableStages = [] } = useQuery<LeadStage[]>({
    queryKey: ['/api/lead-stages'],
    queryFn: async () => {
      const response = await fetch(`/api/lead-stages`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: isOpen,
  });

  // Set default to begin stage if no stage selected and stages are loaded
  React.useEffect(() => {
    if (availableStages.length > 0 && !selectedStageId && !currentStage) {
      const beginStage = availableStages.find(stage => stage.isBeginStage);
      if (beginStage) {
        setSelectedStageId(beginStage.id.toString());
      }
    }
  }, [availableStages, selectedStageId, currentStage]);

  // Get the selected stage details
  const selectedStage = availableStages.find(stage => stage.id.toString() === selectedStageId);

  // Set stage mutation
  const setStage = useMutation({
    mutationFn: async (data: { stageId: number; notes?: string; expectedClosureDate?: string }) => {
      return apiRequest(`/api/lead-progression/set-stage/${leadId}`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Stage Updated Successfully",
        description: `Lead stage has been set to ${selectedStage?.name}.`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      onStageUpdate(data);
      onClose();
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error Setting Stage",
        description: error.message || "Failed to set lead stage.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSelectedStageId("");
    setNotes("");
    setExpectedClosureDate(undefined);
  };

  const handleSetStage = () => {
    if (!selectedStageId) {
      toast({
        title: "Stage Required",
        description: "Please select a stage.",
        variant: "destructive",
      });
      return;
    }

    // Check if Expected Closure Date is required for non-end stages
    if (selectedStage && !selectedStage.isEndStage && !expectedClosureDate) {
      toast({
        title: "Expected Closure Date Required",
        description: "Expected Closure Date is mandatory for non-end stages.",
        variant: "destructive",
      });
      return;
    }

    setStage.mutate({
      stageId: parseInt(selectedStageId),
      notes: notes.trim() || undefined,
      expectedClosureDate: expectedClosureDate ? expectedClosureDate.toISOString() : undefined,
    });
  };

  const handleDialogClose = () => {
    resetForm();
    onClose();
  };

  if (!currentPhaseId) {
    return (
      <Dialog open={isOpen} onOpenChange={handleDialogClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-600" />
              Set Lead Stage
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-6">
            <AlertCircle className="h-8 w-8 text-yellow-600 mx-auto mb-3" />
            <p className="font-medium mb-2">No Active Phase</p>
            <p className="text-sm text-muted-foreground">
              Lead progression must be started before setting stages.
            </p>
            <Button onClick={handleDialogClose} className="mt-4">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const isEndStage = selectedStage?.isEndStage;

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Set Lead Stage
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm font-medium text-blue-900">
              Lead ID: {leadId}
            </p>
            <p className="text-sm text-blue-700 mt-1">
              Current Stage: {currentStage || 'Not Set'}
            </p>
          </div>

          {/* Stage Selection */}
          <div className="space-y-2">
            <Label>Select New Stage *</Label>
            <Select value={selectedStageId} onValueChange={setSelectedStageId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a stage..." />
              </SelectTrigger>
              <SelectContent>
                {availableStages.map((stage) => (
                  <SelectItem key={stage.id} value={stage.id.toString()}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: stage.color }}
                      />
                      <span>{stage.name}</span>
                      {stage.isEndStage && (
                        <Badge variant="destructive" className="ml-2 text-xs">
                          End Stage
                        </Badge>
                      )}
                      {stage.isBeginStage && (
                        <Badge variant="secondary" className="ml-2 text-xs">
                          Start Stage
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedStage?.description && (
              <p className="text-xs text-muted-foreground">
                {selectedStage.description}
              </p>
            )}
          </div>

          {/* Expected Closure Date - Required for non-end stages */}
          {selectedStage && !isEndStage && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label>Expected Closure Date *</Label>
                <Badge variant="outline" className="text-xs">
                  Required for non-end stages
                </Badge>
              </div>
              <Input
                type="date"
                value={expectedClosureDate ? expectedClosureDate.toISOString().split('T')[0] : ''}
                onChange={(e) => setExpectedClosureDate(e.target.value ? new Date(e.target.value) : undefined)}
                min={new Date().toISOString().split('T')[0]}
              />
              <p className="text-xs text-muted-foreground">
                Business rule: Expected Closure Date is mandatory for all non-end stages to track sales pipeline timing.
              </p>
            </div>
          )}

          {/* End Stage Warning */}
          {isEndStage && (
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-amber-800">End Stage Selection</p>
                <p className="text-amber-700 mt-1">
                  End stages are typically used for lead closure. Consider using the "Close Lead" function instead for proper closure tracking.
                </p>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this stage change..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSetStage}
              disabled={setStage.isPending || !selectedStageId || (selectedStage && !selectedStage.isEndStage && !expectedClosureDate)}
            >
              {setStage.isPending ? "Setting..." : "Set Stage"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}