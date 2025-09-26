
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Phone, Mail, Calendar, Target, TrendingUp, Building2, User, Eye, Pencil, MessageCircle, FileText, CheckCircle2, CalendarPlus, Trash2, Play, Loader2, XCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatLeadCurrency } from "@/lib/utils";
import { StartProgressionDialog } from "./StartProgressionDialog";
import { apiRequest } from "@/lib/queryClient";

export interface Lead {
  id: string;
  leadId?: string; // Custom lead ID
  leadName?: string; // Lead name (different from contact name)
  name: string; // Contact name
  company?: string;
  companyId?: number; // Account/Company ID for currency lookup
  position?: string;
  email: string;
  phone?: string;
  currentStageId?: number;
  currentStage?: {
    id: number;
    name: string;
    code: string;
    color: string;
    isEndStage: boolean;
  };
  value?: number;
  lastContact?: string;
  nextFollowUp?: string;
  // Lead progression fields
  currentPhase?: string;
  progressionScore?: number;
  progressionStarted?: boolean; // Independent progression status flag
}

// Helper function to get stage styling based on color
const getStageStyle = (color?: string) => {
  if (!color) return "bg-gray-100 text-gray-800";
  
  // Convert hex color to appropriate background and text classes
  const colorMap: Record<string, string> = {
    '#10b981': 'bg-green-100 text-green-800', // green
    '#3b82f6': 'bg-blue-100 text-blue-800',   // blue  
    '#f59e0b': 'bg-yellow-100 text-yellow-800', // yellow/orange
    '#ef4444': 'bg-red-100 text-red-800',     // red
    '#8b5cf6': 'bg-purple-100 text-purple-800', // purple
    '#6b7280': 'bg-gray-100 text-gray-800',   // gray
  };
  
  return colorMap[color] || 'bg-gray-100 text-gray-800';
};

interface LeadCardProps {
  lead: Lead;
  onStageChange?: (id: string, stageId: number) => void;
}

export function LeadCard({ lead, onStageChange }: LeadCardProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showStartProgressionDialog, setShowStartProgressionDialog] = useState(false);
  
  // Dialog states
  const [logActivityOpen, setLogActivityOpen] = useState(false);
  const [createFollowupTaskOpen, setCreateFollowupTaskOpen] = useState(false);
  const [closeLeadOpen, setCloseLeadOpen] = useState(false);
  const [deleteLeadOpen, setDeleteLeadOpen] = useState(false);
  
  // Form states
  const [activityFormData, setActivityFormData] = useState({
    type: "call",
    notes: "",
    date: new Date().toISOString().split("T")[0],
  });
  
  const [followupTaskFormData, setFollowupTaskFormData] = useState({
    title: "",
    activityTypeId: "",
    plannedDate: "",
    priority: "medium",
    notes: "",
    status: "pending",
  });
  
  const [closeLeadFormData, setCloseLeadFormData] = useState({
    status: "won",
    closureReason: "",
    notes: "",
  });
  

  // Fetch account currency for proper currency display
  const { data: accountData } = useQuery({
    queryKey: ['/api/accounts', lead.companyId],
    queryFn: async () => {
      if (!lead.companyId) return null;
      const response = await fetch(`/api/accounts/${lead.companyId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!lead.companyId,
  });

  // Fetch activity types for dropdown
  const { data: activityTypes = [] } = useQuery({
    queryKey: ["/api/activity-types"],
  });

  // Create followup task mutation
  const createFollowupTaskMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/followup-tasks", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          leadId: parseInt(lead.id),
          createdBy: 1, // TODO: Get from user session
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/followup-tasks"] });
      toast({
        title: "Followup task created",
        description: `Created followup task: "${followupTaskFormData.title}" for ${lead.name}`,
      });
      setCreateFollowupTaskOpen(false);
      // Reset form
      setFollowupTaskFormData({
        title: "",
        activityTypeId: "",
        plannedDate: "",
        priority: "medium",
        notes: "",
        status: "pending",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create followup task",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handler functions
  const handleLogActivity = () => {
    // Simulate logging activity
    toast({
      title: "Activity logged",
      description: `Added ${activityFormData.type} activity for ${lead.name}`,
    });
    setLogActivityOpen(false);
  };

  const handleCreateFollowupTask = () => {
    if (!followupTaskFormData.title || !followupTaskFormData.activityTypeId || !followupTaskFormData.plannedDate) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    
    createFollowupTaskMutation.mutate({
      title: followupTaskFormData.title,
      activityTypeId: parseInt(followupTaskFormData.activityTypeId),
      plannedDate: followupTaskFormData.plannedDate,
      priority: followupTaskFormData.priority,
      notes: followupTaskFormData.notes,
    });
  };

  // Close Lead Mutation
  const closeLeadMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/leads/${lead.id}/close`, {
        method: "POST",
        body: JSON.stringify({
          status: closeLeadFormData.status,
          closureReason: closeLeadFormData.closureReason,
          notes: closeLeadFormData.notes,
        }),
      });
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads/with-progression"] });
      // Invalidate dashboard widgets to refresh stats
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/widget/leads_stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/widget/conversion_stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/activities"] });
      toast({
        title: "Lead closed",
        description: closeLeadFormData.status === 'won' 
          ? `Lead marked as Won. ${result.accountUpdated ? 'Account status updated to Customer.' : ''}`
          : `Lead marked as Lost`,
      });
      setCloseLeadOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to close lead. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCloseLead = () => {
    closeLeadMutation.mutate();
  };

  // Delete Lead Mutation
  const deleteLeadMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/leads/${lead.id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads/with-progression"] });
      // Invalidate dashboard widgets to refresh stats
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/widget/leads_stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/widget/conversion_stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/activities"] });
      toast({
        title: "Lead deleted successfully",
        description: "All related data has been permanently removed.",
      });
      setDeleteLeadOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete lead",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteLead = () => {
    deleteLeadMutation.mutate();
  };

  return (
    <Card className="group hover:shadow-md transition-all duration-200 relative">
      <CardContent className="p-4">
        {/* Hover Toolbar - appears on card hover */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white shadow-lg rounded-md border p-1 flex gap-0.5 z-10">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => navigate(`/leads/${lead.id}`)}
            title="View Details"
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => navigate(`/leads/${lead.id}/edit`)}
            title="Edit Lead"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => setLogActivityOpen(true)}
            title="Log Activity"
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => setCreateFollowupTaskOpen(true)}
            title="Create Followup Task"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => navigate("/quotes/new", { state: { leadId: lead.id, leadName: lead.name } })}
            title="Generate Quote"
          >
            <FileText className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => setCloseLeadOpen(true)}
            title="Close Lead"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
            onClick={() => setDeleteLeadOpen(true)}
            title="Delete Lead"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Row 1: Lead Phase, Stage, Score - Top Priority Info */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            {lead.currentPhase && (
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                <Target className="h-3 w-3 mr-1" />
                {lead.currentPhase}
              </Badge>
            )}
            {lead.currentStage && (
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                <TrendingUp className="h-3 w-3 mr-1" />
                {typeof lead.currentStage === 'string' ? lead.currentStage : (lead.currentStage as any)?.name}
              </Badge>
            )}
            {!lead.progressionStarted && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowStartProgressionDialog(true)}
                className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800 transition-colors"
              >
                <Play className="h-3 w-3 mr-1" />
                Start Progression
              </Button>
            )}
            {lead.progressionScore !== null && (
              <div className="flex items-center text-sm font-medium text-orange-600">
                <span className="mr-1">Score:</span>
                <span>{lead.progressionScore}</span>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Lead Name, Company, Contact Info & Deal Value */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Link to={`/leads/${lead.id}`} className="font-semibold text-sm hover:underline truncate">
                {lead.leadName || `Lead ${lead.leadId}`}
              </Link>
              {lead.currentStage && (
                <Badge variant="outline" className={getStageStyle(lead.currentStage.color)}>
                  {lead.currentStage.name}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center">
                <User className="h-3 w-3 mr-1" />
                <span className="truncate">{lead.name}</span>
              </div>
              <div className="flex items-center">
                <Building2 className="h-3 w-3 mr-1" />
                <span className="truncate">{lead.company || 'No Company'}</span>
              </div>
            </div>
          </div>
          <div className="text-right ml-4">
            <div className="text-xs text-muted-foreground">Deal Value</div>
            <div className="font-semibold text-sm">{formatLeadCurrency(lead.value || 0, accountData?.currency)}</div>
          </div>
        </div>

        {/* Row 3: Quick Actions & Contact Methods */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs">
            <a href={`mailto:${lead.email}`} className="flex items-center text-blue-600 hover:text-blue-700">
              <Mail className="h-3 w-3 mr-1" />
              <span className="truncate max-w-32">{lead.email}</span>
            </a>
            {lead.phone && (
              <a href={`tel:${lead.phone}`} className="flex items-center text-green-600 hover:text-green-700">
                <Phone className="h-3 w-3 mr-1" />
                <span>{lead.phone}</span>
              </a>
            )}
            {lead.nextFollowUp && (
              <div className="flex items-center text-orange-600">
                <Calendar className="h-3 w-3 mr-1" />
                <span>Follow-up Due</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-7 px-2">
              <Phone className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="outline" className="h-7 px-2">
              <Mail className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Log Activity Dialog */}
      <Dialog open={logActivityOpen} onOpenChange={setLogActivityOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
            <DialogDescription>
              Record an activity with {lead.name} from {lead.company}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label htmlFor="type" className="text-sm font-medium">Activity Type</label>
                <select 
                  id="type" 
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={activityFormData.type}
                  onChange={(e) => setActivityFormData({...activityFormData, type: e.target.value})}
                >
                  <option value="call">Call</option>
                  <option value="email">Email</option>
                  <option value="meeting">Meeting</option>
                  <option value="note">Note</option>
                </select>
              </div>
              <div className="grid gap-2">
                <label htmlFor="date" className="text-sm font-medium">Date</label>
                <Input
                  id="date"
                  type="date"
                  value={activityFormData.date}
                  onChange={(e) => setActivityFormData({...activityFormData, date: e.target.value})}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <label htmlFor="notes" className="text-sm font-medium">Notes</label>
              <Textarea
                id="notes"
                placeholder="What happened during this activity?"
                value={activityFormData.notes}
                onChange={(e) => setActivityFormData({...activityFormData, notes: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogActivityOpen(false)}>Cancel</Button>
            <Button onClick={handleLogActivity}>Save Activity</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Followup Task Dialog */}
      <Dialog open={createFollowupTaskOpen} onOpenChange={setCreateFollowupTaskOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          {/* Professional Header with Gradient */}
          <DialogHeader className="pb-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 -m-6 mb-6 p-6 rounded-t-lg">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900">
                <CalendarPlus className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                  Create Follow-up Task
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-600 dark:text-gray-400">
                  Schedule a follow-up activity for <span className="font-medium text-gray-900 dark:text-gray-100">{lead.name}</span>
                  {lead.company && <span> from <span className="font-medium text-gray-900 dark:text-gray-100">{lead.company}</span></span>}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Form Content with Professional Sections */}
          <div className="space-y-6 py-6">
            {/* Task Details Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-5 bg-blue-500 rounded-full"></div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                  Task Details
                </h3>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Task Title <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="title"
                    placeholder="e.g., Follow up on pricing discussion"
                    value={followupTaskFormData.title}
                    onChange={(e) => setFollowupTaskFormData({...followupTaskFormData, title: e.target.value})}
                    className="h-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="activityType" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Activity Type <span className="text-red-500">*</span>
                    </Label>
                    <Select 
                      value={followupTaskFormData.activityTypeId} 
                      onValueChange={(value) => setFollowupTaskFormData({...followupTaskFormData, activityTypeId: value})}
                    >
                      <SelectTrigger className="h-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                        <SelectValue placeholder="Select activity type" />
                      </SelectTrigger>
                      <SelectContent>
                        {activityTypes.map((type: any) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              {type.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plannedDate" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Planned Date <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="plannedDate"
                      type="date"
                      value={followupTaskFormData.plannedDate}
                      onChange={(e) => setFollowupTaskFormData({...followupTaskFormData, plannedDate: e.target.value})}
                      className="h-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Task Configuration Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-5 bg-green-500 rounded-full"></div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                  Configuration
                </h3>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="priority" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Priority Level
                  </Label>
                  <Select 
                    value={followupTaskFormData.priority} 
                    onValueChange={(value) => setFollowupTaskFormData({...followupTaskFormData, priority: value})}
                  >
                    <SelectTrigger className="h-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                      <SelectValue placeholder="Select priority level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span>Low Priority</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="medium">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                          <span>Medium Priority</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="high">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span>High Priority</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="taskNotes" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Additional Notes
                  </Label>
                  <Textarea
                    id="taskNotes"
                    placeholder="Add any additional context, requirements, or instructions for this follow-up task..."
                    value={followupTaskFormData.notes}
                    onChange={(e) => setFollowupTaskFormData({...followupTaskFormData, notes: e.target.value})}
                    className="min-h-20 resize-none border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Task Summary Card */}
            {(followupTaskFormData.title || followupTaskFormData.plannedDate) && (
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">Task Preview</h4>
                </div>
                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  {followupTaskFormData.title && (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Title:</span>
                      <span>{followupTaskFormData.title}</span>
                    </div>
                  )}
                  {followupTaskFormData.plannedDate && (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Due:</span>
                      <span>{new Date(followupTaskFormData.plannedDate).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}</span>
                    </div>
                  )}
                  {followupTaskFormData.priority && (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Priority:</span>
                      <span className="capitalize">{followupTaskFormData.priority}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Professional Footer with Enhanced Actions */}
          <DialogFooter className="pt-6 border-t bg-gray-50 dark:bg-gray-800/50 -m-6 mt-6 p-6 rounded-b-lg">
            <div className="flex items-center justify-between w-full">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Required fields are marked with <span className="text-red-500">*</span>
              </div>
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => setCreateFollowupTaskOpen(false)}
                  className="px-6 h-10 border-gray-300 hover:border-gray-400"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreateFollowupTask}
                  disabled={createFollowupTaskMutation.isPending || !followupTaskFormData.title || !followupTaskFormData.activityTypeId || !followupTaskFormData.plannedDate}
                  className="px-6 h-10 bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
                >
                  {createFollowupTaskMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating Task...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Create Follow-up Task
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close Lead Dialog */}
      <Dialog open={closeLeadOpen} onOpenChange={setCloseLeadOpen}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle>Close Lead</DialogTitle>
            <DialogDescription>
              Mark {lead.name} from {lead.company || 'Unknown Company'} as won or lost.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 text-blue-700 rounded-md">
              <div className="font-medium">Lead Information</div>
              <div className="text-sm mt-1">Name: {lead.name}</div>
              <div className="text-sm">Company: {lead.company || 'Not specified'}</div>
              <div className="text-sm">Email: {lead.email}</div>
            </div>
            
            <div className="grid gap-2">
              <label htmlFor="status" className="text-sm font-medium">Closure Status</label>
              <Select 
                value={closeLeadFormData.status} 
                onValueChange={(value: "won" | "lost") => setCloseLeadFormData({...closeLeadFormData, status: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select closure status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="won">Won/Success</SelectItem>
                  <SelectItem value="lost">Lost/Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <label htmlFor="closureReason" className="text-sm font-medium">Closure Reason</label>
              <Input
                id="closureReason"
                value={closeLeadFormData.closureReason}
                onChange={(e) => setCloseLeadFormData({...closeLeadFormData, closureReason: e.target.value})}
                placeholder="e.g. Signed contract, Budget constraints, Went with competitor"
              />
            </div>
            
            <div className="grid gap-2">
              <label htmlFor="notes" className="text-sm font-medium">Additional Notes</label>
              <Textarea
                id="notes"
                value={closeLeadFormData.notes}
                onChange={(e) => setCloseLeadFormData({...closeLeadFormData, notes: e.target.value})}
                placeholder="Any additional information about this closure"
              />
            </div>
            
            {closeLeadFormData.status === 'won' && lead.company && (
              <div className="flex items-center space-x-2 mt-2 p-3 bg-green-50 text-green-700 rounded-md">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-medium">
                  If this is the first won lead for {lead.company}, the account stage will automatically be updated to "Customer"
                </span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setCloseLeadOpen(false)}
              disabled={closeLeadMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCloseLead}
              disabled={closeLeadMutation.isPending}
            >
              {closeLeadMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Closing...
                </>
              ) : (
                "Close Lead"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Lead Confirmation Dialog */}
      <Dialog open={deleteLeadOpen} onOpenChange={setDeleteLeadOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-red-600 dark:text-red-400">Delete Lead</DialogTitle>
            <DialogDescription>
              This action will permanently delete the lead and all related data. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
              <div className="flex items-start space-x-3">
                <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div>
                  <div className="font-medium text-red-800 dark:text-red-200">Warning: Permanent Deletion</div>
                  <div className="text-sm text-red-700 dark:text-red-300 mt-1">
                    This will delete all associated data including activities, opportunities, and form submissions.
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
              <div className="font-medium text-gray-900 dark:text-gray-100">Lead Information</div>
              <div className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                <div>Name: {lead.name}</div>
                <div>Company: {lead.company || 'Not specified'}</div>
                <div>Email: {lead.email}</div>
                <div>Lead ID: {lead.leadId}</div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setDeleteLeadOpen(false)}
              disabled={deleteLeadMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteLead}
              disabled={deleteLeadMutation.isPending}
            >
              {deleteLeadMutation.isPending ? "Deleting..." : "Delete Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Start Progression Dialog */}
      <StartProgressionDialog
        open={showStartProgressionDialog}
        onOpenChange={setShowStartProgressionDialog}
        leadId={lead.id}
        leadName={lead.leadName || lead.name}
      />
    </Card>
  );
}
