import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Eye } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const editTemplateSchema = z.object({
  name: z.string().min(1, "Template name is required").max(100, "Name must be less than 100 characters"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
  displayRules: z.object({
    industry: z.array(z.string()).optional(),
  }).optional(),
});

type EditTemplateFormData = z.infer<typeof editTemplateSchema>;

interface LeadForm {
  id: number;
  name: string;
  description?: string;
  slug: string;
  displayRules: any;
  isActive: boolean;
  createdAt: string;
}

export default function EditLeadFormTemplate() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Determine if this is preview mode based on the current path
  const isPreviewMode = location.pathname.includes('/preview');

  // Fetch industries for display rules
  const { data: industries = [] } = useQuery({
    queryKey: ["/api/industries"],
    queryFn: async () => await apiRequest("/api/industries"),
  });

  // Fetch the lead form data
  const { data: leadForm, isLoading } = useQuery<LeadForm>({
    queryKey: ["/api/lead-forms", id],
    queryFn: async () => await apiRequest(`/api/lead-forms/${id}`),
    enabled: !!id,
  });

  const form = useForm<EditTemplateFormData>({
    resolver: zodResolver(editTemplateSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: true,
      displayRules: {
        industry: [],
      },
    },
  });

  // Update form when lead form data is loaded
  useEffect(() => {
    if (leadForm) {
      form.reset({
        name: leadForm.name,
        description: leadForm.description || "",
        isActive: leadForm.isActive,
        displayRules: {
          industry: leadForm.displayRules?.industry || [],
        },
      });
    }
  }, [leadForm, form]);

  const updateTemplateMutation = useMutation({
    mutationFn: async (data: EditTemplateFormData) => {
      return await apiRequest(`/api/lead-forms/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-forms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-forms", id] });
      toast({
        title: "Template updated",
        description: "Template has been updated successfully.",
      });
      navigate("/lead-forms");
    },
    onError: (error: any) => {
      console.error('Update form error:', error);
      
      // Handle industry conflict errors specifically
      if (error.message && error.message.includes('Templates already exist for the following industries')) {
        toast({
          title: "Industry Conflict",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to update template. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleSubmit = (data: EditTemplateFormData) => {
    updateTemplateMutation.mutate(data);
  };

  const selectedIndustries = form.watch("displayRules.industry") || [];

  const pageTitle = isPreviewMode ? "Preview Lead Form Template" : "Edit Lead Form Template";

  if (isLoading) {
    return (
      <AppLayout title={pageTitle}>
        <div className="max-w-4xl space-y-6">
          <div className="text-center py-8">
            <div className="text-lg">Loading template...</div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!leadForm) {
    return (
      <AppLayout title={pageTitle}>
        <div className="max-w-4xl space-y-6">
          <div className="text-center py-8">
            <div className="text-lg text-destructive">Template not found</div>
            <Button 
              variant="outline" 
              onClick={() => navigate("/lead-forms")}
              className="mt-4"
            >
              Back to Templates
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={pageTitle}>
      <div className="max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/lead-forms")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Templates
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{isPreviewMode ? 'Preview Template' : 'Edit Template'}</h1>
            <p className="text-muted-foreground mt-1">
              {isPreviewMode 
                ? 'Preview how the template will appear to users'
                : 'Update template name, description, and display rules'
              }
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate(`/lead-forms/${id}/edit`)}
            className="gap-2"
          >
            <Eye className="h-4 w-4" />
            Design Form
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Template Information</CardTitle>
                <CardDescription>
                  Basic template details and configuration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Template Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter template name..." {...field} />
                      </FormControl>
                      <FormDescription>
                        Choose a descriptive name for this template
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe what this template is used for..."
                          className="resize-none"
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Optional description to help users understand when to use this template
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          Active Template
                        </FormLabel>
                        <FormDescription>
                          Active templates are available for use when creating leads. Inactive templates are hidden but can be reactivated.
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Display Rules</CardTitle>
                <CardDescription>
                  Configure when this template should be available based on industry
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="displayRules.industry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industries</FormLabel>
                      <FormControl>
                        <Select
                          value=""
                          onValueChange={(value) => {
                            const currentIndustries = field.value || [];
                            if (!currentIndustries.includes(value)) {
                              field.onChange([...currentIndustries, value]);
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select industries for this template..." />
                          </SelectTrigger>
                          <SelectContent>
                            {industries
                              .filter((industry: any) => !selectedIndustries.includes(industry.name))
                              .map((industry: any) => (
                                <SelectItem key={industry.id} value={industry.name}>
                                  {industry.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormDescription>
                        Select which industries this template should be available for. Leave empty to show for all industries.
                      </FormDescription>
                      <FormMessage />
                      
                      {/* Selected Industries */}
                      {selectedIndustries.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {selectedIndustries.map((industryName: string) => (
                            <Badge
                              key={industryName}
                              variant="secondary"
                              className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                              onClick={() => {
                                const filtered = selectedIndustries.filter(i => i !== industryName);
                                form.setValue("displayRules.industry", filtered);
                              }}
                            >
                              {industryName} ×
                            </Badge>
                          ))}
                        </div>
                      )}
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Form Actions */}
            <div className="flex justify-between items-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/lead-forms")}
              >
                Cancel
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(`/lead-forms/${id}/edit`)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Design Form
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateTemplateMutation.isPending}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateTemplateMutation.isPending ? "Updating..." : "Update Template"}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </AppLayout>
  );
}