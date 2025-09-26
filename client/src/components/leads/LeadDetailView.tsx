import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Users,
  TrendingUp,
  Target,
  Settings,
  Activity,
  PlusCircle
} from "lucide-react";
// import { EditLeadDialog } from "./EditLeadDialog"; // Replaced with page-based editing
import { Lead } from "@shared/schema";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { apiRequest } from "@/lib/queryClient";
import { FollowupTaskList } from "./FollowupTaskList";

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

export function LeadDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Removed edit dialog state - now using page-based editing
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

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

  // Fetch custom field data (if lead has custom fields)
  const { data: customFields } = useQuery({
    queryKey: ["/api/leads", id, "custom-fields"],
    queryFn: async () => {
      if (!id) return [];
      // TODO: Implement custom field data API endpoint
      return [];
    },
    enabled: !!id && !!lead,
  });

  // Fetch associated products
  const { data: associatedProducts } = useQuery({
    queryKey: ["/api/leads", id, "products"],
    queryFn: async () => {
      if (!id) return [];
      // TODO: Implement lead-product associations API endpoint
      return [];
    },
    enabled: !!id && !!lead,
  });

  // Fetch related communications/activities
  const { data: activities } = useQuery({
    queryKey: ["/api/leads", id, "activities"],
    queryFn: async () => {
      if (!id) return [];
      // TODO: Implement activities/communications API endpoint
      return [];
    },
    enabled: !!id && !!lead,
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
  });

  // Fetch assignment history for this lead
  const { data: assignmentHistory } = useQuery({
    queryKey: ["/api/leads", id, "assignment-history"],
    queryFn: async () => {
      if (!id) return [];
      return await apiRequest(`/api/leads/${id}/assignment-history`);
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

  // Format currency with proper handling
  const formatCurrency = (amount: number, currencyCode?: string) => {
    const currency = currencyCode || companyDetails?.currency || 'USD';
    const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
    return `${symbol}${amount.toLocaleString()}`;
  };

  // Get status info
  const getStatusInfo = (status: string) => {
    return statusLabels[status as keyof typeof statusLabels] || statusLabels.new;
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2 text-muted-foreground">Loading lead details...</span>
        </div>
      </AppLayout>
    );
  }

  if (error || !lead) {
    return (
      <AppLayout>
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

  const statusInfo = lead.currentStage ? {
    label: lead.currentStage.name,
    className: getStageStyle(lead.currentStage.color)
  } : {
    label: 'Unknown Stage',
    className: 'bg-gray-100 text-gray-800'
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/leads")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Leads
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{lead.name}</h1>
              <p className="text-muted-foreground">
                {lead.company && `${lead.company} • `}
                {lead.position || 'Lead Details'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => navigate(`/leads/${id}/edit`)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button variant="outline" onClick={() => setShowDeleteDialog(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        {/* Lead Overview Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Email</p>
                  <a 
                    href={`mailto:${lead.email}`}
                    className="text-blue-600 hover:underline"
                  >
                    {lead.email}
                  </a>
                </div>
              </div>
              
              {lead.phone && (
                <div className="flex items-center space-x-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Phone</p>
                    <a 
                      href={`tel:${lead.phone}`}
                      className="text-blue-600 hover:underline"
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
                    <p className="font-medium">Company</p>
                    <p className="text-muted-foreground">{lead.company}</p>
                  </div>
                </div>
              )}

              {lead.position && (
                <div className="flex items-center space-x-3">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Position</p>
                    <p className="text-muted-foreground">{lead.position}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Lead Status & Value */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Tag className="h-5 w-5 mr-2" />
                Lead Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="font-medium mb-2">Current Status</p>
                <Badge variant="outline" className={statusInfo.className}>
                  {statusInfo.label}
                </Badge>
              </div>

              {lead.value && lead.value > 0 && (
                <div className="flex items-center space-x-3">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Deal Value</p>
                    <p className="text-2xl font-bold text-green-600">
                      ${lead.value.toLocaleString()}
                    </p>
                  </div>
                </div>
              )}

              {lead.source && (
                <div>
                  <p className="font-medium mb-1">Source</p>
                  <p className="text-muted-foreground capitalize">
                    {lead.source.replace('_', ' ')}
                  </p>
                </div>
              )}

              {lead.referrer && (
                <div>
                  <p className="font-medium mb-1">Referrer</p>
                  <p className="text-muted-foreground">{lead.referrer}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Lead Owner & Assignment - Always show this section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Ownership & Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="font-medium mb-2">Lead Owner</p>
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-blue-600">
                      {leadOwnerInfo ? 
                        `${leadOwnerInfo.firstName?.[0] || ''}${leadOwnerInfo.lastName?.[0] || ''}` : 
                        'SA'
                      }
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {leadOwnerInfo ? 
                        `${leadOwnerInfo.firstName || ''} ${leadOwnerInfo.lastName || ''}`.trim() || leadOwnerInfo.email :
                        `Lead Owner (ID: ${(lead as any)?.leadOwner || 'Not Set'})`
                      }
                    </p>
                    <p className="text-xs text-muted-foreground">Creator</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <p className="font-medium mb-2">Assigned To</p>
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-green-600">
                      {assignedToInfo ? 
                        `${assignedToInfo.firstName?.[0] || ''}${assignedToInfo.lastName?.[0] || ''}` : 
                        'KJ'
                      }
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {assignedToInfo ? 
                        `${assignedToInfo.firstName || ''} ${assignedToInfo.lastName || ''}`.trim() || assignedToInfo.email :
                        `Assigned User (ID: ${(lead as any)?.assignedTo || 'Not Assigned'})`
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
              
              {/* Debug info - remove after fixing */}
              <div className="mt-4 p-2 bg-gray-100 rounded text-xs">
                <p>Debug: Lead Owner ID: {(lead as any)?.leadOwner}</p>
                <p>Debug: Assigned To ID: {(lead as any)?.assignedTo}</p>
                <p>Debug: Owner Info: {leadOwnerInfo ? 'Loaded' : 'Loading...'}</p>
                <p>Debug: Assigned Info: {assignedToInfo ? 'Loaded' : 'Loading...'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Timeline & Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="font-medium mb-1">Created</p>
                <p className="text-muted-foreground">
                  {new Date(lead.createdAt || new Date()).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>

              {lead.lastContact && (
                <div>
                  <p className="font-medium mb-1">Last Contact</p>
                  <p className="text-muted-foreground">
                    {new Date(lead.lastContact).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              )}

              {lead.nextFollowUp && (
                <div>
                  <p className="font-medium mb-1">Next Follow-up</p>
                  <p className="text-amber-600 font-medium">
                    {new Date(lead.nextFollowUp).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Detailed Information Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="followup-tasks">Followup Tasks</TabsTrigger>
            <TabsTrigger value="activities">Activities</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="assignment-history">Assignment History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="followup-tasks" className="space-y-6">
            <FollowupTaskList leadId={lead.id} />
          </TabsContent>
          
          <TabsContent value="overview" className="space-y-6">
            {/* Actions Section */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline">
                    <Mail className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                  <Button variant="outline">
                    <Phone className="h-4 w-4 mr-2" />
                    Make Call
                  </Button>
                  <Button variant="outline">
                    <Calendar className="h-4 w-4 mr-2" />
                    Schedule Meeting
                  </Button>
                  <Button variant="outline">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Update Status
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            {/* Custom Fields Section */}
            {customFields && customFields.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Custom Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {customFields.map((field: any) => (
                      <div key={field.id}>
                        <p className="font-medium">{field.label}</p>
                        <p className="text-muted-foreground">{field.value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="activities" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2" />
                  Recent Activities
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activities && activities.length > 0 ? (
                  <div className="space-y-4">
                    {activities.map((activity: any) => (
                      <div key={activity.id} className="border-l-2 border-blue-200 pl-4">
                        <p className="font-medium">{activity.title}</p>
                        <p className="text-muted-foreground text-sm">{activity.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(activity.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No activities recorded yet</p>
                    <Button variant="outline" className="mt-4">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Log Activity
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="products" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  Associated Products
                </CardTitle>
              </CardHeader>
              <CardContent>
                {associatedProducts && associatedProducts.length > 0 ? (
                  <div className="space-y-4">
                    {associatedProducts.map((product: any) => (
                      <div key={product.id} className="flex items-center justify-between border rounded-lg p-4">
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-muted-foreground text-sm">SKU: {product.sku}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">${product.price}</p>
                          <p className="text-muted-foreground text-sm">Qty: {product.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No products associated yet</p>
                    <Button variant="outline" className="mt-4">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Products
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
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

        {/* Confirmation Dialog for Delete */}
        <ConfirmationDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          onConfirm={handleDelete}
          title="Delete Lead"
          description={`Are you sure you want to delete ${lead.name}? This action cannot be undone.`}
          variant="destructive"
          confirmText="Delete Lead"
          loading={deleteLeadMutation.isPending}
        />
      </div>
    </AppLayout>
  );
}