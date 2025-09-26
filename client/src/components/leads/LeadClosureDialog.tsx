import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Target, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

interface LeadClosureDialogProps {
  leadId: string;
  leadName: string;
  company?: string;
  isOpen: boolean;
  onClose: () => void;
  onLeadClosed: (data: any) => void;
}

interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  isEndStage: boolean;
}

export function LeadClosureDialog({ 
  leadId, 
  leadName, 
  company, 
  isOpen, 
  onClose, 
  onLeadClosed 
}: LeadClosureDialogProps) {
  const [closureStatus, setClosureStatus] = useState<"won" | "lost" | "">("");
  const [endStageId, setEndStageId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();

  // Fetch end stages for closure
  const { data: endStages = [] } = useQuery<LeadStage[]>({
    queryKey: ['/api/lead-stages', { isEndStage: true }],
    queryFn: async () => {
      const response = await fetch('/api/lead-stages?endStages=true');
      if (!response.ok) return [];
      return response.json();
    },
    enabled: isOpen,
  });

  // Close lead mutation
  const closeLead = useMutation({
    mutationFn: async (data: { status: string; reason: string; notes: string; endStageId?: number }) => {
      return apiRequest(`/api/lead-progression/close-lead/${leadId}`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Lead Closed Successfully",
        description: `Lead has been marked as ${closureStatus === 'won' ? 'Won' : 'Lost'}.`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      onLeadClosed(data);
      onClose();
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error Closing Lead",
        description: error.message || "Failed to close lead.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setClosureStatus("");
    setEndStageId("");
    setReason("");
    setNotes("");
  };

  const handleClose = () => {
    if (!closureStatus) {
      toast({
        title: "Status Required",
        description: "Please select Won or Lost status.",
        variant: "destructive",
      });
      return;
    }

    if (!reason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a closure reason.",
        variant: "destructive",
      });
      return;
    }

    closeLead.mutate({
      status: closureStatus,
      reason: reason.trim(),
      notes: notes.trim(),
      endStageId: endStageId ? parseInt(endStageId) : undefined,
    });
  };

  const handleDialogClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-red-600" />
            Close Lead
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm font-medium text-blue-900">
              Lead: {leadName}
            </p>
            {company && (
              <p className="text-sm text-blue-700 mt-1">
                Company: {company}
              </p>
            )}
          </div>

          {/* Closure Status */}
          <div className="space-y-2">
            <Label>Closure Status *</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={closureStatus === 'won' ? 'default' : 'outline'}
                className={`justify-start gap-2 ${closureStatus === 'won' ? 'bg-green-600 hover:bg-green-700' : 'hover:bg-green-50 hover:border-green-300'}`}
                onClick={() => setClosureStatus('won')}
              >
                <CheckCircle2 className="h-4 w-4" />
                Won
              </Button>
              <Button
                variant={closureStatus === 'lost' ? 'default' : 'outline'}
                className={`justify-start gap-2 ${closureStatus === 'lost' ? 'bg-red-600 hover:bg-red-700' : 'hover:bg-red-50 hover:border-red-300'}`}
                onClick={() => setClosureStatus('lost')}
              >
                <XCircle className="h-4 w-4" />
                Lost
              </Button>
            </div>
          </div>

          {/* End Stage Selection */}
          {endStages.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="end-stage">Final Stage (Optional)</Label>
              <Select value={endStageId} onValueChange={setEndStageId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select end stage..." />
                </SelectTrigger>
                <SelectContent>
                  {endStages.map((stage) => (
                    <SelectItem key={stage.id} value={stage.id.toString()}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: stage.color }}
                        />
                        <span>{stage.name}</span>
                        <Badge variant="outline" className="ml-2 text-xs">
                          End Stage
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Closure Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Closure Reason *</Label>
            <Input
              id="reason"
              placeholder={closureStatus === 'won' ? "e.g. Signed contract, Met budget requirements" : "e.g. Budget constraints, Went with competitor"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {/* Additional Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any additional information about this closure..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Account Customer Warning */}
          {closureStatus === 'won' && company && (
            <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-green-800">Account Stage Update</p>
                <p className="text-green-700 mt-1">
                  If this is the first won lead for {company}, the account stage will automatically be updated to "Customer".
                </p>
              </div>
            </div>
          )}

          {/* Final Warning */}
          <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-amber-800">Permanent Action</p>
              <p className="text-amber-700 mt-1">
                Closing a lead is a permanent action that cannot be undone. The lead will be marked as closed and removed from active progression tracking.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleClose}
              disabled={closeLead.isPending || !closureStatus || !reason.trim()}
              className={closureStatus === 'won' ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {closeLead.isPending ? "Closing..." : `Close as ${closureStatus === 'won' ? 'Won' : 'Lost'}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}