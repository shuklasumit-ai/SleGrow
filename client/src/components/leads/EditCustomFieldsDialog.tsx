import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, X } from "lucide-react";

interface EditCustomFieldsDialogProps {
  leadId: string;
  isOpen: boolean;
  onClose: () => void;
  formStructure?: any;
  currentValues?: Record<string, any>;
}

export function EditCustomFieldsDialog({
  leadId,
  isOpen,
  onClose,
  formStructure,
  currentValues = {}
}: EditCustomFieldsDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Create dynamic form schema based on form structure
  const createFormSchema = () => {
    const schemaFields: Record<string, z.ZodType<any, any, any>> = {};
    
    if (formStructure?.sections) {
      formStructure.sections.forEach((section: any) => {
        section.fields.forEach((field: any) => {
          let fieldSchema: z.ZodType<any, any, any> = z.string();
          
          switch (field.fieldType) {
            case 'number':
              fieldSchema = z.coerce.number().optional();
              break;
            case 'email':
              fieldSchema = z.string().email().optional().or(z.literal(''));
              break;
            case 'boolean':
              fieldSchema = z.boolean().optional();
              break;
            case 'multiselect':
              fieldSchema = z.array(z.string()).optional();
              break;
            default:
              fieldSchema = z.string().optional();
          }
          
          if (field.isRequired) {
            fieldSchema = fieldSchema.refine(val => !!val, {
              message: `${field.label} is required`
            });
          }
          
          schemaFields[field.fieldName] = fieldSchema;
        });
      });
    }
    
    return z.object(schemaFields);
  };

  const formSchema = createFormSchema();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: currentValues,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log('Sending custom fields data:', data);
      
      const response = await fetch(`/api/leads/${leadId}/custom-fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Custom fields updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", leadId] });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update custom fields",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    updateMutation.mutate(data);
  };

  const renderField = (field: any) => {
    switch (field.fieldType) {
      case 'textarea':
        return (
          <FormField
            control={form.control}
            name={field.fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel className="text-xs">{field.label}</FormLabel>
                <FormControl>
                  <Textarea
                    {...formField}
                    placeholder={field.placeholder || ''}
                    className="text-xs min-h-[60px]"
                  />
                </FormControl>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />
        );
      
      case 'dropdown':
        return (
          <FormField
            control={form.control}
            name={field.fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel className="text-xs">{field.label}</FormLabel>
                <Select onValueChange={formField.onChange} value={formField.value || ''}>
                  <FormControl>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder={field.placeholder || 'Select an option'} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {field.validationRules?.options?.map((option: string) => (
                      <SelectItem key={option} value={option} className="text-xs">
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />
        );
      
      case 'multiselect':
        return (
          <FormField
            control={form.control}
            name={field.fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel className="text-xs">{field.label}</FormLabel>
                <div className="space-y-2">
                  {field.validationRules?.options?.map((option: string) => (
                    <div key={option} className="flex items-center space-x-2">
                      <Checkbox
                        checked={(formField.value || []).includes(option)}
                        onCheckedChange={(checked) => {
                          const currentValue = formField.value || [];
                          if (checked) {
                            formField.onChange([...currentValue, option]);
                          } else {
                            formField.onChange(currentValue.filter((val: string) => val !== option));
                          }
                        }}
                      />
                      <span className="text-xs">{option}</span>
                    </div>
                  ))}
                </div>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />
        );
      
      case 'boolean':
        return (
          <FormField
            control={form.control}
            name={field.fieldName}
            render={({ field: formField }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={formField.value || false}
                    onCheckedChange={formField.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-xs">{field.label}</FormLabel>
                </div>
              </FormItem>
            )}
          />
        );
        
      default:
        return (
          <FormField
            control={form.control}
            name={field.fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel className="text-xs">{field.label}</FormLabel>
                <FormControl>
                  <Input
                    type={field.fieldType === 'number' ? 'number' : field.fieldType === 'email' ? 'email' : 'text'}
                    {...formField}
                    placeholder={field.placeholder || ''}
                    className="text-xs"
                  />
                </FormControl>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />
        );
    }
  };

  const renderFormLayout = (fields: any[]) => {
    console.log('Rendering form layout with fields:', fields.map(f => ({ name: f.fieldName, width: f.width })));
    
    const rows: any[][] = [];
    let currentRow: any[] = [];
    
    // Sort fields by sortOrder first
    const sortedFields = [...fields].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    
    // Group fields into rows based on their width
    sortedFields.forEach((field) => {
      console.log(`Processing field ${field.fieldName} with width: ${field.width}`);
      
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
    
    console.log('Generated rows:', rows.map(row => row.map(f => `${f.fieldName}(${f.width})`)));
    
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
            {row.map((field, fieldIndex) => (
              <div 
                key={`${rowIndex}-${fieldIndex}-${field.fieldName}`} 
                className={field.width === 'full' ? 'md:col-span-2' : 'col-span-1'}
              >
                {renderField(field)}
              </div>
            ))}
            {/* If only one half-width field in the row, add empty div to maintain grid */}
            {row.length === 1 && row[0].width === 'half' && (
              <div className="hidden md:block" />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-sm font-medium">Edit Custom Fields</DialogTitle>
          <DialogDescription className="text-xs">
            Update the custom field values for this lead.
          </DialogDescription>
        </DialogHeader>
        
        {formStructure ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {formStructure.sections.map((section: any) => (
                <div key={section.id} className="space-y-4">
                  <h3 className="text-xs font-semibold text-gray-800 border-b pb-2">
                    {section.name}
                  </h3>
                  {renderFormLayout(section.fields)}
                </div>
              ))}
              
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={onClose} className="text-xs">
                  <X className="h-3 w-3 mr-1" />
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                  className="text-xs"
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <Save className="h-3 w-3 mr-1" />
                  )}
                  Save Changes
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <div className="text-center py-8">
            <p className="text-xs text-muted-foreground">No custom fields available to edit.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}