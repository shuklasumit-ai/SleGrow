import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Trash2, AlertCircle } from "lucide-react";

const createRuleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  priority: z.number().min(0, "Priority must be 0 or higher"),
  distributionType: z.enum(["user", "team", "round_robin"]),
  assignToUserId: z.number().optional(),
  assignToTeamId: z.number().optional(),
  businessHoursOnly: z.boolean().default(false),
  timeZone: z.string().default("UTC"),
  isActive: z.boolean().default(true),
});

type CreateRuleForm = z.infer<typeof createRuleSchema>;

interface RuleCondition {
  fieldName: string;
  fieldType: string;
  operator: string;
  value: string;
  values: string[];
  conditionGroup: number;
  logicalOperator: 'AND' | 'OR';
}

interface ConditionGroup {
  id: number;
  conditions: RuleCondition[];
  groupOperator: 'AND' | 'OR';
}

interface CreateAssignmentRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FIELD_OPTIONS = [
  { value: "source", label: "Lead Source", type: "text" },
  { value: "value", label: "Lead Value", type: "number" },
  { value: "company", label: "Company", type: "text" },
  { value: "industry", label: "Industry", type: "select" },
  { value: "status", label: "Status", type: "select" },
  { value: "position", label: "Position", type: "text" },
];

const OPERATORS = {
  text: [
    { value: "equals", label: "Equals" },
    { value: "not_equals", label: "Not Equals" },
    { value: "contains", label: "Contains" },
    { value: "not_contains", label: "Does Not Contain" },
  ],
  number: [
    { value: "equals", label: "Equals" },
    { value: "not_equals", label: "Not Equals" },
    { value: "greater_than", label: "Greater Than" },
    { value: "less_than", label: "Less Than" },
    { value: "greater_than_or_equal", label: "Greater Than or Equal" },
    { value: "less_than_or_equal", label: "Less Than or Equal" },
  ],
  select: [
    { value: "equals", label: "Equals" },
    { value: "not_equals", label: "Not Equals" },
    { value: "in", label: "In" },
    { value: "not_in", label: "Not In" },
  ],
};

export function CreateAssignmentRuleDialog({ open, onOpenChange }: CreateAssignmentRuleDialogProps) {
  const [conditionGroups, setConditionGroups] = useState<ConditionGroup[]>([
    { id: 1, conditions: [], groupOperator: 'AND' }
  ]);
  const [nextGroupId, setNextGroupId] = useState(2);
  const [betweenGroupOperator, setBetweenGroupOperator] = useState<'AND' | 'OR'>('AND');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateRuleForm>({
    resolver: zodResolver(createRuleSchema),
    defaultValues: {
      priority: 1,
      distributionType: "user",
      businessHoursOnly: false,
      timeZone: "UTC",
      isActive: true,
    },
  });

  // Fetch users for assignment
  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
    queryFn: async () => {
      const response = await apiRequest("/api/users");
      return response;
    },
  });

  // Fetch teams for assignment
  const { data: teams = [] } = useQuery({
    queryKey: ["/api/teams"],
    queryFn: async () => {
      const response = await apiRequest("/api/teams");
      return response;
    },
  });

  const createRuleMutation = useMutation({
    mutationFn: async (data: CreateRuleForm & { conditions: RuleCondition[] }) => {
      return await apiRequest("/api/lead-assignment-rules", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-assignment-rules"] });
      toast({
        title: "Assignment rule created",
        description: "The lead assignment rule has been created successfully.",
      });
      onOpenChange(false);
      form.reset();
      setConditionGroups([{ id: 1, conditions: [], groupOperator: 'AND' }]);
      setNextGroupId(2);
      setBetweenGroupOperator('AND');
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create rule",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateRuleForm) => {
    // Validate assignment target
    if (data.distributionType === "user" && !data.assignToUserId) {
      form.setError("assignToUserId", { message: "Please select a user to assign to" });
      return;
    }
    if (data.distributionType === "team" && !data.assignToTeamId) {
      form.setError("assignToTeamId", { message: "Please select a team to assign to" });
      return;
    }

    // Validate conditions
    const allConditions = conditionGroups.flatMap(group => group.conditions);
    if (allConditions.length === 0) {
      toast({
        title: "No conditions defined",
        description: "Please add at least one condition for the assignment rule.",
        variant: "destructive",
      });
      return;
    }

    // Flatten conditions for API submission
    const conditions = conditionGroups.flatMap(group => 
      group.conditions.map(condition => ({
        ...condition,
        conditionGroup: group.id,
        logicalOperator: group.groupOperator,
      }))
    );

    createRuleMutation.mutate({
      ...data,
      conditions,
    });
  };

  // Helper functions for condition group management
  const addConditionGroup = () => {
    setConditionGroups([...conditionGroups, { id: nextGroupId, conditions: [], groupOperator: 'AND' }]);
    setNextGroupId(nextGroupId + 1);
  };

  const removeConditionGroup = (groupId: number) => {
    if (conditionGroups.length > 1) {
      setConditionGroups(conditionGroups.filter(group => group.id !== groupId));
    }
  };

  const updateGroupOperator = (groupId: number, operator: 'AND' | 'OR') => {
    setConditionGroups(conditionGroups.map(group => 
      group.id === groupId ? { ...group, groupOperator: operator } : group
    ));
  };

  const addConditionToGroup = (groupId: number) => {
    const newCondition: RuleCondition = {
      fieldName: "",
      fieldType: "text",
      operator: "equals",
      value: "",
      values: [],
      conditionGroup: groupId,
      logicalOperator: 'AND',
    };
    
    setConditionGroups(conditionGroups.map(group => 
      group.id === groupId 
        ? { ...group, conditions: [...group.conditions, newCondition] }
        : group
    ));
  };

  const updateCondition = (groupId: number, conditionIndex: number, updates: Partial<RuleCondition>) => {
    setConditionGroups(conditionGroups.map(group => {
      if (group.id === groupId) {
        const updatedConditions = [...group.conditions];
        updatedConditions[conditionIndex] = { ...updatedConditions[conditionIndex], ...updates };
        return { ...group, conditions: updatedConditions };
      }
      return group;
    }));
  };

  const removeCondition = (groupId: number, conditionIndex: number) => {
    setConditionGroups(conditionGroups.map(group => {
      if (group.id === groupId) {
        return { ...group, conditions: group.conditions.filter((_, index) => index !== conditionIndex) };
      }
      return group;
    }));
  };

  const distributionType = form.watch("distributionType");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Assignment Rule</DialogTitle>
          <DialogDescription>
            Create a new rule to automatically assign leads based on specific criteria.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rule Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter rule name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        {...field}
                        value={field.value || ""}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Lower numbers have higher priority. Rules are processed in priority order.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what this rule does..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Assignment Target */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Assignment Target</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="distributionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Distribution Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select distribution type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="user">Assign to specific user</SelectItem>
                          <SelectItem value="team">Assign to team</SelectItem>
                          <SelectItem value="round_robin">Round robin distribution</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {distributionType === "user" && (
                  <FormField
                    control={form.control}
                    name="assignToUserId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign to User</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          value={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select user" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {users.map((user: any) => (
                              <SelectItem key={user.id} value={user.id.toString()}>
                                {user.firstName} {user.lastName} ({user.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {distributionType === "team" && (
                  <FormField
                    control={form.control}
                    name="assignToTeamId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign to Team</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          value={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select team" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {teams.map((team: any) => (
                              <SelectItem key={team.id} value={team.id.toString()}>
                                {team.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </CardContent>
            </Card>

            {/* Rule Conditions */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Rule Conditions</CardTitle>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={addConditionGroup}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Group
                    </Button>
                  </div>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Create groups of conditions with AND/OR logic. Groups are connected by {betweenGroupOperator} logic.
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {conditionGroups.length === 0 ? (
                  <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                    <p>No condition groups added yet. Click "Add Group" to get started.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Between Groups Operator */}
                    {conditionGroups.length > 1 && (
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-sm font-medium">Between Groups:</span>
                        <Select
                          value={betweenGroupOperator}
                          onValueChange={(value: 'AND' | 'OR') => setBetweenGroupOperator(value)}
                        >
                          <SelectTrigger className="w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AND">AND</SelectItem>
                            <SelectItem value="OR">OR</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {conditionGroups.map((group, groupIndex) => (
                      <div key={group.id}>
                        {groupIndex > 0 && (
                          <div className="flex justify-center my-2">
                            <Badge variant="secondary" className="px-3 py-1">
                              {betweenGroupOperator}
                            </Badge>
                          </div>
                        )}
                        
                        <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <Badge variant="outline">Group {groupIndex + 1}</Badge>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">Within Group:</span>
                                <Select
                                  value={group.groupOperator}
                                  onValueChange={(value: 'AND' | 'OR') => updateGroupOperator(group.id, value)}
                                >
                                  <SelectTrigger className="w-20">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="AND">AND</SelectItem>
                                    <SelectItem value="OR">OR</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addConditionToGroup(group.id)}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Condition
                              </Button>
                              {conditionGroups.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeConditionGroup(group.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>

                          {group.conditions.length === 0 ? (
                            <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                              <p className="text-sm">No conditions in this group. Click "Add Condition" to add one.</p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {group.conditions.map((condition, conditionIndex) => (
                                <div key={conditionIndex}>
                                  {conditionIndex > 0 && (
                                    <div className="flex justify-center my-2">
                                      <Badge variant="secondary" className="px-2 py-1 text-xs">
                                        {group.groupOperator}
                                      </Badge>
                                    </div>
                                  )}
                                  
                                  <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                                    <div className="flex items-center justify-between mb-3">
                                      <Badge variant="outline" className="text-xs">
                                        Condition {conditionIndex + 1}
                                      </Badge>
                                      <Button
                                        type="button"
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => removeCondition(group.id, conditionIndex)}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      <div>
                                        <label className="text-sm font-medium">Field</label>
                                        <Select
                                          value={condition.fieldName}
                                          onValueChange={(value) => {
                                            const field = FIELD_OPTIONS.find(f => f.value === value);
                                            updateCondition(group.id, conditionIndex, {
                                              fieldName: value,
                                              fieldType: field?.type || "text",
                                              operator: "equals",
                                              value: "",
                                              values: [],
                                            });
                                          }}
                                        >
                                          <SelectTrigger>
                                            <SelectValue placeholder="Select field" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {FIELD_OPTIONS.map((field) => (
                                              <SelectItem key={field.value} value={field.value}>
                                                {field.label}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>

                                      <div>
                                        <label className="text-sm font-medium">Operator</label>
                                        <Select
                                          value={condition.operator}
                                          onValueChange={(value) =>
                                            updateCondition(group.id, conditionIndex, { operator: value })
                                          }
                                        >
                                          <SelectTrigger>
                                            <SelectValue placeholder="Select operator" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {OPERATORS[condition.fieldType as keyof typeof OPERATORS]?.map((op) => (
                                              <SelectItem key={op.value} value={op.value}>
                                                {op.label}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>

                                      <div>
                                        <label className="text-sm font-medium">Value</label>
                                        <Input
                                          placeholder={
                                            condition.operator === 'is_empty' || condition.operator === 'is_not_empty' 
                                              ? 'No value needed' 
                                              : 'Enter value'
                                          }
                                          value={condition.value}
                                          disabled={condition.operator === 'is_empty' || condition.operator === 'is_not_empty'}
                                          onChange={(e) =>
                                            updateCondition(group.id, conditionIndex, { value: e.target.value })
                                          }
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Additional Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Additional Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="businessHoursOnly"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Business Hours Only</FormLabel>
                        <FormDescription>
                          Only assign leads during business hours
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active</FormLabel>
                        <FormDescription>
                          Enable this rule for automatic assignment
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createRuleMutation.isPending}>
                {createRuleMutation.isPending ? "Creating..." : "Create Rule"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}