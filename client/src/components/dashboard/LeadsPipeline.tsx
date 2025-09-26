
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface PipelineStage {
  stage: string;
  count: number;
  value: number;
  color: string;
}

interface LeadsPipelineProps {
  data: PipelineStage[];
  total: number;
  className?: string;
}

export function LeadsPipeline({ data, total, className }: LeadsPipelineProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle>Sales Pipeline</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.map((stage) => (
            <div key={stage.stage} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="font-medium">{stage.stage}</div>
                <div className="text-muted-foreground">
                  {stage.count} leads (${stage.value.toLocaleString()})
                </div>
              </div>
              <Progress
                value={(stage.count / total) * 100}
                className="h-2"
                style={{ backgroundColor: `${stage.color}20`, '--tw-progress-bar': stage.color } as React.CSSProperties}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
