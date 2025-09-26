import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, isPast, isToday } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  Clock,
  AlertTriangle,
  MessageSquare,
  MoreHorizontal
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";

interface FollowupTaskListProps {
  leadId: number;
}

interface FollowupTask {
  id: number;
  leadId: number;
  title: string;
  activityTypeId: number;
  plannedDate: string;
  priority: string;
  notes?: string;
  status: string;
  completedAt?: string;
  completionComments?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  originalPlannedDate?: string;
  extensionReason?: string;
  extendedAt?: string;
  createdBy: number;
  createdAt: string;
  activityTypeName?: string;
  activityTypeColor?: string;
  createdByName?: string;
}

export function FollowupTaskList({ leadId }: FollowupTaskListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Dialog states
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<FollowupTask | null>(null);
  
  // Form states
  const [completionComments, setCompletionComments] = useState("");
  const [cancellationReason, setCancellationReason] = useState("");
  const [extensionData, setExtensionData] = useState({
    newPlannedDate: "",
    extensionReason: "",
  });

  // Fetch followup tasks for this lead
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["/api/followup-tasks", { leadId }],
    queryFn: async () => {
      const response = await fetch(`/api/followup-tasks?leadId=${leadId}`);
      if (!response.ok) throw new Error("Failed to fetch followup tasks");
      return response.json();
    },
  });

  // Complete task mutation
  const completeTaskMutation = useMutation({
    mutationFn: async ({ taskId, comments }: { taskId: number; comments?: string }) => {
      return await apiRequest(`/api/followup-tasks/${taskId}/complete`, {
        method: "POST",
        body: JSON.stringify({ completionComments: comments }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/followup-tasks"] });
      toast({
        title: "Task completed",
        description: "Followup task marked as completed successfully.",
      });
      setCompleteDialogOpen(false);
      setCompletionComments("");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to complete task",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Cancel task mutation
  const cancelTaskMutation = useMutation({
    mutationFn: async ({ taskId, reason }: { taskId: number; reason: string }) => {
      return await apiRequest(`/api/followup-tasks/${taskId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ cancellationReason: reason }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/followup-tasks"] });
      toast({
        title: "Task cancelled",
        description: "Followup task cancelled successfully.",
      });
      setCancelDialogOpen(false);
      setCancellationReason("");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to cancel task",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Extend task mutation
  const extendTaskMutation = useMutation({
    mutationFn: async ({ taskId, newDate, reason }: { taskId: number; newDate: string; reason: string }) => {
      return await apiRequest(`/api/followup-tasks/${taskId}/extend`, {
        method: "POST",
        body: JSON.stringify({ 
          newPlannedDate: newDate,
          extensionReason: reason,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/followup-tasks"] });
      toast({
        title: "Task extended",
        description: "Followup task date extended successfully.",
      });
      setExtendDialogOpen(false);
      setExtensionData({ newPlannedDate: "", extensionReason: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to extend task",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCompleteTask = (task: FollowupTask) => {
    setSelectedTask(task);
    setCompleteDialogOpen(true);
  };

  const handleCancelTask = (task: FollowupTask) => {
    setSelectedTask(task);
    setCancelDialogOpen(true);
  };

  const handleExtendTask = (task: FollowupTask) => {
    setSelectedTask(task);
    setExtensionData({
      newPlannedDate: task.plannedDate,
      extensionReason: "",
    });
    setExtendDialogOpen(true);
  };

  const submitComplete = () => {
    if (selectedTask) {
      completeTaskMutation.mutate({
        taskId: selectedTask.id,
        comments: completionComments,
      });
    }
  };

  const submitCancel = () => {
    if (selectedTask && cancellationReason.trim()) {
      cancelTaskMutation.mutate({
        taskId: selectedTask.id,
        reason: cancellationReason,
      });
    } else {
      toast({
        title: "Validation Error",
        description: "Cancellation reason is required.",
        variant: "destructive",
      });
    }
  };

  const submitExtend = () => {
    if (selectedTask && extensionData.newPlannedDate && extensionData.extensionReason.trim()) {
      extendTaskMutation.mutate({
        taskId: selectedTask.id,
        newDate: extensionData.newPlannedDate,
        reason: extensionData.extensionReason,
      });
    } else {
      toast({
        title: "Validation Error",
        description: "New planned date and extension reason are required.",
        variant: "destructive",
      });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "medium": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "low": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "cancelled": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "extended": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "pending": return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getDateStatus = (plannedDate: string, status: string) => {
    if (status !== "pending") return null;
    
    const date = new Date(plannedDate);
    if (isPast(date) && !isToday(date)) {
      return { label: "Overdue", color: "text-red-600 dark:text-red-400" };
    }
    if (isToday(date)) {
      return { label: "Due Today", color: "text-orange-600 dark:text-orange-400" };
    }
    return null;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Followup Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">
            Loading followup tasks...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Followup Tasks</CardTitle>
          <CardDescription>
            No followup tasks created for this lead yet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Use the "Create Followup Task" action to add your first task.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Followup Tasks ({tasks.length})</CardTitle>
          <CardDescription>
            Manage and track followup activities for this lead.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {tasks.map((task: FollowupTask) => {
            const dateStatus = getDateStatus(task.plannedDate, task.status);
            
            return (
              <div
                key={task.id}
                className="border rounded-lg p-4 space-y-3 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{task.title}</h4>
                      <Badge variant="outline" className={getPriorityColor(task.priority)}>
                        {task.priority}
                      </Badge>
                      <Badge variant="outline" className={getStatusColor(task.status)}>
                        {task.status}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        <span>
                          {format(new Date(task.plannedDate), "MMM dd, yyyy")}
                          {dateStatus && (
                            <span className={`ml-2 font-medium ${dateStatus.color}`}>
                              ({dateStatus.label})
                            </span>
                          )}
                        </span>
                      </div>
                      
                      {task.activityTypeName && (
                        <div className="flex items-center gap-1">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: task.activityTypeColor }}
                          />
                          <span>{task.activityTypeName}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span>Created {format(new Date(task.createdAt), "MMM dd")}</span>
                      </div>
                    </div>
                    
                    {task.notes && (
                      <p className="text-sm text-muted-foreground bg-muted p-2 rounded">
                        {task.notes}
                      </p>
                    )}
                    
                    {task.status === "completed" && task.completionComments && (
                      <div className="text-sm text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/20 p-2 rounded">
                        <div className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="h-4 w-4" />
                          Completed on {format(new Date(task.completedAt!), "MMM dd, yyyy")}
                        </div>
                        <p className="mt-1">{task.completionComments}</p>
                      </div>
                    )}
                    
                    {task.status === "cancelled" && task.cancellationReason && (
                      <div className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 p-2 rounded">
                        <div className="flex items-center gap-1 font-medium">
                          <XCircle className="h-4 w-4" />
                          Cancelled on {format(new Date(task.cancelledAt!), "MMM dd, yyyy")}
                        </div>
                        <p className="mt-1">{task.cancellationReason}</p>
                      </div>
                    )}
                    
                    {task.status === "extended" && task.extensionReason && (
                      <div className="text-sm text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                        <div className="flex items-center gap-1 font-medium">
                          <AlertTriangle className="h-4 w-4" />
                          Extended on {format(new Date(task.extendedAt!), "MMM dd, yyyy")}
                        </div>
                        <p className="mt-1">
                          From {format(new Date(task.originalPlannedDate!), "MMM dd, yyyy")} to {format(new Date(task.plannedDate), "MMM dd, yyyy")}
                        </p>
                        <p className="mt-1">{task.extensionReason}</p>
                      </div>
                    )}
                  </div>
                  
                  {task.status === "pending" && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleCompleteTask(task)}>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Mark Completed
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleExtendTask(task)}>
                          <Calendar className="h-4 w-4 mr-2" />
                          Extend Date
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleCancelTask(task)}>
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancel Task
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Complete Task Dialog */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Complete Task</DialogTitle>
            <DialogDescription>
              Mark "{selectedTask?.title}" as completed.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="completionComments" className="text-sm font-medium">
                Completion Comments (Optional)
              </label>
              <Textarea
                id="completionComments"
                placeholder="Add any notes about completing this task..."
                value={completionComments}
                onChange={(e) => setCompletionComments(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={submitComplete}
              disabled={completeTaskMutation.isPending}
            >
              {completeTaskMutation.isPending ? "Completing..." : "Mark Completed"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Task Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cancel Task</DialogTitle>
            <DialogDescription>
              Cancel "{selectedTask?.title}" and provide a reason.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="cancellationReason" className="text-sm font-medium">
                Cancellation Reason *
              </label>
              <Textarea
                id="cancellationReason"
                placeholder="Why is this task being cancelled?"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={submitCancel}
              disabled={cancelTaskMutation.isPending}
            >
              {cancelTaskMutation.isPending ? "Cancelling..." : "Cancel Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Extend Task Dialog */}
      <Dialog open={extendDialogOpen} onOpenChange={setExtendDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Extend Task</DialogTitle>
            <DialogDescription>
              Extend the planned date for "{selectedTask?.title}".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="newPlannedDate" className="text-sm font-medium">
                New Planned Date *
              </label>
              <Input
                id="newPlannedDate"
                type="date"
                value={extensionData.newPlannedDate}
                onChange={(e) => setExtensionData({...extensionData, newPlannedDate: e.target.value})}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="extensionReason" className="text-sm font-medium">
                Extension Reason *
              </label>
              <Textarea
                id="extensionReason"
                placeholder="Why is this task being extended?"
                value={extensionData.extensionReason}
                onChange={(e) => setExtensionData({...extensionData, extensionReason: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExtendDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={submitExtend}
              disabled={extendTaskMutation.isPending}
            >
              {extendTaskMutation.isPending ? "Extending..." : "Extend Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}