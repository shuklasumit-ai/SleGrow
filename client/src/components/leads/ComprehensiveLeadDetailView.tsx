import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Mail,
  Phone,
  Building,
  Calendar,
  DollarSign,
  User,
  Tag,
  RefreshCw,
  Loader2,
  Package,
  FileText,
  MessageSquare,
  Clock,
  Globe,
  MapPin,
  TrendingUp,
  Target,
  Settings,
  Activity,
  PlusCircle,
  Users,
  Pencil,
  XCircle,
  Brain
} from "lucide-react";
import { Lead } from "@/pages/Leads";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { EditCustomFieldsDialog } from "@/components/leads/EditCustomFieldsDialog";
import { AddProductsModal } from "@/components/leads/AddProductsModal";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { ActivityCharter } from "./ActivityCharter";
import { LeadProgressionManager } from "./LeadProgressionManager";
import { EnhancedActivitiesTab } from "./EnhancedActivitiesTab";
import { FollowupTaskList } from "./FollowupTaskList";
import { LeadClosureDialog } from "./LeadClosureDialog";
import { UnifiedActivityDialog } from "../activities/UnifiedActivityDialog";
import { LeadDocuments } from "./LeadDocuments";
import { LeadInsight } from "./LeadInsight";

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

export function ComprehensiveLeadDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditCustomFieldsDialog, setShowEditCustomFieldsDialog] = useState(false);
  const [showAddProductsModal, setShowAddProductsModal] = useState(false);
  const [showEditClosureDate, setShowEditClosureDate] = useState(false);
  const [newClosureDate, setNewClosureDate] = useState<string>('');
  
  // Quick Actions states
  const [showEmailActivityModal, setShowEmailActivityModal] = useState(false);
  const [showPhoneCallModal, setShowPhoneCallModal] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [selectedEmailActivity, setSelectedEmailActivity] = useState<any>(null);
  const [selectedPhoneCallActivity, setSelectedPhoneCallActivity] = useState<any>(null);
  const [selectedMeetingActivity, setSelectedMeetingActivity] = useState<any>(null);
  const [showLeadClosureDialog, setShowLeadClosureDialog] = useState(false);
  const [showLeadInsight, setShowLeadInsight] = useState(false);

  // Fetch lead details
  const { data: lead, isLoading, error } = useQuery<Lead>({
    queryKey: ["/api/leads", id],
    queryFn: async () => {
      if (!id) throw new Error("Lead ID is required");
      const response = await fetch(`/api/leads/${id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch lead details");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch related company/account details
  const { data: companyDetails } = useQuery({
    queryKey: ["/api/accounts", lead?.companyId],
    queryFn: async () => {
      if (!lead?.companyId) return null;
      const response = await fetch(`/api/accounts/${lead.companyId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!lead?.companyId,
  });

  // Fetch form template for this lead's industry to show all available custom fields
  const { data: leadFormTemplate, isLoading: templateLoading } = useQuery({
    queryKey: ["/api/lead-forms/industry", companyDetails?.industry],
    queryFn: async () => {
      // Use industry from company details, not directly from lead
      const industry = companyDetails?.industry;
      if (!industry) {
        console.log('No industry found on company details:', companyDetails);
        return null;
      }
      
      console.log(`Fetching form template for industry: ${industry}`);
      try {
        const response = await fetch(`/api/lead-forms/by-industry/${encodeURIComponent(industry)}`);
        if (!response.ok) {
          if (response.status === 404) {
            console.log(`No form template found for industry: ${industry}`);
            return null;
          }
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        console.log('Form template found:', data);
        return data.length > 0 ? data[0] : null; // Get first template for industry
      } catch (error) {
        console.error(`Error fetching form template for industry ${industry}:`, error);
        return null;
      }
    },
    enabled: !!companyDetails?.industry,
  });

  // Fetch form structure if template exists
  const { data: formStructure, isLoading: structureLoading } = useQuery({
    queryKey: ["/api/lead-forms", leadFormTemplate?.id, "structure"],
    queryFn: async () => {
      if (!leadFormTemplate?.id) return null;
      
      console.log(`Fetching form structure for template ID: ${leadFormTemplate.id}`);
      try {
        const response = await fetch(`/api/lead-forms/${leadFormTemplate.id}/structure`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        console.log('Form structure found:', data);
        return data;
      } catch (error) {
        console.error(`Error fetching form structure for template ${leadFormTemplate.id}:`, error);
        return null;
      }
    },
    enabled: !!leadFormTemplate?.id,
  });

  // Fetch AI configurations to determine if Brain icon should be shown
  const { data: aiConfigurations = [] } = useQuery({
    queryKey: ["/api/growai/configurations"],
  });

  // Check if there's an active AI configuration
  const hasActiveAIConfig = aiConfigurations.some((config: any) => config.isActive);

  // Fetch associated products from lead data
  const associatedProducts = lead?.associatedProducts || [];

  // Fetch related communications/activities
  const { data: activities } = useQuery({
    queryKey: ["/api/leads", id, "activities"],
    queryFn: async () => {
      if (!id) return [];
      const response = await fetch(`/api/leads/${id}/activities`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!id && !!lead,
  });

  // Fetch lead owner and assigned user information
  const { data: leadOwnerInfo } = useQuery({
    queryKey: ["/api/users", (lead as any)?.leadOwner],
    queryFn: async () => {
      if (!(lead as any)?.leadOwner) return null;
      const response = await fetch(`/api/users/${(lead as any).leadOwner}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!(lead as any)?.leadOwner,
    staleTime: 0, // Force fresh data on assignment changes
    gcTime: 0, // Don't cache assignment data
  });

  const { data: assignedToInfo } = useQuery({
    queryKey: ["/api/users", (lead as any)?.assignedTo],
    queryFn: async () => {
      if (!(lead as any)?.assignedTo) return null;
      const response = await fetch(`/api/users/${(lead as any).assignedTo}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!(lead as any)?.assignedTo,
    staleTime: 0, // Force fresh data on assignment changes
    gcTime: 0, // Don't cache assignment data
  });

  // Fetch assignment history
  const { data: assignmentHistory } = useQuery({
    queryKey: ["/api/leads", id, "assignment-history"],
    queryFn: async () => {
      if (!id) return [];
      const response = await fetch(`/api/leads/${id}/assignment-history`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!id && !!lead,
  });

  // Fetch lead progression tracking data for Quick Actions
  const { data: leadProgressionData = [] } = useQuery({
    queryKey: [`/api/lead-progression/tracking/${id}`],
    queryFn: async () => {
      if (!id) return [];
      const response = await fetch(`/api/lead-progression/tracking/${id}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch manual progression tracking data for Quick Actions
  const { data: manualProgressionData = [] } = useQuery({
    queryKey: [`/api/manual-progression/lead-tracking`],
    queryFn: async () => {
      const response = await fetch(`/api/manual-progression/lead-tracking?leadId=${id}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch related quotes/proposals
  const { data: quotes } = useQuery({
    queryKey: ["/api/leads", id, "quotes"],
    queryFn: async () => {
      if (!id) return [];
      // TODO: Implement quotes API endpoint for lead
      return [];
    },
    enabled: !!id && !!lead,
  });

  // Fetch follow-up tasks for this lead
  const { data: followupTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ["/api/followup-tasks", { leadId: id }],
    queryFn: async () => {
      if (!id) return [];
      const response = await fetch(`/api/followup-tasks?leadId=${id}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!id,
  });

  // Delete lead mutation
  const deleteLeadMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Lead ID is required");
      return await apiRequest(`/api/leads/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({
        title: "Lead deleted successfully",
        description: "The lead has been permanently removed.",
      });
      navigate("/leads");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete lead",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDelete = () => {
    deleteLeadMutation.mutate();
    setShowDeleteDialog(false);
  };

  // Check if lead has active progression
  const hasActiveProgression = () => {
    // Check for configured progression
    const hasConfiguredProgression = leadProgressionData && leadProgressionData.length > 0;
    // Check for manual progression  
    const hasManualProgression = manualProgressionData && manualProgressionData.length > 0;
    return hasConfiguredProgression || hasManualProgression;
  };

  // Get progression phase and scoring data
  const getProgressionData = () => {
    // Check for configured progression first
    if (leadProgressionData && leadProgressionData.length > 0) {
      const progression = leadProgressionData[0];
      return {
        hasProgression: true,
        currentPhase: progression.phaseName || 'Unknown Phase',
        totalLeadScore: progression.totalLeadScore || 0,
        totalPhaseScore: progression.totalPhaseScore || 0,
        currentPoints: progression.currentPoints || 0
      };
    }
    
    // Check for manual progression
    if (manualProgressionData && manualProgressionData.length > 0) {
      const progression = manualProgressionData[0];
      return {
        hasProgression: true,
        currentPhase: progression.currentPhase?.name || 'Unknown Phase',
        totalLeadScore: progression.totalPoints || 0,
        totalPhaseScore: progression.currentPhasePoints || 0,
        currentPoints: progression.totalPoints || 0
      };
    }
    
    // No progression started
    return {
      hasProgression: false,
      currentPhase: 'Not Started',
      totalLeadScore: 0,
      totalPhaseScore: 0,
      currentPoints: 0
    };
  };

  // Quick Actions handlers
  const handleSendEmail = () => {
    if (!hasActiveProgression()) {
      toast({
        title: "Lead Progression Required",
        description: "These actions will be available when Lead Progression has started. Please start progression first.",
        variant: "default"
      });
      return;
    }

    // Create email activity for execution
    const emailActivity = {
      id: -1, // Temporary ID for quick action
      name: "Send Email",
      description: "Quick email activity",
      isMandatory: false,
      phaseId: 1,
      activityType: {
        name: "Email",
        code: "EMAIL"
      }
    };

    setSelectedEmailActivity(emailActivity);
    setShowEmailActivityModal(true);
  };

  const handleRegisterCall = () => {
    if (!hasActiveProgression()) {
      toast({
        title: "Lead Progression Required", 
        description: "These actions will be available when Lead Progression has started. Please start progression first.",
        variant: "default"
      });
      return;
    }

    // Create phone call activity for execution
    const phoneCallActivity = {
      id: -2, // Temporary ID for quick action
      name: "Register a Call",
      description: "Quick phone call activity",
      isMandatory: false,
      phaseId: 1,
      activityType: {
        name: "Phone Call",
        code: "PHONE_CALL"
      }
    };

    setSelectedPhoneCallActivity(phoneCallActivity);
    setShowPhoneCallModal(true);
  };

  const handleMeetingUpdate = () => {
    if (!hasActiveProgression()) {
      toast({
        title: "Lead Progression Required",
        description: "These actions will be available when Lead Progression has started. Please start progression first.",
        variant: "default"
      });
      return;
    }

    // Create meeting activity for execution
    const meetingActivity = {
      id: -3, // Temporary ID for quick action
      name: "Meeting Update", 
      description: "Quick meeting activity",
      isMandatory: false,
      phaseId: 1,
      activityType: {
        name: "Meeting",
        code: "MEETING"
      }
    };

    setSelectedMeetingActivity(meetingActivity);
    setShowMeetingModal(true);
  };

  const handleUpdateStage = () => {
    toast({
      title: "Update Stage",
      description: "Use the Activity Charter tab to progress through stages via the progression system.",
    });
  };

  const handleCloseLead = () => {
    setShowLeadClosureDialog(true);
  };

  const handleLeadClosed = (data: any) => {
    // Handle lead closure success
    toast({
      title: "Lead Closed Successfully",
      description: `Lead has been marked as ${data.status === 'won' ? 'Won' : 'Lost'}.`,
    });
  };

  // Format currency with proper handling
  const renderCustomFieldsLayout = (fields: any[]) => {
    const rows: any[][] = [];
    let currentRow: any[] = [];
    
    // Sort fields by sortOrder first
    const sortedFields = [...fields].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    
    // Group fields into rows based on their width
    sortedFields.forEach((field) => {
      if (field.width === 'full') {
        // If we have items in current row, close it first
        if (currentRow.length > 0) {
          rows.push([...currentRow]);
          currentRow = [];
        }
        // Add full-width field as its own row
        rows.push([field]);
      } else if (field.width === 'half') {
        // Half-width field - add to current row
        currentRow.push(field);
        // If we have 2 half-width fields, close the row
        if (currentRow.length === 2) {
          rows.push([...currentRow]);
          currentRow = [];
        }
      }
    });
    
    // Add any remaining fields in the last row
    if (currentRow.length > 0) {
      rows.push(currentRow);
    }
    
    return (
      <div className="space-y-4">
        {rows.map((row, rowIndex) => (
          <div 
            key={rowIndex} 
            className={`grid gap-4 ${
              row.length === 1 && row[0].width === 'full' 
                ? 'grid-cols-1' 
                : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {row.map((field, fieldIndex) => {
              // Get the lead's custom field value from form_data JSONB column only
              // Use formData as single source of truth for consistency
              const fieldValue = lead?.formData?.[`custom_${field.fieldName}`] ||
                                lead?.formData?.[field.fieldName] ||
                                null;
              

              
              return (
                <div 
                  key={`${rowIndex}-${fieldIndex}-${field.id}`} 
                  className={field.width === 'full' ? 'md:col-span-2' : 'col-span-1'}
                >
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">{field.label}</p>
                          <div className="mt-1">
                            {fieldValue ? (
                              Array.isArray(fieldValue) ? (
                                // Multiselect field - render as badges
                                <div className="flex flex-wrap gap-1">
                                  {fieldValue.map((value, index) => (
                                    <Badge key={index} variant="secondary" className="text-xs">
                                      {value}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                // Regular field - render as text
                                <p className="text-xs">{fieldValue}</p>
                              )
                            ) : (
                              <p className="text-xs text-muted-foreground italic">Not filled</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
            {/* If only one half-width field in the row, add empty div to maintain grid */}
            {row.length === 1 && row[0].width === 'half' && (
              <div className="hidden md:block" />
            )}
          </div>
        ))}
      </div>
    );
  };

  const formatCurrency = (amount: number, currencyCode?: string) => {
    if (!amount) return "0";
    const currency = currencyCode || companyDetails?.currency || 'USD';
    const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'INR' ? '₹' : '';
    return symbol ? `${symbol}${amount.toLocaleString()}` : `${amount.toLocaleString()} ${currency}`;
  };

  // Get stage info
  const getStageInfo = (stage?: { name: string; color: string }) => {
    return stage ? {
      label: stage.name,
      className: getStageStyle(stage.color)
    } : {
      label: 'Unknown Stage',
      className: 'bg-gray-100 text-gray-800'
    };
  };

  // Get Expected Closure Date color coding
  const getClosureDateColor = (expectedDate?: string | null) => {
    if (!expectedDate) return 'text-gray-500';
    
    const today = new Date();
    const closureDate = new Date(expectedDate);
    const diffDays = Math.ceil((closureDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'text-red-600'; // Past due - Red
    if (diffDays <= 7) return 'text-orange-600'; // Within one week - Orange  
    return 'text-green-600'; // More than one week - Green
  };

  // Update Expected Closure Date mutation
  const updateClosureDateMutation = useMutation({
    mutationFn: async (newDate: string) => {
      const response = await apiRequest(`/api/leads/${id}`, {
        method: 'PATCH',
        body: { expectedClosureDate: newDate }
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Expected closure date updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
      setShowEditClosureDate(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update date",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEditClosureDate = () => {
    const currentDate = lead?.expectedClosureDate 
      ? new Date(lead.expectedClosureDate).toISOString().split('T')[0]
      : '';
    setNewClosureDate(currentDate);
    setShowEditClosureDate(true);
  };

  const handleUpdateClosureDate = () => {
    if (newClosureDate) {
      updateClosureDateMutation.mutate(newClosureDate);
    }
  };

  if (isLoading) {
    return (
      <AppLayout title="Lead Details">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2 text-muted-foreground">Loading lead details...</span>
        </div>
      </AppLayout>
    );
  }

  if (error || !lead) {
    return (
      <AppLayout title="Lead Details">
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <p className="text-xl font-semibold text-destructive mb-2">Lead not found</p>
          <p className="text-muted-foreground mb-4">
            The lead you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => navigate("/leads")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Leads
          </Button>
        </div>
      </AppLayout>
    );
  }

  const statusInfo = getStageInfo(lead.currentStage);

  return (
    <AppLayout title={`Lead Details - ${lead.leadName || lead.name}`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/leads")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Leads
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold">{lead.leadName || lead.name}</h1>
                {hasActiveAIConfig && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowLeadInsight(true)}
                    className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    title="Generate AI Insights"
                  >
                    <Brain className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>
                  {lead.company && `${lead.company} • `}
                  {lead.position || 'Lead Details'}
                </span>
                {lead.expectedClosureDate && (
                  <div className={`flex items-center gap-1 font-medium ${getClosureDateColor(lead.expectedClosureDate)}`}>
                    <Calendar className="h-3 w-3" />
                    <span>Expected Closure: {new Date(lead.expectedClosureDate).toLocaleDateString()}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1 hover:bg-gray-200"
                      onClick={handleEditClosureDate}
                      title="Edit expected closure date"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => navigate(`/leads/${id}/edit`)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button variant="outline" onClick={() => setShowDeleteDialog(true)}>
              <Trash2 className="h-4 w-4 mr-2 delete-icon" />
              Delete
            </Button>
          </div>
        </div>

        {/* Activity Charter - Above Tabs */}
        <ActivityCharter 
          leadId={id || ''}
          currentPhase={(lead as any)?.currentPhase}
          currentStage={typeof (lead as any)?.currentStage === 'string' ? (lead as any)?.currentStage : (lead as any)?.currentStage?.name}
          progressionScore={(lead as any)?.progressionScore}
        />

        {/* Lead Progression Manager - Commented out temporarily to fix interface mismatch */}
        {/* TODO: Fix LeadProgressionManager props interface
        {(lead as any)?.currentPhase && (lead as any)?.currentStage && (
          <LeadProgressionManager
            leadId={parseInt(id || '0')}
            currentPoints={(lead as any)?.totalPhaseScore || 0}
            currentPhase={(lead as any)?.currentPhase}
            currentStage={typeof (lead as any)?.currentStage === 'string' ? (lead as any)?.currentStage : (lead as any)?.currentStage?.name}
            onProgressionUpdate={() => {
              queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${id}`] });
            }}
          />
        )}
        */}

        {/* Comprehensive Lead Information Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="overview" className="flex items-center text-xs">
              <User className="h-3 w-3 mr-1" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="custom-fields" className="flex items-center text-xs">
              <Settings className="h-3 w-3 mr-1" />
              Custom Fields
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center text-xs">
              <Package className="h-3 w-3 mr-1" />
              Products
            </TabsTrigger>
            <TabsTrigger value="proposals" className="flex items-center text-xs">
              <FileText className="h-3 w-3 mr-1" />
              Proposals
            </TabsTrigger>
            <TabsTrigger value="followup-tasks" className="flex items-center text-xs">
              <Calendar className="h-3 w-3 mr-1" />
              Follow-up Tasks
            </TabsTrigger>
            <TabsTrigger value="activities" className="flex items-center text-xs">
              <Activity className="h-3 w-3 mr-1" />
              Activities
            </TabsTrigger>
            <TabsTrigger value="documents" className="flex items-center text-xs">
              <FileText className="h-3 w-3 mr-1" />
              Documents
            </TabsTrigger>
            <TabsTrigger value="assignment-history" className="flex items-center text-xs">
              <Clock className="h-3 w-3 mr-1" />
              Assignment History
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-sm font-medium">
                    <User className="h-4 w-4 mr-2" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {lead.name && (
                    <div className="flex items-center space-x-3">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Contact Name</p>
                        <p className="text-xs font-medium">{lead.name}</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Email</p>
                      <a 
                        href={`mailto:${lead.email}`}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        {lead.email}
                      </a>
                    </div>
                  </div>
                  
                  {lead.phone && (
                    <div className="flex items-center space-x-3">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Phone</p>
                        <a 
                          href={`tel:${lead.phone}`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          {lead.phone}
                        </a>
                      </div>
                    </div>
                  )}

                  {lead.company && (
                    <div className="flex items-center space-x-3">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Company</p>
                        <p className="text-xs">{lead.company}</p>
                      </div>
                    </div>
                  )}

                  {lead.position && (
                    <div className="flex items-center space-x-3">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Position</p>
                        <p className="text-xs">{lead.position}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Lead Status & Value */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-sm font-medium">
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Lead Status & Value
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Current Status</p>
                      <Badge variant="outline" className={`text-xs ${statusInfo.className}`}>
                        {statusInfo.label}
                      </Badge>
                    </div>
                  </div>

                  {lead.value && lead.value > 0 && (
                    <div className="flex items-center space-x-3">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Lead Value</p>
                        <p className="text-xs font-semibold text-green-600">
                          {formatCurrency(lead.value, companyDetails?.currency)}
                        </p>
                      </div>
                    </div>
                  )}

                  {lead.source && (
                    <div className="flex items-center space-x-3">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Lead Source</p>
                        <p className="text-xs capitalize">
                          {lead.source.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Company Information */}
              {companyDetails && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-sm font-medium">
                      <Building className="h-4 w-4 mr-2" />
                      Company Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Industry</p>
                        <p className="text-xs">{companyDetails.industry || 'Not specified'}</p>
                      </div>
                    </div>
                    
                    {companyDetails.city && (
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Location</p>
                          <p className="text-xs">
                            {companyDetails.city}{companyDetails.country && `, ${companyDetails.country}`}
                          </p>
                        </div>
                      </div>
                    )}

                    {companyDetails.corporateEmail && (
                      <div className="flex items-center space-x-3">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Corporate Email</p>
                          <p className="text-xs">{companyDetails.corporateEmail}</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Lead Owner & Assignment */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-sm font-medium">
                    <span className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      Ownership & Assignment
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
                        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
                      }}
                      className="text-xs h-6 px-2"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Lead Owner</p>
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-600">
                          {leadOwnerInfo ? 
                            `${leadOwnerInfo.firstName?.[0] || ''}${leadOwnerInfo.lastName?.[0] || ''}` : 
                            'LO'
                          }
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-medium">
                          {leadOwnerInfo ? 
                            `${leadOwnerInfo.firstName || ''} ${leadOwnerInfo.lastName || ''}`.trim() || leadOwnerInfo.email :
                            `Owner ID: ${(lead as any)?.leadOwner || 'Not Set'}`
                          }
                        </p>
                        <p className="text-xs text-muted-foreground">Creator</p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Assigned To</p>
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium text-green-600">
                          {assignedToInfo ? 
                            `${assignedToInfo.firstName?.[0] || ''}${assignedToInfo.lastName?.[0] || ''}` : 
                            'AT'
                          }
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-medium">
                          {assignedToInfo ? 
                            `${assignedToInfo.firstName || ''} ${assignedToInfo.lastName || ''}`.trim() || assignedToInfo.email :
                            `Assigned ID: ${(lead as any)?.assignedTo || 'Not Assigned'}`
                          }
                        </p>
                        <p className="text-xs text-muted-foreground">Responsible</p>
                      </div>
                    </div>
                  </div>

                  {(lead as any)?.assignedAt && (
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Assigned on {new Date((lead as any).assignedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                  )}


                </CardContent>
              </Card>
              {/* Lead Phase and Scoring */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-sm font-medium">
                    <Target className="h-4 w-4 mr-2" />
                    Lead Phase and Scoring
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(() => {
                    const progressionData = getProgressionData();
                    return (
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">Lead Phase</p>
                          <p className="text-xs font-semibold">
                            {progressionData.currentPhase}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">Total Lead Score</p>
                          <p className="text-xs font-semibold text-blue-600">
                            {progressionData.totalLeadScore} points
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">Total Phase Score</p>
                          <p className="text-xs font-semibold text-green-600">
                            {progressionData.totalPhaseScore} points
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>

              {/* Timeline Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-sm font-medium">
                    <Clock className="h-4 w-4 mr-2" />
                    Timeline & Follow-up
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Created</p>
                      <p className="text-xs">
                        {new Date(lead.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>

                    {lead.lastContact && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Last Contact</p>
                        <p className="text-xs">
                          {new Date(lead.lastContact).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    )}

                    {/* Follow-up Tasks Summary */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Follow-up Tasks</p>
                      {tasksLoading ? (
                        <div className="flex items-center gap-1">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span className="text-xs text-muted-foreground">Loading...</span>
                        </div>
                      ) : followupTasks.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No tasks scheduled</p>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Total: {followupTasks.length}</span>
                            <div className="flex gap-2">
                              {(() => {
                                const pending = followupTasks.filter((task: any) => task.status === 'pending').length;
                                const completed = followupTasks.filter((task: any) => task.status === 'completed').length;
                                const overdue = followupTasks.filter((task: any) => 
                                  task.status === 'pending' && new Date(task.plannedDate) < new Date()
                                ).length;
                                
                                return (
                                  <>
                                    {pending > 0 && <Badge variant="outline" className="text-xs px-1 py-0 bg-orange-100 text-orange-800">{pending} pending</Badge>}
                                    {completed > 0 && <Badge variant="outline" className="text-xs px-1 py-0 bg-green-100 text-green-800">{completed} done</Badge>}
                                    {overdue > 0 && <Badge variant="outline" className="text-xs px-1 py-0 bg-red-100 text-red-800">{overdue} overdue</Badge>}
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                          {/* Show next upcoming task */}
                          {(() => {
                            const upcomingTasks = followupTasks
                              .filter((task: any) => task.status === 'pending')
                              .sort((a: any, b: any) => new Date(a.plannedDate).getTime() - new Date(b.plannedDate).getTime());
                            
                            if (upcomingTasks.length > 0) {
                              const nextTask = upcomingTasks[0];
                              const isOverdue = new Date(nextTask.plannedDate) < new Date();
                              const isDueToday = new Date(nextTask.plannedDate).toDateString() === new Date().toDateString();
                              
                              return (
                                <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                                  <div className="font-medium truncate mb-1">{nextTask.title}</div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                      {format(new Date(nextTask.plannedDate), "MMM dd, yyyy")}
                                    </span>
                                    <Badge 
                                      variant="outline" 
                                      className={`text-xs px-1 py-0 ${
                                        isOverdue ? 'bg-red-100 text-red-800' : 
                                        isDueToday ? 'bg-orange-100 text-orange-800' : 
                                        'bg-blue-100 text-blue-800'
                                      }`}
                                    >
                                      {isOverdue ? 'Overdue' : isDueToday ? 'Due Today' : 'Upcoming'}
                                    </Badge>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleSendEmail}>
                    <Mail className="h-3 w-3 mr-1" />
                    Send Email
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleRegisterCall}>
                    <Phone className="h-3 w-3 mr-1" />
                    Register a Call
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleMeetingUpdate}>
                    <Calendar className="h-3 w-3 mr-1" />
                    Meeting Update
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleUpdateStage}>
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Update Stage
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleCloseLead}>
                    <Target className="h-3 w-3 mr-1" />
                    Close Lead
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Custom Fields Tab */}
          <TabsContent value="custom-fields" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Settings className="h-4 w-4 mr-2" />
                    Custom Field Data
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setShowEditCustomFieldsDialog(true)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Custom Fields
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {formStructure && formStructure.sections && formStructure.sections.length > 0 ? (
                  <div className="space-y-6">
                    {formStructure.sections.map((section: any) => (
                      <div key={section.id}>
                        <h3 className="text-sm font-semibold mb-3 text-gray-800">{section.name}</h3>
                        {renderCustomFieldsLayout(section.fields)}
                      </div>
                    ))}
                  </div>
                ) : templateLoading || structureLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="h-8 w-8 text-muted-foreground mx-auto mb-4 animate-spin" />
                    <p className="text-xs text-muted-foreground">Loading custom fields...</p>
                  </div>
                ) : !companyDetails?.industry ? (
                  <div className="text-center py-8">
                    <Settings className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
                    <p className="text-sm font-medium mb-2">No Industry Specified</p>
                    <p className="text-xs text-muted-foreground mb-4">
                      This lead's company doesn't have an industry specified. Custom fields are organized by industry.
                    </p>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/accounts/${lead?.companyId}`)}>
                      <Edit className="h-3 w-3 mr-2" />
                      Edit Company Details
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Settings className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
                    <p className="text-sm font-medium mb-2">No Form Template Available</p>
                    <p className="text-xs text-muted-foreground mb-4">
                      No custom form template found for the "{companyDetails?.industry}" industry. Custom fields can be added by creating a form template for this industry.
                    </p>
                    <Button variant="outline" size="sm" onClick={() => navigate('/lead-forms')}>
                      <PlusCircle className="h-3 w-3 mr-2" />
                      Create Form Template
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Package className="h-5 w-5 mr-2" />
                    Associated Products
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setShowAddProductsModal(true)}>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Add Products
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {associatedProducts && associatedProducts.length > 0 ? (
                  <div className="space-y-4">
                    {associatedProducts.map((product: any, index: number) => (
                      <Card key={index}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="font-semibold">{product.name}</h3>
                              <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                              <p className="text-sm text-muted-foreground">Category: {product.category}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">Qty: {product.quantity}</p>
                              <p className="text-sm font-medium text-green-600">
                                {product.currencySymbol}{(product.price * product.quantity).toFixed(2)}
                              </p>
                            </div>
                          </div>
                          {product.notes && (
                            <div className="mt-3 pt-3 border-t">
                              <p className="text-sm text-muted-foreground">
                                <strong>Notes:</strong> {product.notes}
                              </p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium mb-2">No Products Associated</p>
                    <p className="text-muted-foreground mb-4">
                      Associate products with this lead to track potential sales and generate quotes.
                    </p>
                    <Button variant="outline" onClick={() => setShowAddProductsModal(true)}>
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Products
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Proposals/Quotes Tab */}
          <TabsContent value="proposals" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
                    Proposals & Quotes
                  </span>
                  <Button variant="outline" size="sm">
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create Quote
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {quotes && quotes.length > 0 ? (
                  <div className="space-y-4">
                    {quotes.map((quote: any, index: number) => (
                      <Card key={index}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-semibold">{quote.title}</h3>
                              <p className="text-sm text-muted-foreground">Quote #{quote.number}</p>
                              <p className="text-sm text-muted-foreground">
                                Created: {new Date(quote.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <Badge variant={quote.status === 'accepted' ? 'default' : 'outline'}>
                                {quote.status}
                              </Badge>
                              <p className="text-sm font-medium mt-1">
                                {formatCurrency(quote.total, companyDetails?.currency)}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium mb-2">No Proposals or Quotes</p>
                    <p className="text-muted-foreground mb-4">
                      Create proposals and quotes to present pricing and terms to this lead.
                    </p>
                    <Button variant="outline">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Create First Quote
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Follow-up Tasks Tab */}
          <TabsContent value="followup-tasks" className="space-y-6">
            <FollowupTaskList leadId={parseInt(id!)} />
          </TabsContent>

          {/* Activities Tab */}
          <TabsContent value="activities" className="space-y-6">
            <EnhancedActivitiesTab leadId={id ? parseInt(id) : 0} />
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-6">
            <LeadDocuments 
              leadId={parseInt(id || '0')}
              leadName={lead?.leadName || lead?.name || 'Unknown Lead'}
            />
          </TabsContent>

          {/* Assignment History Tab */}
          <TabsContent value="assignment-history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Assignment History
                </CardTitle>
                <CardDescription>
                  Complete history of lead ownership and assignment changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                {assignmentHistory && assignmentHistory.length > 0 ? (
                  <div className="space-y-4">
                    {assignmentHistory.map((assignment: any) => (
                      <div key={assignment.id} className="border-l-4 border-blue-200 pl-4 py-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">
                              {assignment.assignmentType === 'manual' ? 'Manual Assignment' : 
                               assignment.assignmentType === 'automatic' ? 'Automatic Assignment' : 
                               assignment.assignmentType === 'initial' ? 'Initial Assignment' :
                               'Reassignment'}
                            </p>
                            <p className="text-muted-foreground text-sm">
                              {assignment.previousAssignedTo ? 
                                `From: ${assignment.previousAssignedToName} → To: ${assignment.newAssignedToName}` :
                                `Assigned to: ${assignment.newAssignedToName}`
                              }
                            </p>
                            {assignment.reason && (
                              <p className="text-muted-foreground text-xs mt-1">
                                Reason: {assignment.reason}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">
                              {new Date(assignment.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                            {assignment.assignedByName && (
                              <p className="text-xs text-muted-foreground">
                                by {assignment.assignedByName}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No assignment history available</p>
                    <p className="text-muted-foreground text-sm mt-2">
                      Assignment changes will appear here once the lead is reassigned
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Expected Closure Date Dialog */}
        <Dialog open={showEditClosureDate} onOpenChange={setShowEditClosureDate}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Expected Closure Date</DialogTitle>
              <DialogDescription>
                Update the expected closure date for this lead. Changes will be logged in the audit trail.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="closure-date">Expected Closure Date</Label>
                <Input
                  id="closure-date"
                  type="date"
                  value={newClosureDate}
                  onChange={(e) => setNewClosureDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowEditClosureDate(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleUpdateClosureDate}
                  disabled={updateClosureDateMutation.isPending || !newClosureDate}
                >
                  {updateClosureDateMutation.isPending ? "Updating..." : "Update Date"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Confirmation Dialog for Delete */}
        <ConfirmationDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          onConfirm={handleDelete}
          title="Delete Lead"
          description={`Are you sure you want to delete ${lead?.leadName || lead?.name}? This action cannot be undone.`}
          variant="destructive"
          confirmText="Delete Lead"
        />

        <EditCustomFieldsDialog
          leadId={id || ''}
          isOpen={showEditCustomFieldsDialog}
          onClose={() => setShowEditCustomFieldsDialog(false)}
          formStructure={formStructure}
          currentValues={lead?.formData || {}}
        />

        <AddProductsModal
          open={showAddProductsModal}
          onOpenChange={setShowAddProductsModal}
          leadId={id || ''}
          companyDetails={companyDetails}
          currentProducts={associatedProducts || []}
        />

        {/* Quick Actions - Using Unified Activity Dialog */}
        {showEmailActivityModal && (
          <UnifiedActivityDialog
            isOpen={showEmailActivityModal}
            onClose={() => {
              setShowEmailActivityModal(false);
              setSelectedEmailActivity(null);
              // Refresh lead data and progression
              queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${id}`] });
              queryClient.invalidateQueries({ queryKey: [`/api/manual-progression/lead-tracking`] });
            }}
            leadId={parseInt(id || '0')}
            mode="execute"
            initialActivityType="EMAIL"
          />
        )}

        {showPhoneCallModal && (
          <UnifiedActivityDialog
            isOpen={showPhoneCallModal}
            onClose={() => {
              setShowPhoneCallModal(false);
              setSelectedPhoneCallActivity(null);
              // Refresh lead data and progression
              queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${id}`] });
              queryClient.invalidateQueries({ queryKey: [`/api/manual-progression/lead-tracking`] });
            }}
            leadId={parseInt(id || '0')}
            mode="execute"
            initialActivityType="PHONE_CALL"
          />
        )}

        {showMeetingModal && (
          <UnifiedActivityDialog
            isOpen={showMeetingModal}
            onClose={() => {
              setShowMeetingModal(false);
              setSelectedMeetingActivity(null);
              // Refresh lead data and progression
              queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
              queryClient.invalidateQueries({ queryKey: [`/api/lead-progression/tracking/${id}`] });
              queryClient.invalidateQueries({ queryKey: [`/api/manual-progression/lead-tracking`] });
            }}
            leadId={parseInt(id || '0')}
            mode="execute"
            initialActivityType="MEETING"
          />
        )}

        {/* Lead Closure Dialog */}
        <LeadClosureDialog
          leadId={id || ''}
          leadName={lead?.name || ''}
          company={lead?.company}
          isOpen={showLeadClosureDialog}
          onClose={() => setShowLeadClosureDialog(false)}
          onLeadClosed={handleLeadClosed}
        />

        {/* Lead AI Insight Panel */}
        <LeadInsight
          isOpen={showLeadInsight}
          onClose={() => setShowLeadInsight(false)}
          lead={lead}
          companyDetails={companyDetails}
        />
      </div>
    </AppLayout>
  );
}