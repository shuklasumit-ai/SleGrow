import React from "react";
import { format, startOfWeek, addDays, isSameDay, isPast, isToday } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Calendar, 
  Clock,
  User,
  Activity,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle,
  ExternalLink,
  AlertTriangle
} from "lucide-react";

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

interface WeeklyCalendarViewProps {
  tasks: FollowupTask[];
  onViewTask: (taskId: number) => void;
  onCompleteTask: (taskId: number) => void;
  onNavigateToLead: (leadId: number) => void;
  completingTaskId?: number;
}

export function WeeklyCalendarView({ 
  tasks, 
  onViewTask, 
  onCompleteTask, 
  onNavigateToLead,
  completingTaskId 
}: WeeklyCalendarViewProps) {
  const [currentWeek, setCurrentWeek] = React.useState(new Date());

  // Get the start of the current week (Monday)
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  
  // Generate 7 days of the week
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const navigateWeek = (direction: 'prev' | 'next') => {
    const daysToAdd = direction === 'next' ? 7 : -7;
    setCurrentWeek(prev => addDays(prev, daysToAdd));
  };

  const goToToday = () => {
    setCurrentWeek(new Date());
  };

  // Group tasks by day
  const getTasksForDay = (day: Date) => {
    return tasks.filter(task => isSameDay(new Date(task.plannedDate), day));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800 border-red-300";
      case "medium": return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "low": return "bg-green-100 text-green-800 border-green-300";
      default: return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800 border-green-300";
      case "cancelled": return "bg-red-100 text-red-800 border-red-300";
      case "extended": return "bg-blue-100 text-blue-800 border-blue-300";
      case "pending": return "bg-orange-100 text-orange-800 border-orange-300";
      default: return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getDateStatus = (plannedDate: string, status: string) => {
    if (status !== "pending") return null;
    
    const date = new Date(plannedDate);
    if (isPast(date) && !isToday(date)) {
      return { label: "Overdue", color: "text-red-600", icon: AlertTriangle };
    }
    if (isToday(date)) {
      return { label: "Due Today", color: "text-orange-600", icon: Clock };
    }
    return null;
  };

  const getDayClasses = (day: Date) => {
    const baseClasses = "min-h-[200px] border rounded-lg";
    
    if (isToday(day)) {
      return `${baseClasses} border-blue-500 bg-blue-50/50`;
    }
    if (isPast(day)) {
      return `${baseClasses} border-gray-200 bg-gray-50/50`;
    }
    return `${baseClasses} border-gray-200 bg-white`;
  };

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Weekly Calendar
              </CardTitle>
              <div className="text-lg font-medium text-muted-foreground">
                {format(weekStart, "MMM d")} - {format(addDays(weekStart, 6), "MMM d, yyyy")}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="text-sm"
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateWeek('prev')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateWeek('next')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Week Grid */}
          <div className="grid grid-cols-7 gap-4">
            {weekDays.map((day) => {
              const dayTasks = getTasksForDay(day);
              const dayName = format(day, "EEEE");
              const dayDate = format(day, "d");
              const isCurrentDay = isToday(day);
              
              return (
                <div key={day.toISOString()} className={getDayClasses(day)}>
                  {/* Day Header */}
                  <div className={`p-3 border-b ${isCurrentDay ? 'bg-blue-100 border-blue-300' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="text-center">
                      <div className={`text-sm font-medium ${isCurrentDay ? 'text-blue-800' : 'text-gray-900'}`}>
                        {dayName}
                      </div>
                      <div className={`text-lg font-bold ${isCurrentDay ? 'text-blue-900' : 'text-gray-700'}`}>
                        {dayDate}
                      </div>
                    </div>
                  </div>
                  
                  {/* Tasks for the day */}
                  <div className="p-2 space-y-2">
                    {dayTasks.length === 0 ? (
                      <div className="text-center text-xs text-muted-foreground py-4">
                        No tasks
                      </div>
                    ) : (
                      dayTasks.map((task) => {
                        const dateStatus = getDateStatus(task.plannedDate, task.status);
                        
                        return (
                          <div
                            key={task.id}
                            className="bg-white border rounded-md p-2 shadow-sm hover:shadow-md transition-shadow"
                          >
                            <div className="space-y-2">
                              {/* Task Title and Priority */}
                              <div className="space-y-1">
                                <h4 className="text-xs font-medium leading-tight line-clamp-2">
                                  {task.title}
                                </h4>
                                <div className="flex flex-wrap items-center gap-1">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs px-1 py-0 ${getPriorityColor(task.priority)}`}
                                  >
                                    {task.priority}
                                  </Badge>
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs px-1 py-0 ${getStatusColor(task.status)}`}
                                  >
                                    {task.status}
                                  </Badge>
                                  {dateStatus && (
                                    <Badge 
                                      variant="outline" 
                                      className={`text-xs px-1 py-0 ${dateStatus.color} border-current`}
                                    >
                                      <dateStatus.icon className="h-2 w-2 mr-1" />
                                      {dateStatus.label}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              
                              {/* Task Details */}
                              {task.leadName && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <User className="h-3 w-3" />
                                  <span className="truncate">{task.leadName}</span>
                                </div>
                              )}
                              
                              {task.activityTypeName && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <div 
                                    className="w-2 h-2 rounded-full flex-shrink-0" 
                                    style={{ backgroundColor: task.activityTypeColor }}
                                  />
                                  <span className="truncate">{task.activityTypeName}</span>
                                </div>
                              )}
                              
                              {/* Action Buttons */}
                              <div className="flex items-center justify-between gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                  onClick={() => onViewTask(task.id)}
                                  title="View/Edit Task"
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                                
                                {task.status === 'pending' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                    onClick={() => onCompleteTask(task.id)}
                                    disabled={completingTaskId === task.id}
                                    title="Mark as Complete"
                                  >
                                    <CheckCircle className="h-3 w-3" />
                                  </Button>
                                )}
                                
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                  onClick={() => onNavigateToLead(task.leadId)}
                                  title="View Related Lead"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}