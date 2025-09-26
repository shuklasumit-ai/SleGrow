import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Settings } from "lucide-react";

interface AssignmentRule {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  priority: number;
  assignToUserId?: number;
  assignToTeamId?: number;
  distributionType: string;
  conditions: any;
  businessHoursOnly: boolean;
  timeZone: string;
  rulesMatched: number;
  leadsAssigned: number;
  lastTriggered?: string;
  createdAt: string;
}

interface AssignmentRuleConditionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: AssignmentRule;
}

export function AssignmentRuleConditionsDialog({ 
  open, 
  onOpenChange, 
  rule 
}: AssignmentRuleConditionsDialogProps) {
  const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];

  const getOperatorLabel = (operator: string) => {
    const labels: { [key: string]: string } = {
      equals: "Equals",
      not_equals: "Not Equals",
      contains: "Contains",
      not_contains: "Does Not Contain",
      greater_than: "Greater Than",
      less_than: "Less Than",
      greater_than_or_equal: "Greater Than or Equal",
      less_than_or_equal: "Less Than or Equal",
      in: "In",
      not_in: "Not In",
    };
    return labels[operator] || operator;
  };

  const getFieldLabel = (fieldName: string) => {
    const labels: { [key: string]: string } = {
      source: "Lead Source",
      value: "Lead Value",
      company: "Company",
      industry: "Industry",
      status: "Status",
      position: "Position",
    };
    return labels[fieldName] || fieldName;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Settings className="h-5 w-5" />
            <span>Rule Conditions: {rule.name}</span>
          </DialogTitle>
          <DialogDescription>
            View the conditions that trigger this assignment rule.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Rule Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rule Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                <Badge variant={rule.isActive ? "default" : "secondary"}>
                  {rule.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Priority:</span>
                <span className="text-sm font-medium">{rule.priority}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Leads Assigned:</span>
                <span className="text-sm font-medium">{rule.leadsAssigned}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Distribution Type:</span>
                <span className="text-sm font-medium capitalize">
                  {rule.distributionType.replace("_", " ")}
                </span>
              </div>
              {rule.businessHoursOnly && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Business Hours Only:</span>
                  <Badge variant="outline">Yes</Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Conditions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Conditions</CardTitle>
            </CardHeader>
            <CardContent>
              {conditions.length === 0 ? (
                <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                  <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                  <p>No conditions configured for this rule.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {conditions.map((condition: any, index: number) => (
                    <div
                      key={index}
                      className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800/50"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline">Condition {index + 1}</Badge>
                        {index > 0 && (
                          <Badge variant="secondary">
                            {condition.logicalOperator || "AND"}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Field:</span>
                          <p className="font-medium">
                            {getFieldLabel(condition.fieldName)}
                          </p>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Operator:</span>
                          <p className="font-medium">
                            {getOperatorLabel(condition.operator)}
                          </p>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Value:</span>
                          <p className="font-medium">
                            {condition.values && condition.values.length > 0
                              ? condition.values.join(", ")
                              : condition.value || "Not set"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Rule Logic Explanation */}
          {conditions.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rule Logic</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  This rule will be triggered when{" "}
                  <strong>
                    {conditions.every((c: any) => c.logicalOperator === "AND" || !c.logicalOperator)
                      ? "ALL"
                      : "ANY"}
                  </strong>{" "}
                  of the above conditions are met. The lead will then be assigned according to 
                  the distribution settings.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}