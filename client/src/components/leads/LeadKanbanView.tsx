
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lead } from "./LeadCard";
import { LeadActions } from "./LeadActions";
import { Mail, Phone, Building, DollarSign, Play, Target, TrendingUp } from "lucide-react";
import { StartProgressionDialog } from "./StartProgressionDialog";

interface LeadStage {
  id: number;
  name: string;
  color: string;
  code: string;
  isEndStage: boolean;
}

interface LeadKanbanViewProps {
  leads: Lead[];
  stages: LeadStage[];
}

export function LeadKanbanView({ leads, stages }: LeadKanbanViewProps) {
  const [startProgressionLeadId, setStartProgressionLeadId] = useState<string | null>(null);

  // Group leads by stage
  const getLeadsByStage = (stageId: number) => {
    return leads.filter(lead => lead.currentStageId === stageId);
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-fit grid grid-flow-col gap-4 pb-4">
        {stages.map((stage) => (
          <div key={stage.id} className="w-80">
            <div 
              className="rounded-t-md p-2 flex items-center justify-between" 
              style={{ backgroundColor: `${stage.color}30` }}
            >
              <div className="flex items-center">
                <div 
                  className="w-3 h-3 rounded-full mr-2" 
                  style={{ backgroundColor: stage.color }}
                ></div>
                <h3 className="font-semibold text-sm">
                  {stage.name}
                </h3>
              </div>
              <Badge variant="outline" className="text-xs font-normal">
                {getLeadsByStage(stage.id).length}
              </Badge>
            </div>
            <div className="bg-background border border-t-0 rounded-b-md h-[calc(100vh-250px)] overflow-y-auto p-2 space-y-2">
              {getLeadsByStage(stage.id).map((lead) => (
                <Card key={lead.id} className="p-3 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-medium">{lead.name}</div>
                      <div className="text-xs text-muted-foreground flex items-center">
                        <Building className="h-3 w-3 mr-1" /> {lead.company}
                      </div>
                    </div>
                    <LeadActions lead={lead} />
                  </div>
                  
                  {/* Lead Progression Status */}
                  <div className="mb-2">
                    {!lead.progressionStarted ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setStartProgressionLeadId(lead.id)}
                        className="w-full bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800 transition-colors text-xs h-7"
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Start Progression
                      </Button>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {lead.currentPhase && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                            <Target className="h-3 w-3 mr-1" />
                            {lead.currentPhase}
                          </Badge>
                        )}
                        {lead.currentStage && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            {typeof lead.currentStage === 'string' ? lead.currentStage : (lead.currentStage as any)?.name}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground mt-2">
                    <div className="flex items-center">
                      <Mail className="h-3 w-3 mr-1" />
                      <span className="truncate">{lead.email}</span>
                    </div>
                    <div className="flex items-center">
                      <Phone className="h-3 w-3 mr-1" />
                      <span className="truncate">{lead.phone}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t">
                    <div className="text-xs text-muted-foreground">Value</div>
                    <div className="text-sm font-medium flex items-center">
                      <DollarSign className="h-3 w-3 mr-0.5" />
                      {(lead.value || 0).toLocaleString()}
                    </div>
                  </div>
                </Card>
              ))}
              {getLeadsByStage(stage.id).length === 0 && (
                <div className="flex items-center justify-center h-20 border border-dashed rounded-md">
                  <p className="text-sm text-muted-foreground">No leads in this stage</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Start Progression Dialog */}
      {startProgressionLeadId && (
        <StartProgressionDialog
          open={!!startProgressionLeadId}
          onOpenChange={(open) => !open && setStartProgressionLeadId(null)}
          leadId={startProgressionLeadId}
          leadName={leads.find(l => l.id === startProgressionLeadId)?.name || 'Unknown Lead'}
        />
      )}
    </div>
  );
}
