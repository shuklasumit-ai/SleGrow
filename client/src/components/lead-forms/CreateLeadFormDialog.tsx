import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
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
  name: z.string().min(1, "Form name is required").max(200),
  description: z.string().optional(),
  slug: z.string().min(1, "URL slug is required").regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and dashes"),
  isPublic: z.boolean().default(false),
  submitButtonText: z.string().min(1, "Button text is required").default("Submit"),
  successMessage: z.string().min(1, "Success message is required").default("Thank you! Your information has been submitted."),
  displayRules: z.object({
    industry: z.array(z.string()).optional(),
  }).optional(),
});

type CreateFormData = z.infer<typeof createFormSchema>;

interface CreateLeadFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateLeadFormDialog({ open, onOpenChange }: CreateLeadFormDialogProps) {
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
      isPublic: false,
      submitButtonText: "Submit",
      successMessage: "Thank you! Your information has been submitted.",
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
        title: "Form created successfully",
        description: `${newForm.name} has been created and is ready for customization.`,
      });
      form.reset();
      setSelectedIndustries([]);
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create form",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Lead Form</DialogTitle>
          <DialogDescription>
            Create a custom lead capture form with industry-specific display rules and custom fields.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Form Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Form Information</h3>
              
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Form Name *</FormLabel>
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
                        placeholder="Lead capture form specifically designed for technology companies..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional description of the form's purpose and target audience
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
                    <FormLabel>URL Slug *</FormLabel>
                    <FormControl>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-muted-foreground">/forms/</span>
                        <Input placeholder="technology-lead-form" {...field} />
                      </div>
                    </FormControl>
                    <FormDescription>
                      URL-friendly identifier (automatically generated from name)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Display Rules */}
            <div className="space-y-4 border-t pt-6">
              <h3 className="text-lg font-semibold">Display Rules</h3>
              <p className="text-sm text-muted-foreground">
                Configure when this form should be visible to users based on industry selection.
              </p>
              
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
                  Leave empty to show for all industries. You can modify this later.
                </p>
              </div>
            </div>

            {/* Form Configuration */}
            <div className="space-y-4 border-t pt-6">
              <h3 className="text-lg font-semibold">Form Configuration</h3>
              
              <FormField
                control={form.control}
                name="submitButtonText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Submit Button Text</FormLabel>
                    <FormControl>
                      <Input placeholder="Submit" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="successMessage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Success Message</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Thank you! Your information has been submitted."
                        rows={2}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Message shown to users after successful form submission
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isPublic"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Public Access</FormLabel>
                      <FormDescription>
                        Allow this form to be accessed via public URL without authentication
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createFormMutation.isPending}>
                {createFormMutation.isPending ? "Creating..." : "Create Form"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}