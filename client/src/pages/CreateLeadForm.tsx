import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { AppLayout } from "@/components/layout/AppLayout";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { Badge } from "@/components/ui/badge";
import { ArrowLeft, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const createFormSchema = z.object({
  name: z.string().min(1, "Template name is required").max(200),
  description: z.string().optional(),
  slug: z.string().min(1, "Template slug is required").regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and dashes"),
  displayRules: z.object({
    industry: z.array(z.string()).optional(),
  }).optional(),
});

type CreateFormData = z.infer<typeof createFormSchema>;

export default function CreateLeadForm() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);

  // Fetch industries for display rules
  const { data: industries = [] } = useQuery({
    queryKey: ["/api/industries"],
    queryFn: async () => await apiRequest("/api/industries"),
  });

  const form = useForm<CreateFormData>({
    resolver: zodResolver(createFormSchema),
    defaultValues: {
      name: "",
      description: "",
      slug: "",
      displayRules: {
        industry: [],
      },
    },
  });

  const createFormMutation = useMutation({
    mutationFn: async (data: CreateFormData) => {
      const formData = {
        ...data,
        displayRules: {
          industry: selectedIndustries,
        },
      };
      return await apiRequest("/api/lead-forms", {
        method: "POST",
        body: JSON.stringify(formData),
      });
    },
    onSuccess: (newForm) => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-forms"] });
      toast({
        title: "Template created successfully",
        description: `${newForm.name} has been created. Now you can customize your template.`,
      });
      navigate(`/lead-forms/${newForm.id}/edit`);
    },
    onError: (error: any) => {
      console.error('Create form error:', error);
      
      // Handle industry conflict errors specifically
      if (error.message && error.message.includes('Templates already exist for the following industries')) {
        toast({
          title: "Industry Conflict",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Failed to create template",
          description: error.message || "Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleSubmit = (data: CreateFormData) => {
    createFormMutation.mutate(data);
  };

  // Generate slug from name
  const handleNameChange = (name: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    form.setValue('slug', slug);
  };

  const addIndustry = (industryName: string) => {
    if (industryName && !selectedIndustries.includes(industryName)) {
      setSelectedIndustries(prev => [...prev, industryName]);
    }
  };

  const removeIndustry = (industryName: string) => {
    setSelectedIndustries(prev => prev.filter(ind => ind !== industryName));
  };

  return (
    <AppLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button variant="ghost" onClick={() => navigate("/lead-forms")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Templates
            </Button>
          </div>
          <h1 className="text-3xl font-bold">Create Form Template</h1>
          <p className="text-muted-foreground mt-2">
            Create an industry-specific form template to enhance lead data collection in your CRM.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
            {/* Form Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Template Information</CardTitle>
                <CardDescription>
                  Basic details about your form template for internal CRM use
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
                        <Input
                          placeholder="Technology Industry Lead Form"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            handleNameChange(e.target.value);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Descriptive name for your custom lead form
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
                          placeholder="Form template designed for technology companies to enhance lead data collection..."
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Optional description of the template's purpose and target industries
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Template Slug *</FormLabel>
                      <FormControl>
                        <Input placeholder="technology-lead-template" {...field} />
                      </FormControl>
                      <FormDescription>
                        Internal identifier (automatically generated from name)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Display Rules */}
            <Card>
              <CardHeader>
                <CardTitle>Display Rules</CardTitle>
                <CardDescription>
                  Configure when this template should be applied to lead creation based on industry selection
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <FormLabel>Visible for Industries</FormLabel>
                  <div className="flex items-center space-x-2 mt-2">
                    <Select onValueChange={(value) => value && addIndustry(value)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select industries..." />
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
                  </div>
                  
                  {/* Selected Industries */}
                  {selectedIndustries.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {selectedIndustries.map((industryName) => (
                        <Badge key={industryName} variant="secondary" className="flex items-center gap-1">
                          {industryName}
                          <button
                            type="button"
                            onClick={() => removeIndustry(industryName)}
                            className="hover:bg-secondary-foreground/20 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  <p className="text-xs text-muted-foreground mt-2">
                    Leave empty to apply template to all industries. You can modify this later.
                  </p>
                </div>
              </CardContent>
            </Card>



            {/* Actions */}
            <div className="flex justify-between items-center pt-6 border-t">
              <Button type="button" variant="outline" onClick={() => navigate("/lead-forms")}>
                Cancel
              </Button>
              <Button type="submit" disabled={createFormMutation.isPending}>
                {createFormMutation.isPending ? "Creating..." : "Create Template"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </AppLayout>
  );
}