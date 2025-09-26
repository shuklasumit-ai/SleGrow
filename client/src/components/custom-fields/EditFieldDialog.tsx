import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import type { FieldGroup, CustomFieldDefinition } from "@shared/schema";

const fieldTypes = [
  { value: "text", label: "Text", description: "Single line text input" },
  { value: "textarea", label: "Textarea", description: "Multi-line text input" },
  { value: "email", label: "Email", description: "Email address with validation" },
  { value: "phone", label: "Phone", description: "Phone number input" },
  { value: "number", label: "Number", description: "Numeric input" },
  { value: "currency", label: "Currency", description: "Money amount input" },
  { value: "date", label: "Date", description: "Date picker" },
  { value: "boolean", label: "Boolean", description: "True/false checkbox" },
  { value: "dropdown", label: "Dropdown", description: "Single selection from list" },
  { value: "multiselect", label: "Multi-select", description: "Multiple selections from list" },
];

const editFieldSchema = z.object({
  name: z.string().min(1, "Field name is required").max(100).regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "Field name must be alphanumeric with underscores"),
  label: z.string().min(1, "Label is required").max(200),
  description: z.string().optional(),
  fieldType: z.enum(["text", "textarea", "email", "phone", "number", "currency", "date", "boolean", "dropdown", "multiselect"]),
  isRequired: z.boolean().default(false),
  isSearchable: z.boolean().default(true),
  isFilterable: z.boolean().default(true),
  fieldGroupId: z.number().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  defaultValue: z.string().optional(),
  validationRules: z.record(z.any()).optional(),
});

type EditFieldFormData = z.infer<typeof editFieldSchema>;

interface EditFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  field: CustomFieldDefinition | null;
  groups: FieldGroup[];
}

export function EditFieldDialog({ open, onOpenChange, field, groups }: EditFieldDialogProps) {
  const [dropdownOptions, setDropdownOptions] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const form = useForm<EditFieldFormData>({
    resolver: zodResolver(editFieldSchema),
    defaultValues: {
      name: "",
      label: "",
      description: "",
      fieldType: "text",
      isRequired: false,
      isSearchable: true,
      isFilterable: true,
      sortOrder: 0,
      defaultValue: "",
    },
  });

  // Initialize form with field data when field changes
  useEffect(() => {
    if (field && open) {
      form.reset({
        name: field.name,
        label: field.label,
        description: field.description || "",
        fieldType: field.fieldType as any,
        isRequired: field.isRequired,
        isSearchable: field.isSearchable,
        isFilterable: field.isFilterable,
        fieldGroupId: field.fieldGroupId || undefined,
        sortOrder: field.sortOrder,
        defaultValue: field.defaultValue || "",
      });

      // Set dropdown options if they exist
      if (field.validationRules && typeof field.validationRules === 'object' && 'options' in field.validationRules) {
        setDropdownOptions((field.validationRules as any).options || []);
      } else {
        setDropdownOptions([]);
      }
    }
  }, [field, open, form]);

  const editFieldMutation = useMutation({
    mutationFn: async (data: EditFieldFormData) => {
      if (!field) throw new Error("No field to edit");
      
      // Add dropdown options to validation rules if it's a dropdown/multiselect
      const finalData = { ...data };
      if ((data.fieldType === "dropdown" || data.fieldType === "multiselect") && dropdownOptions.length > 0) {
        finalData.validationRules = { options: dropdownOptions };
      }
      
      return await apiRequest(`/api/custom-fields/${field.id}`, {
        method: "PUT",
        body: JSON.stringify(finalData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-fields"] });
      onOpenChange(false);
    },
  });

  const watchedFieldType = form.watch("fieldType");

  const handleSubmit = (data: EditFieldFormData) => {
    editFieldMutation.mutate(data);
  };

  const addDropdownOption = () => {
    const input = document.getElementById('edit-dropdown-option') as HTMLInputElement;
    const value = input?.value.trim();
    if (value && !dropdownOptions.includes(value)) {
      setDropdownOptions([...dropdownOptions, value]);
      input.value = '';
    }
  };

  const removeDropdownOption = (option: string) => {
    setDropdownOptions(dropdownOptions.filter(o => o !== option));
  };

  if (!field) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Custom Field</DialogTitle>
          <DialogDescription>
            Update the custom field configuration.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Basic Information */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Label *</FormLabel>
                    <FormControl>
                      <Input placeholder="Company Size" {...field} />
                    </FormControl>
                    <FormDescription>
                      Label shown to users in forms
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Field Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="company_size" {...field} />
                    </FormControl>
                    <FormDescription>
                      Internal identifier (no spaces)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Select the company size range..." 
                      {...field} 
                      rows={2}
                    />
                  </FormControl>
                  <FormDescription>
                    Help text shown to users (optional)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Field Type and Configuration */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fieldType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Field Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select field type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {fieldTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <div>
                              <div className="font-medium">{type.label}</div>
                              <div className="text-xs text-gray-500">{type.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fieldGroupId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Field Group</FormLabel>
                    <Select onValueChange={(value) => field.onChange(value === "none" ? undefined : parseInt(value))} value={field.value?.toString() || "none"}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select group (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No Group</SelectItem>
                        {groups.map((group) => (
                          <SelectItem key={group.id} value={group.id.toString()}>
                            {group.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Dropdown/Multiselect Options */}
            {(watchedFieldType === "dropdown" || watchedFieldType === "multiselect") && (
              <div className="space-y-3">
                <FormLabel>Options</FormLabel>
                <div className="flex gap-2">
                  <Input
                    id="edit-dropdown-option"
                    placeholder="Enter option..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addDropdownOption();
                      }
                    }}
                  />
                  <Button type="button" onClick={addDropdownOption} variant="outline">
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {dropdownOptions.map((option) => (
                    <Badge 
                      key={option} 
                      variant="secondary" 
                      className="cursor-pointer"
                      onClick={() => removeDropdownOption(option)}
                    >
                      {option} ×
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Field Settings */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="defaultValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default Value</FormLabel>
                    <FormControl>
                      <Input placeholder="Optional default value" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sortOrder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sort Order</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="0" 
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Order in forms (lower numbers first)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Field Flags */}
            <div className="space-y-3">
              <FormField
                control={form.control}
                name="isRequired"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Required Field</FormLabel>
                      <FormDescription>
                        Users must fill this field to submit the form
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isSearchable"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Searchable</FormLabel>
                      <FormDescription>
                        Include this field in search functionality
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isFilterable"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Filterable</FormLabel>
                      <FormDescription>
                        Allow filtering leads by this field
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={editFieldMutation.isPending}>
                {editFieldMutation.isPending ? "Updating..." : "Update Field"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}