import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, isPast, isToday } from "date-fns";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calendar, 
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  Building,
  Filter,
  RefreshCw,
  Plus,
  Eye,
  Edit,
  ExternalLink,
  CheckCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { FollowupTaskDialog } from "@/components/followup/FollowupTaskDialog";
import { WeeklyCalendarView } from "@/components/followup/WeeklyCalendarView";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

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
  leadName?: string;
  leadEmail?: string;
  createdByName?: string;
}

export function FollowupTasks() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Dialog states
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [dialogMode, setDialogMode] = useState<'view' | 'edit'>('view');
  
  // View state
  const [activeTab, setActiveTab] = useState('list');

  // Fetch all followup tasks
  const { data: allTasks = [], isLoading, refetch } = useQuery({
    queryKey: ["/api/followup-tasks"],
    queryFn: async () => {
      const response = await fetch("/api/followup-tasks");
      if (!response.ok) throw new Error("Failed to fetch followup tasks");
      return response.json();
    },
  });

  // Fetch task statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/followup-tasks/stats"],
    queryFn: async () => {
      const response = await fetch("/api/followup-tasks/stats");
      if (!response.ok) throw new Error("Failed to fetch stats");
      return response.json();
    },
  });

  // Filter tasks
  const filteredTasks = allTasks.filter((task: FollowupTask) => {
    const matchesStatus = !statusFilter || task.status === statusFilter;
    const matchesPriority = !priorityFilter || task.priority === priorityFilter;
    const matchesSearch = !searchTerm || 
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.leadName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.activityTypeName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesStatus && matchesPriority && matchesSearch;
  });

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
      return { label: "Overdue", color: "text-red-600 dark:text-red-400", icon: AlertTriangle };
    }
    if (isToday(date)) {
      return { label: "Due Today", color: "text-orange-600 dark:text-orange-400", icon: Clock };
    }
    return null;
  };

  // Complete task mutation (for quick complete button)
  const completeTaskMutation = useMutation({
    mutationFn: async (taskId: number) => {
      return await apiRequest(`/api/followup-tasks/${taskId}/complete`, {
        method: 'POST',
        body: { completionComments: '' }, // Quick complete with no comments
      });
    },
    onSuccess: () => {
      toast({
        title: "Task Completed",
        description: "Follow-up task has been marked as completed.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/followup-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/followup-tasks/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Complete Failed",
        description: error.message || "Failed to complete task.",
        variant: "destructive",
      });
    },
  });

  const clearFilters = () => {
    setStatusFilter("");
    setPriorityFilter("");
    setSearchTerm("");
  };

  const handleViewTask = (taskId: number) => {
    setSelectedTaskId(taskId);
    setDialogMode('view');
    setShowTaskDialog(true);
  };

  const handleCompleteTask = (taskId: number) => {
    completeTaskMutation.mutate(taskId);
  };

  const handleNavigateToLead = (leadId: number) => {
    navigate(`/leads/${leadId}`);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Followup Tasks</h1>
            <p className="text-muted-foreground">
              Manage and track all followup activities across your leads.
            </p>
          </div>
          <Button onClick={() => navigate("/leads")}>
            <Plus className="h-4 w-4 mr-2" />
            Go to Leads
          </Button>
        </div>

        {/* View Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
            <TabsTrigger value="list">List View</TabsTrigger>
            <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-6">
            {/* Statistics Cards */}
            {stats && (
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold">{stats.total}</p>
                    <p className="text-xs text-muted-foreground">Total Tasks</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-orange-600" />
                  <div>
                    <p className="text-2xl font-bold">{stats.pending}</p>
                    <p className="text-xs text-muted-foreground">Pending</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold">{stats.completed}</p>
                    <p className="text-xs text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold">{stats.extended}</p>
                    <p className="text-xs text-muted-foreground">Extended</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold">{stats.cancelled}</p>
                    <p className="text-xs text-muted-foreground">Cancelled</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Search tasks, leads, or activity types..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="extended">Extended</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              
              <Button variant="outline" onClick={clearFilters}>
                Clear
              </Button>
              
              <Button variant="outline" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tasks List */}
        <Card>
          <CardHeader>
            <CardTitle>Tasks ({filteredTasks.length})</CardTitle>
            <CardDescription>
              {filteredTasks.length === allTasks.length 
                ? "Showing all followup tasks"
                : `Showing ${filteredTasks.length} of ${allTasks.length} tasks`
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
                Loading followup tasks...
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                {allTasks.length === 0 
                  ? "No followup tasks created yet." 
                  : "No tasks match your current filters."
                }
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTasks.map((task: FollowupTask) => {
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
                            {dateStatus && (
                              <Badge variant="outline" className={dateStatus.color}>
                                <dateStatus.icon className="h-3 w-3 mr-1" />
                                {dateStatus.label}
                              </Badge>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{format(new Date(task.plannedDate), "MMM dd, yyyy")}</span>
                            </div>
                            
                            {task.leadName && (
                              <div className="flex items-center gap-1">
                                <User className="h-4 w-4" />
                                <span>{task.leadName}</span>
                              </div>
                            )}
                            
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
                        </div>
                        
                        {/* Action buttons */}
                        <div className="flex items-center gap-2 ml-4">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={() => handleViewTask(task.id)}
                            title="View/Edit Task"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          
                          {task.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                              onClick={() => handleCompleteTask(task.id)}
                              disabled={completeTaskMutation.isPending}
                              title="Mark as Complete"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          )}
                          
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                            onClick={() => navigate(`/leads/${task.leadId}`)}
                            title="View Related Lead"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar" className="space-y-6">
            {/* Statistics Cards for Calendar View */}
            {stats && (
              <div className="grid gap-4 md:grid-cols-5">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.total}</p>
                        <p className="text-xs text-muted-foreground">Total Tasks</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-orange-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.pending}</p>
                        <p className="text-xs text-muted-foreground">Pending</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.completed}</p>
                        <p className="text-xs text-muted-foreground">Completed</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="h-4 w-4 text-blue-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.extended}</p>
                        <p className="text-xs text-muted-foreground">Extended</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-2">
                      <XCircle className="h-4 w-4 text-red-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.cancelled}</p>
                        <p className="text-xs text-muted-foreground">Cancelled</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Calendar View */}
            <WeeklyCalendarView 
              tasks={filteredTasks}
              onViewTask={handleViewTask}
              onCompleteTask={handleCompleteTask}
              onNavigateToLead={handleNavigateToLead}
              completingTaskId={completeTaskMutation.isPending ? selectedTaskId : undefined}
            />
          </TabsContent>
        </Tabs>

        {/* Task Dialog */}
        <FollowupTaskDialog
          open={showTaskDialog}
          onOpenChange={setShowTaskDialog}
          taskId={selectedTaskId}
          mode={dialogMode}
        />
      </div>
    </AppLayout>
  );
}