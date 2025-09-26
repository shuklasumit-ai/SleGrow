
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useToast } from "@/hooks/use-toast";
import { 
  MoreVertical, 
  Eye, 
  Pencil, 
  MessageCircle, 
  CalendarPlus, 
  FileText, 
  Users, 
  CheckCircle2,
  Trash2
} from "lucide-react";
import { Lead } from "./LeadCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";

interface LeadActionsProps {
  lead: Lead;
  triggerVariant?: "icon" | "text";
}

export function LeadActions({ lead, triggerVariant = "icon" }: LeadActionsProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Dialog states
  const [logActivityOpen, setLogActivityOpen] = useState(false);
  const [createFollowupTaskOpen, setCreateFollowupTaskOpen] = useState(false);
  const [generateQuoteOpen, setGenerateQuoteOpen] = useState(false);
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
    status: "won", // won or lost
    closureReason: "",
    notes: "",
  });
  
  // Handler functions
  const viewDetails = () => {
    navigate(`/leads/${lead.id}`);
  };
  
  const editLead = () => {
    navigate(`/leads/${lead.id}/edit`);
  };
  
  const handleLogActivity = () => {
    // Simulate logging activity
    toast({
      title: "Activity logged",
      description: `Added ${activityFormData.type} activity for ${lead.name}`,
    });
    setLogActivityOpen(false);
  };
  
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
          leadId: lead.id,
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
  
  const handleGenerateQuote = () => {
    // Simulate quote generation
    toast({
      title: "Quote generated",
      description: `Generated new quote for ${lead.name} (${lead.company})`,
    });
    navigate("/quotes/new", { state: { leadId: lead.id, leadName: lead.name } });
    setGenerateQuoteOpen(false);
  };
  

  
  const handleCloseLead = async () => {
    try {
      // Close the lead with the specified status
      const response = await fetch(`/api/leads/${lead.id}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: closeLeadFormData.status,
          closureReason: closeLeadFormData.closureReason,
          notes: closeLeadFormData.notes,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to close lead');
      }

      const result = await response.json();

      toast({
        title: "Lead closed",
        description: closeLeadFormData.status === 'won' 
          ? `Lead marked as Won. ${result.accountUpdated ? 'Account status updated to Customer.' : ''}`
          : `Lead marked as Lost`,
      });
      
      setCloseLeadOpen(false);
      
      // Refresh the page or update the lead data
      window.location.reload();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to close lead. Please try again.",
        variant: "destructive",
      });
    }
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
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {triggerVariant === "icon" ? (
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">Open menu</span>
            </Button>
          ) : (
            <Button variant="ghost" size="sm" className="h-8">
              Actions
              <MoreVertical className="h-4 w-4 ml-1" />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={viewDetails}>
            <Eye className="h-4 w-4 mr-2" /> View Details
          </DropdownMenuItem>
          <DropdownMenuItem onClick={editLead}>
            <Pencil className="h-4 w-4 mr-2" /> Edit Lead
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLogActivityOpen(true)}>
            <MessageCircle className="h-4 w-4 mr-2" /> Log Activity
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setCreateFollowupTaskOpen(true)}>
            <CalendarPlus className="h-4 w-4 mr-2" /> Create Followup Task
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setGenerateQuoteOpen(true)}>
            <FileText className="h-4 w-4 mr-2" /> Generate Quote
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setCloseLeadOpen(true)}>
            <CheckCircle2 className="h-4 w-4 mr-2" /> Close Lead
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem 
            onClick={() => setDeleteLeadOpen(true)}
            className="text-delete focus:text-delete"
          >
            <Trash2 className="h-4 w-4 mr-2 delete-icon" /> Delete Lead
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      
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
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create Followup Task</DialogTitle>
            <DialogDescription>
              Create a new followup task for {lead.name} from {lead.company}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="title" className="text-sm font-medium">Task Title *</label>
              <Input
                id="title"
                placeholder="Follow up with lead"
                value={followupTaskFormData.title}
                onChange={(e) => setFollowupTaskFormData({...followupTaskFormData, title: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label htmlFor="activityType" className="text-sm font-medium">Activity Type *</label>
                <Select 
                  value={followupTaskFormData.activityTypeId} 
                  onValueChange={(value) => setFollowupTaskFormData({...followupTaskFormData, activityTypeId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select activity type" />
                  </SelectTrigger>
                  <SelectContent>
                    {activityTypes.map((type: any) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label htmlFor="plannedDate" className="text-sm font-medium">Planned Date *</label>
                <Input
                  id="plannedDate"
                  type="date"
                  value={followupTaskFormData.plannedDate}
                  onChange={(e) => setFollowupTaskFormData({...followupTaskFormData, plannedDate: e.target.value})}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <label htmlFor="priority" className="text-sm font-medium">Priority Level</label>
              <Select 
                value={followupTaskFormData.priority} 
                onValueChange={(value) => setFollowupTaskFormData({...followupTaskFormData, priority: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <label htmlFor="taskNotes" className="text-sm font-medium">Notes</label>
              <Textarea
                id="taskNotes"
                placeholder="Additional details about this followup task"
                value={followupTaskFormData.notes}
                onChange={(e) => setFollowupTaskFormData({...followupTaskFormData, notes: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateFollowupTaskOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleCreateFollowupTask}
              disabled={createFollowupTaskMutation.isPending}
            >
              {createFollowupTaskMutation.isPending ? "Creating..." : "Create Followup Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Generate Quote Dialog */}
      <Dialog open={generateQuoteOpen} onOpenChange={setGenerateQuoteOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Generate Quote</DialogTitle>
            <DialogDescription>
              Create a new quote for {lead.name} from {lead.company}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p>You're about to create a new quote for:</p>
            <div className="mt-2 p-3 bg-muted rounded-md">
              <div className="font-medium">{lead.name}</div>
              <div className="text-sm text-muted-foreground">{lead.company}</div>
              <div className="text-sm text-muted-foreground">{lead.email}</div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              This will take you to the quote creation page with this lead's information pre-filled.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateQuoteOpen(false)}>Cancel</Button>
            <Button onClick={handleGenerateQuote}>Proceed</Button>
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
            <Button variant="outline" onClick={() => setCloseLeadOpen(false)}>Cancel</Button>
            <Button onClick={handleCloseLead}>Close Lead</Button>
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
                <Trash2 className="h-5 w-5 delete-icon mt-0.5" />
                <div>
                  <div className="font-medium text-red-800 dark:text-red-200">Warning: Permanent Deletion</div>
                  <div className="text-sm text-red-700 dark:text-red-300 mt-1">
                    This will delete all associated data including:
                  </div>
                  <ul className="text-sm text-red-700 dark:text-red-300 mt-2 list-disc list-inside space-y-1">
                    <li>Lead progression and stage data</li>
                    <li>Custom field values and form data</li>
                    <li>Related activities and communications</li>
                    <li>Associated opportunities</li>
                    <li>Form submissions and history</li>
                  </ul>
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
    </>
  );
}
