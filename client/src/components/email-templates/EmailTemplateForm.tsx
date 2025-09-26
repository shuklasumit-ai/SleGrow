import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, X, Code, Eye } from "lucide-react";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import FieldInsertionDropdown from './FieldInsertionDropdown';

// Quill configuration with rich editing features
const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'font': [] }],
    [{ 'align': [] }],
    ['blockquote', 'code-block'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    [{ 'indent': '-1'}, { 'indent': '+1' }],
    ['link', 'image'],
    ['clean']
  ],
};

const quillFormats = [
  'header', 'font', 'size',
  'bold', 'italic', 'underline', 'strike', 'blockquote',
  'list', 'bullet', 'indent',
  'link', 'image', 'color', 'background', 'align', 'code-block'
];

const emailTemplateSchema = z.object({
  name: z.string().min(1, "Template name is required"),
  subject: z.string().min(1, "Subject is required"),
  htmlContent: z.string().min(1, "HTML content is required"),
  textContent: z.string().optional(),
  categoryId: z.number().optional(),
  isPublic: z.boolean().default(false),
  availableFields: z.record(z.array(z.string())).optional(),
});

type EmailTemplateFormData = z.infer<typeof emailTemplateSchema>;

interface EmailTemplateFormProps {
  template?: any;
  categories: any[];
  availableFields?: {
    leads: string[];
    accounts: string[];
    contacts: string[];
  };
  onSuccess: () => void;
}

export default function EmailTemplateForm({ 
  template, 
  categories, 
  availableFields,
  onSuccess 
}: EmailTemplateFormProps) {
  const [activeTab, setActiveTab] = useState("basic");

  const quillRef = useRef<ReactQuill>(null);


  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EmailTemplateFormData>({
    resolver: zodResolver(emailTemplateSchema),
    defaultValues: {
      name: template?.name || "",
      subject: template?.subject || "",
      htmlContent: template?.htmlContent || "",
      textContent: template?.textContent || "",
      categoryId: template?.categoryId || undefined,
      isPublic: template?.isPublic || false,
      availableFields: template?.availableFields || {},
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: EmailTemplateFormData) => 
      apiRequest('/api/email-templates', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/email-templates/stats'] });
      toast({
        title: "Success",
        description: "Email template created successfully.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to create email template.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: EmailTemplateFormData) => 
      apiRequest(`/api/email-templates/${template.id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/email-templates/stats'] });
      toast({
        title: "Success",
        description: "Email template updated successfully.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update email template.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EmailTemplateFormData) => {
    if (template) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleFieldInsert = (fieldPlaceholder: string) => {
    const htmlContent = form.getValues("htmlContent");
    
    if (quillRef.current) {
      const quill = quillRef.current.getEditor();
      const range = quill.getSelection();
      if (range) {
        // Insert at cursor position
        quill.insertText(range.index, fieldPlaceholder);
        quill.setSelection({ index: range.index + fieldPlaceholder.length, length: 0 });
      } else {
        // Append to end if no cursor position
        const length = quill.getLength();
        quill.insertText(length - 1, ' ' + fieldPlaceholder + ' ');
      }
      // Update form value
      form.setValue("htmlContent", quill.root.innerHTML);
    } else {
      // Fallback for code mode or when Quill isn't available
      form.setValue("htmlContent", htmlContent + ' ' + fieldPlaceholder + ' ');
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Template Name</Label>
              <Input
                id="name"
                {...form.register("name")}
                placeholder="Enter template name"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select onValueChange={(value) => form.setValue("categoryId", value ? parseInt(value) : undefined)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject">Email Subject</Label>
            <Input
              id="subject"
              {...form.register("subject")}
              placeholder="Enter email subject"
            />
            {form.formState.errors.subject && (
              <p className="text-sm text-red-500">{form.formState.errors.subject.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isPublic"
              checked={form.watch("isPublic")}
              onCheckedChange={(checked) => form.setValue("isPublic", checked)}
            />
            <Label htmlFor="isPublic">Make this template public (visible to all users)</Label>
          </div>
        </TabsContent>

        <TabsContent value="content" className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>HTML Content</Label>
              <FieldInsertionDropdown 
                availableFields={availableFields}
                onFieldInsert={handleFieldInsert}
              />
            </div>
            <Tabs defaultValue="visual" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="visual">
                  <Eye className="w-4 h-4 mr-2" />
                  Visual Editor
                </TabsTrigger>
                <TabsTrigger value="code">
                  <Code className="w-4 h-4 mr-2" />
                  HTML Code
                </TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>
              
              <TabsContent value="visual" className="mt-4">
                <div className="border rounded-md">
                  <ReactQuill
                    ref={quillRef}
                    theme="snow"
                    value={form.watch("htmlContent")}
                    onChange={(content) => form.setValue("htmlContent", content)}
                    modules={quillModules}
                    formats={quillFormats}
                    style={{ height: '300px' }}
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="code" className="mt-4">
                <Textarea
                  value={form.watch("htmlContent")}
                  onChange={(e) => form.setValue("htmlContent", e.target.value)}
                  placeholder="Enter HTML email content"
                  rows={12}
                  className="font-mono text-sm"
                />
              </TabsContent>
              
              <TabsContent value="preview" className="mt-4">
                <div className="border rounded-md p-4 bg-white min-h-[300px]">
                  {form.watch("htmlContent") ? (
                    <div 
                      dangerouslySetInnerHTML={{ __html: form.watch("htmlContent") }}
                      className="prose max-w-none"
                    />
                  ) : (
                    <p className="text-gray-500 text-center">Enter content to see preview</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
            {form.formState.errors.htmlContent && (
              <p className="text-sm text-red-500">{form.formState.errors.htmlContent.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="textContent">Plain Text Content (Optional)</Label>
            <Textarea
              id="textContent"
              {...form.register("textContent")}
              placeholder="Enter plain text version (optional) - This will be auto-generated from HTML if left empty"
              rows={8}
            />
            <p className="text-xs text-gray-500">
              Plain text version for email clients that don't support HTML. Leave empty to auto-generate from HTML content.
            </p>
          </div>
        </TabsContent>


      </Tabs>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={createMutation.isPending || updateMutation.isPending}
        >
          {createMutation.isPending || updateMutation.isPending ? "Saving..." : (template ? "Update Template" : "Create Template")}
        </Button>
      </div>
    </form>
  );
}