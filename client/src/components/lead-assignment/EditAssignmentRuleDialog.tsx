import { useState, useEffect } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const editRuleSchema = z.object({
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

type EditRuleForm = z.infer<typeof editRuleSchema>;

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

interface EditAssignmentRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: AssignmentRule;
}

export function EditAssignmentRuleDialog({ open, onOpenChange, rule }: EditAssignmentRuleDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EditRuleForm>({
    resolver: zodResolver(editRuleSchema),
    defaultValues: {
      name: rule.name,
      description: rule.description || "",
      priority: rule.priority,
      distributionType: rule.distributionType as any,
      assignToUserId: rule.assignToUserId,
      assignToTeamId: rule.assignToTeamId,
      businessHoursOnly: rule.businessHoursOnly,
      timeZone: rule.timeZone,
      isActive: rule.isActive,
    },
  });

  // Reset form when rule changes
  useEffect(() => {
    if (rule) {
      form.reset({
        name: rule.name,
        description: rule.description || "",
        priority: rule.priority,
        distributionType: rule.distributionType as any,
        assignToUserId: rule.assignToUserId,
        assignToTeamId: rule.assignToTeamId,
        businessHoursOnly: rule.businessHoursOnly,
        timeZone: rule.timeZone,
        isActive: rule.isActive,
      });
    }
  }, [rule, form]);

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

  const updateRuleMutation = useMutation({
    mutationFn: async (data: EditRuleForm) => {
      return await apiRequest(`/api/lead-assignment-rules/${rule.id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-assignment-rules"] });
      toast({
        title: "Assignment rule updated",
        description: "The lead assignment rule has been updated successfully.",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update rule",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditRuleForm) => {
    // Validate assignment target
    if (data.distributionType === "user" && !data.assignToUserId) {
      form.setError("assignToUserId", { message: "Please select a user to assign to" });
      return;
    }
    if (data.distributionType === "team" && !data.assignToTeamId) {
      form.setError("assignToTeamId", { message: "Please select a team to assign to" });
      return;
    }

    updateRuleMutation.mutate(data);
  };

  const distributionType = form.watch("distributionType");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Assignment Rule</DialogTitle>
          <DialogDescription>
            Update the assignment rule settings.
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
                      Lower numbers have higher priority.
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
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Assignment Target</h3>
              
              <FormField
                control={form.control}
                name="distributionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Distribution Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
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
            </div>

            {/* Additional Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Settings</h3>
              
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
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateRuleMutation.isPending}>
                {updateRuleMutation.isPending ? "Updating..." : "Update Rule"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}