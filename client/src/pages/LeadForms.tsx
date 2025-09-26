import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Settings, 
  Edit,
  FileText,
  Calendar,
  MoreVertical,
  Target,
  Layers
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
// Remove modal import - using page-based creation now

interface CustomLeadForm {
  id: number;
  name: string;
  description?: string;
  slug: string;
  displayRules: any;
  isActive: boolean;
  createdAt: string;
}



export default function LeadForms() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch custom lead forms
  const { data: leadForms = [], isLoading } = useQuery<CustomLeadForm[]>({
    queryKey: ["/api/lead-forms"],
    queryFn: async () => await apiRequest("/api/lead-forms"),
  });

  // Delete form mutation
  const deleteFormMutation = useMutation({
    mutationFn: async (formId: number) => {
      await apiRequest(`/api/lead-forms/${formId}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-forms"] });
      toast({
        title: "Template deleted",
        description: "Form template has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete template. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Toggle form status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ formId, isActive }: { formId: number; isActive: boolean }) => {
      await apiRequest(`/api/lead-forms/${formId}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-forms"] });
      toast({
        title: "Status updated",
        description: "Template status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update template status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filter forms based on search
  const filteredForms = leadForms.filter(form =>
    form.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    form.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );



  const handleEditForm = (formId: number) => {
    navigate(`/lead-forms/${formId}/edit`);
  };

  const handleEditTemplate = (formId: number) => {
    navigate(`/lead-forms/${formId}/edit-template`);
  };

  const handleDeleteForm = (formId: number) => {
    if (confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
      deleteFormMutation.mutate(formId);
    }
  };

  const handleToggleStatus = (formId: number, currentStatus: boolean) => {
    toggleStatusMutation.mutate({ formId, isActive: !currentStatus });
  };

  const getDisplayRulesText = (displayRules: any) => {
    if (!displayRules) return "No rules set";
    
    if (displayRules.industry && displayRules.industry.length > 0) {
      const industries = displayRules.industry;
      if (industries.length === 1) {
        return `Industry: ${industries[0]}`;
      } else if (industries.length <= 3) {
        return `Industries: ${industries.join(", ")}`;
      } else {
        return `Industries: ${industries.slice(0, 2).join(", ")} +${industries.length - 2} more`;
      }
    }
    
    return "No rules set";
  };

  if (isLoading) {
    return (
      <AppLayout title="Form Templates">
        <div className="max-w-7xl">
          <div className="text-center py-8">
            <div className="text-lg">Loading lead forms...</div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Form Templates">
      <div className="max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Lead Form Templates</h1>
            <p className="text-muted-foreground mt-1">
              Create industry-specific form templates to enhance lead data collection in your CRM
            </p>
          </div>
          <Button onClick={() => navigate("/lead-forms/create")}>
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </div>

        {/* Search */}
        <div className="flex items-center space-x-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search form templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Forms Grid */}
        {filteredForms.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? "No templates found" : "No form templates yet"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery 
                  ? "Try adjusting your search terms" 
                  : "Create your first form template to enhance lead data collection"
                }
              </p>
              {!searchQuery && (
                <Button onClick={() => navigate("/lead-forms/create")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Template
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredForms.map((form) => (
              <Card key={form.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    {/* Left side - Form info (2 rows max) */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold truncate">{form.name}</h3>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge variant={form.isActive ? "default" : "secondary"} className="text-xs">
                            {form.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            <Target className="h-3 w-3 mr-1" />
                            CRM Template
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          Internal Template
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Created {new Date(form.createdAt).toLocaleDateString()}
                        </span>
                        <span className="truncate">
                          {getDisplayRulesText(form.displayRules)}
                        </span>
                      </div>
                    </div>

                    {/* Right side - Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                      <Button size="sm" variant="default" onClick={() => navigate(`/lead-forms/${form.id}/edit`)}>
                        <Edit className="h-3 w-3 mr-1" />
                        Design
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => navigate(`/lead-forms/${form.id}/preview`)}>
                        <Layers className="h-3 w-3 mr-1" />
                        Preview
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditTemplate(form.id)}>
                            <Settings className="h-4 w-4 mr-2" />
                            Edit Template
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDeleteForm(form.id)} className="text-destructive">
                            Delete Template
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}


      </div>
    </AppLayout>
  );
}

