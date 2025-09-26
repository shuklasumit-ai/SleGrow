import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Settings, 
  Users, 
  ArrowRight, 
  Edit, 
  Trash2, 
  Play, 
  Pause, 
  MoreVertical,
  AlertTriangle,
  CheckCircle2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CreateAssignmentRuleDialog } from "@/components/lead-assignment/CreateAssignmentRuleDialog";
import { EditAssignmentRuleDialog } from "@/components/lead-assignment/EditAssignmentRuleDialog";
import { AssignmentRuleConditionsDialog } from "@/components/lead-assignment/AssignmentRuleConditionsDialog";
import { apiRequest } from "@/lib/queryClient";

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
  assignedUser?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  assignedTeam?: {
    id: number;
    name: string;
  };
}

export default function LeadAssignmentRules() {
  const [createRuleOpen, setCreateRuleOpen] = useState(false);
  const [editRuleOpen, setEditRuleOpen] = useState(false);
  const [conditionsDialogOpen, setConditionsDialogOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<AssignmentRule | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch assignment rules
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ["/api/lead-assignment-rules"],
    queryFn: async () => {
      const response = await apiRequest("/api/lead-assignment-rules");
      return response;
    },
  });

  // Toggle rule active status
  const toggleActiveStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return await apiRequest(`/api/lead-assignment-rules/${id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-assignment-rules"] });
      toast({
        title: "Rule updated",
        description: "Assignment rule status has been updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update rule",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete rule mutation
  const deleteRuleMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/lead-assignment-rules/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-assignment-rules"] });
      toast({
        title: "Rule deleted",
        description: "Assignment rule has been deleted successfully.",
      });
      setDeleteDialogOpen(false);
      setSelectedRule(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete rule",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleToggleActive = (rule: AssignmentRule) => {
    toggleActiveStatusMutation.mutate({
      id: rule.id,
      isActive: !rule.isActive,
    });
  };

  const handleEdit = (rule: AssignmentRule) => {
    setSelectedRule(rule);
    setEditRuleOpen(true);
  };

  const handleViewConditions = (rule: AssignmentRule) => {
    setSelectedRule(rule);
    setConditionsDialogOpen(true);
  };

  const handleDelete = (rule: AssignmentRule) => {
    setSelectedRule(rule);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedRule) {
      deleteRuleMutation.mutate(selectedRule.id);
    }
  };

  const getPriorityBadge = (priority: number) => {
    if (priority <= 1) return { variant: "destructive" as const, label: "High" };
    if (priority <= 3) return { variant: "default" as const, label: "Medium" };
    return { variant: "secondary" as const, label: "Low" };
  };

  const getAssignmentTarget = (rule: AssignmentRule) => {
    if (rule.distributionType === "user" && rule.assignedUser) {
      return `${rule.assignedUser.firstName} ${rule.assignedUser.lastName}`;
    }
    if (rule.distributionType === "team" && rule.assignedTeam) {
      return rule.assignedTeam.name;
    }
    if (rule.distributionType === "round_robin") {
      return "Round Robin Distribution";
    }
    return "Not configured";
  };

  if (isLoading) {
    return (
      <AppLayout title="Lead Assignment Rules">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading assignment rules...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Lead Assignment Rules">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Lead Assignment Rules</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Configure automatic lead assignment based on criteria
            </p>
          </div>
          <Button onClick={() => setCreateRuleOpen(true)} className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Create Rule</span>
          </Button>
        </div>

        {/* Rules Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Rules</p>
                  <p className="text-2xl font-bold">{rules.length}</p>
                </div>
                <Settings className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Active Rules</p>
                  <p className="text-2xl font-bold text-green-600">
                    {rules.filter(rule => rule.isActive).length}
                  </p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Assignments</p>
                  <p className="text-2xl font-bold">
                    {rules.reduce((sum, rule) => sum + rule.leadsAssigned, 0)}
                  </p>
                </div>
                <Users className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Inactive Rules</p>
                  <p className="text-2xl font-bold text-red-600">
                    {rules.filter(rule => !rule.isActive).length}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rules List */}
        <Card>
          <CardHeader>
            <CardTitle>Assignment Rules</CardTitle>
            <CardDescription>
              Manage your lead assignment rules. Rules are processed in priority order.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {rules.length === 0 ? (
              <div className="text-center py-12">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No assignment rules configured
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Create your first assignment rule to automatically assign leads to users based on criteria.
                </p>
                <Button onClick={() => setCreateRuleOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Rule
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {rules
                  .sort((a, b) => a.priority - b.priority)
                  .map((rule) => {
                    const priorityBadge = getPriorityBadge(rule.priority);
                    return (
                      <div
                        key={rule.id}
                        className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-medium text-gray-900 dark:text-white">
                                {rule.name}
                              </h3>
                              <Badge
                                variant={rule.isActive ? "default" : "secondary"}
                                className={rule.isActive ? "bg-green-100 text-green-800" : ""}
                              >
                                {rule.isActive ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant={priorityBadge.variant}>
                                {priorityBadge.label} Priority
                              </Badge>
                            </div>
                            
                            {rule.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                {rule.description}
                              </p>
                            )}
                            
                            <div className="flex items-center space-x-6 text-sm text-gray-600 dark:text-gray-400">
                              <div className="flex items-center space-x-2">
                                <Users className="h-4 w-4" />
                                <span>Assigns to: {getAssignmentTarget(rule)}</span>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <ArrowRight className="h-4 w-4" />
                                <span>{rule.leadsAssigned} leads assigned</span>
                              </div>
                              
                              {rule.lastTriggered && (
                                <div className="flex items-center space-x-2">
                                  <span>Last used: {new Date(rule.lastTriggered).toLocaleDateString()}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEdit(rule)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Rule
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleViewConditions(rule)}>
                                <Settings className="h-4 w-4 mr-2" />
                                View Conditions
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleToggleActive(rule)}>
                                {rule.isActive ? (
                                  <>
                                    <Pause className="h-4 w-4 mr-2" />
                                    Deactivate Rule
                                  </>
                                ) : (
                                  <>
                                    <Play className="h-4 w-4 mr-2" />
                                    Activate Rule
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleDelete(rule)}
                                className="text-red-600 dark:text-red-400"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Rule
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Rule Dialog */}
      <CreateAssignmentRuleDialog
        open={createRuleOpen}
        onOpenChange={setCreateRuleOpen}
      />

      {/* Edit Rule Dialog */}
      {selectedRule && (
        <EditAssignmentRuleDialog
          open={editRuleOpen}
          onOpenChange={setEditRuleOpen}
          rule={selectedRule}
        />
      )}

      {/* View Conditions Dialog */}
      {selectedRule && (
        <AssignmentRuleConditionsDialog
          open={conditionsDialogOpen}
          onOpenChange={setConditionsDialogOpen}
          rule={selectedRule}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Assignment Rule</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedRule?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2 mt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteRuleMutation.isPending}
            >
              {deleteRuleMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}