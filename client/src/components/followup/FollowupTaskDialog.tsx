import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { 
  Calendar,
  Clock,
  User,
  Activity,
  Loader2,
  CheckCircle2,
  XCircle
} from "lucide-react";

// Task update schema
const updateTaskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  plannedDate: z.string().min(1, "Planned date is required"),
  priority: z.enum(["low", "medium", "high"]),
  notes: z.string().optional(),
});

// Complete task schema
const completeTaskSchema = z.object({
  completionComments: z.string().optional(),
});

type UpdateTaskForm = z.infer<typeof updateTaskSchema>;
type CompleteTaskForm = z.infer<typeof completeTaskSchema>;

interface FollowupTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: number | null;
  mode: 'view' | 'edit';
}

export function FollowupTaskDialog({ 
  open, 
  onOpenChange, 
  taskId, 
  mode: initialMode 
}: FollowupTaskDialogProps) {
  const [mode, setMode] = useState<'view' | 'edit' | 'complete'>(initialMode);
  const queryClient = useQueryClient();

  // Fetch task details
  const { data: task, isLoading } = useQuery({
    queryKey: [`/api/followup-tasks/${taskId}`],
    enabled: !!taskId && open,
  });

  // Fetch activity types
  const { data: activityTypes = [] } = useQuery({
    queryKey: ['/api/activity-types'],
    enabled: open,
  });

  // Update task form
  const updateForm = useForm<UpdateTaskForm>({
    resolver: zodResolver(updateTaskSchema),
    defaultValues: {
      title: "",
      plannedDate: "",
      priority: "medium",
      notes: "",
    },
  });

  // Complete task form
  const completeForm = useForm<CompleteTaskForm>({
    resolver: zodResolver(completeTaskSchema),
    defaultValues: {
      completionComments: "",
    },
  });

  // Set form values when task data loads
  React.useEffect(() => {
    if (task) {
      updateForm.reset({
        title: task.title || "",
        plannedDate: task.plannedDate || "",
        priority: task.priority || "medium",
        notes: task.notes || "",
      });
    }
  }, [task, updateForm]);

  // Update task mutation
  const updateMutation = useMutation({
    mutationFn: async (data: UpdateTaskForm) => {
      return await apiRequest(`/api/followup-tasks/${taskId}`, {
        method: 'PUT',
        body: data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Task Updated",
        description: "Follow-up task has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/followup-tasks'] });
      queryClient.invalidateQueries({ queryKey: [`/api/followup-tasks/${taskId}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/followup-tasks/stats'] });
      setMode('view');
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update task.",
        variant: "destructive",
      });
    },
  });

  // Complete task mutation
  const completeMutation = useMutation({
    mutationFn: async (data: CompleteTaskForm) => {
      return await apiRequest(`/api/followup-tasks/${taskId}/complete`, {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Task Completed",
        description: "Follow-up task has been marked as completed.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/followup-tasks'] });
      queryClient.invalidateQueries({ queryKey: [`/api/followup-tasks/${taskId}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/followup-tasks/stats'] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Complete Failed",
        description: error.message || "Failed to complete task.",
        variant: "destructive",
      });
    },
  });

  const handleUpdateSubmit = (data: UpdateTaskForm) => {
    updateMutation.mutate(data);
  };

  const handleCompleteSubmit = (data: CompleteTaskForm) => {
    completeMutation.mutate(data);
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

  if (!taskId) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 -m-6 mb-6 rounded-t-lg">
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <Activity className="h-5 w-5" />
            {mode === 'complete' ? 'Complete Task' : mode === 'edit' ? 'Edit Task' : 'Task Details'}
          </DialogTitle>
          <DialogDescription className="text-blue-100">
            {mode === 'complete' 
              ? 'Mark this follow-up task as completed' 
              : mode === 'edit' 
                ? 'Update task information' 
                : 'View follow-up task details'
            }
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading task details...</span>
          </div>
        ) : task ? (
          <div className="space-y-6">
            {/* Task Overview - Always shown */}
            {mode === 'view' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium">{task.title}</h3>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={getPriorityColor(task.priority)}>
                        {task.priority}
                      </Badge>
                      <Badge variant="outline" className={getStatusColor(task.status)}>
                        {task.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Planned Date</span>
                    </div>
                    <p className="font-medium">{format(new Date(task.plannedDate), "PPP")}</p>
                  </div>
                  
                  {task.leadName && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <span>Lead</span>
                      </div>
                      <p className="font-medium">{task.leadName}</p>
                    </div>
                  )}
                  
                  {task.activityTypeName && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Activity className="h-4 w-4" />
                        <span>Activity Type</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: task.activityTypeColor }}
                        />
                        <span className="font-medium">{task.activityTypeName}</span>
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>Created</span>
                    </div>
                    <p className="font-medium">{format(new Date(task.createdAt), "PPP")}</p>
                  </div>
                </div>

                {task.notes && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <h4 className="font-medium">Notes</h4>
                      <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                        {task.notes}
                      </p>
                    </div>
                  </>
                )}

                {task.status === 'completed' && task.completionComments && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <h4 className="font-medium">Completion Comments</h4>
                      </div>
                      <p className="text-sm text-muted-foreground bg-green-50 p-3 rounded-md border border-green-200">
                        {task.completionComments}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Edit Form */}
            {mode === 'edit' && (
              <Form {...updateForm}>
                <form onSubmit={updateForm.handleSubmit(handleUpdateSubmit)} className="space-y-4">
                  <FormField
                    control={updateForm.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Task Title</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter task title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={updateForm.control}
                    name="plannedDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Planned Date</FormLabel>
                        <FormControl>
                          <Input {...field} type="date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={updateForm.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={updateForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field}
                            placeholder="Additional notes about this task..."
                            rows={3}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </form>
              </Form>
            )}

            {/* Complete Form */}
            {mode === 'complete' && (
              <Form {...completeForm}>
                <form onSubmit={completeForm.handleSubmit(handleCompleteSubmit)} className="space-y-4">
                  <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <h4 className="font-medium text-green-800">Mark Task as Completed</h4>
                    </div>
                    <p className="text-sm text-green-700">
                      Task: <strong>{task.title}</strong>
                    </p>
                  </div>

                  <FormField
                    control={completeForm.control}
                    name="completionComments"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Completion Comments (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            {...field}
                            placeholder="Add any comments about completing this task..."
                            rows={3}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </form>
              </Form>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-muted-foreground">Task not found</p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          
          <div className="flex items-center gap-2">
            {mode === 'view' && task && task.status === 'pending' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setMode('edit')}
                >
                  Edit Task
                </Button>
                <Button
                  onClick={() => setMode('complete')}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Mark Complete
                </Button>
              </>
            )}
            
            {mode === 'edit' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setMode('view')}
                >
                  Cancel
                </Button>
                <Button
                  onClick={updateForm.handleSubmit(handleUpdateSubmit)}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </>
            )}
            
            {mode === 'complete' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setMode('view')}
                >
                  Cancel
                </Button>
                <Button
                  onClick={completeForm.handleSubmit(handleCompleteSubmit)}
                  disabled={completeMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {completeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Complete Task
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}