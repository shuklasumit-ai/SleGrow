import React, { useEffect } from "react";
import { useForm, UseFormReturn, Controller } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface FormField {
  id: number;
  fieldDefinitionId: number;
  isRequired: boolean;
  placeholder?: string;
  helpText?: string;
  width: 'half' | 'full';
  sortOrder: number;
  fieldName: string;
  label: string;
  fieldType: string;
  defaultValue?: string;
  validationRules?: any;
}

interface FormSection {
  id: number;
  name: string;
  sortOrder: number;
  fields: FormField[];
}

interface FormTemplateRendererProps {
  formId: number;
  form: UseFormReturn<any>;
  initialData?: any;
  onDataChange?: (data: any) => void;
}

// Component to handle dropdown fields with dynamic options from Global Lists
function DropdownField({ field, fieldKey, form }: { field: FormField; fieldKey: string; form: UseFormReturn }) {
  // Fetch global list items if dataSource is "global-list"
  const { data: globalListItems = [] } = useQuery({
    queryKey: ["/api/global-lists", field.validationRules?.globalListId, "items"],
    queryFn: () => field.validationRules?.dataSource === "global-list" && field.validationRules?.globalListId 
      ? apiRequest(`/api/global-lists/${field.validationRules.globalListId}/items`)
      : Promise.resolve([]),
    enabled: field.validationRules?.dataSource === "global-list" && !!field.validationRules?.globalListId,
  });

  // Determine dropdown options based on data source
  const getDropdownOptions = () => {
    const validationRules = field.validationRules || {};
    
    if (validationRules.dataSource === "global-list" && globalListItems.length > 0) {
      return globalListItems.map((item: any) => item.value || item.name).filter(Boolean);
    } else if (validationRules.dataSource === "manual" && validationRules.options) {
      return validationRules.options;
    } else if (validationRules.options) {
      // Fallback to options if no dataSource specified (backward compatibility)
      return validationRules.options;
    }
    
    return [];
  };

  const dropdownOptions = getDropdownOptions();

  return (
    <Controller
      control={form.control}
      name={fieldKey}
      render={({ field: formField, fieldState }) => (
        <div className="space-y-2">
          <Label htmlFor={fieldKey}>
            {field.label}
            {field.isRequired && <span className="text-red-500 ml-1">*</span>}
          </Label>
          <Select onValueChange={formField.onChange} value={formField.value}>
            <SelectTrigger>
              <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
            </SelectTrigger>
            <SelectContent>
              {dropdownOptions.map((option: string, index: number) => (
                <SelectItem key={index} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {field.helpText && (
            <p className="text-xs text-muted-foreground">{field.helpText}</p>
          )}
          {fieldState.error && (
            <p className="text-xs text-red-500">{fieldState.error.message}</p>
          )}
        </div>
      )}
    />
  );
}

// Component to handle multiselect fields with dynamic options from Global Lists
function MultiselectField({ field, fieldKey, form }: { field: FormField; fieldKey: string; form: UseFormReturn }) {
  // Fetch global list items if dataSource is "global-list"
  const { data: globalListItems = [] } = useQuery({
    queryKey: ["/api/global-lists", field.validationRules?.globalListId, "items"],
    queryFn: () => field.validationRules?.dataSource === "global-list" && field.validationRules?.globalListId 
      ? apiRequest(`/api/global-lists/${field.validationRules.globalListId}/items`)
      : Promise.resolve([]),
    enabled: field.validationRules?.dataSource === "global-list" && !!field.validationRules?.globalListId,
  });

  // Determine dropdown options based on data source
  const getMultiselectOptions = () => {
    const validationRules = field.validationRules || {};
    
    if (validationRules.dataSource === "global-list" && globalListItems.length > 0) {
      return globalListItems.map((item: any) => item.value || item.name).filter(Boolean);
    } else if (validationRules.dataSource === "manual" && validationRules.options) {
      return validationRules.options;
    } else if (validationRules.options) {
      // Fallback to options if no dataSource specified (backward compatibility)
      return validationRules.options;
    }
    
    return [];
  };

  const multiselectOptions = getMultiselectOptions();

  return (
    <Controller
      control={form.control}
      name={fieldKey}
      render={({ field: formField, fieldState }) => {
        const selectedValues = Array.isArray(formField.value) ? formField.value : [];
        
        const toggleOption = (option: string) => {
          const newValues = selectedValues.includes(option)
            ? selectedValues.filter(v => v !== option)
            : [...selectedValues, option];
          formField.onChange(newValues);
        };

        const removeOption = (option: string) => {
          const newValues = selectedValues.filter(v => v !== option);
          formField.onChange(newValues);
        };

        return (
          <div className="space-y-2">
            <Label htmlFor={fieldKey}>
              {field.label}
              {field.isRequired && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <div className="space-y-2">
              {selectedValues.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selectedValues.map((value: string) => (
                    <Badge
                      key={value}
                      variant="secondary"
                      className="flex items-center gap-1"
                    >
                      {value}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                        onClick={() => removeOption(value)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                {multiselectOptions.map((option: string, index: number) => (
                  <div key={index} className="flex items-center space-x-2">
                    <Checkbox
                      id={`${fieldKey}_${index}`}
                      checked={selectedValues.includes(option)}
                      onCheckedChange={() => toggleOption(option)}
                    />
                    <label
                      htmlFor={`${fieldKey}_${index}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {option}
                    </label>
                  </div>
                ))}
              </div>
            </div>
            {field.helpText && (
              <p className="text-xs text-muted-foreground">{field.helpText}</p>
            )}
            {fieldState.error && (
              <p className="text-xs text-red-500">{fieldState.error.message}</p>
            )}
          </div>
        );
      }}
    />
  );
}

export function FormTemplateRenderer({ formId, form, initialData, onDataChange }: FormTemplateRendererProps) {
  // Fetch form template structure
  const { data: formStructure, isLoading } = useQuery({
    queryKey: ["/api/lead-forms/structure", formId],
    queryFn: async () => {
      const response = await apiRequest(`/api/lead-forms/${formId}/structure`);
      return response;
    },
    enabled: !!formId,
  });

  // Populate form with initial data when available
  useEffect(() => {
    if (initialData && formStructure?.sections) {
      // Transform initialData to match field structure
      const formData: any = {};
      
      formStructure.sections.forEach((section: FormSection) => {
        section.fields.forEach((field: FormField) => {
          const fieldKey = `custom_${field.fieldName}`;
          if (initialData[field.fieldName] !== undefined) {
            formData[fieldKey] = initialData[field.fieldName];
          }
        });
      });
      
      if (Object.keys(formData).length > 0) {
        form.reset(formData);
      }
    }
  }, [initialData, formStructure, form]);

  // Watch form values and call onDataChange when they change
  const watchedValues = form.watch();
  useEffect(() => {
    if (onDataChange) {
      onDataChange(watchedValues);
    }
  }, [watchedValues, onDataChange]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <span className="ml-2 text-muted-foreground">Loading form fields...</span>
      </div>
    );
  }

  if (!formStructure || !formStructure.sections) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        No form fields configured for this template.
      </div>
    );
  }

  const renderField = (field: FormField) => {
    const fieldKey = `custom_${field.fieldName}`;

    switch (field.fieldType) {
      case 'text':
      case 'email':
      case 'phone':
        return (
          <Controller
            key={field.id}
            control={form.control}
            name={fieldKey}
            render={({ field: formField, fieldState }) => (
              <div className="space-y-2">
                <Label htmlFor={fieldKey}>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </Label>
                <Input
                  id={fieldKey}
                  {...formField}
                  type={field.fieldType === 'email' ? 'email' : field.fieldType === 'phone' ? 'tel' : 'text'}
                  placeholder={field.placeholder}
                />
                {field.helpText && (
                  <p className="text-xs text-muted-foreground">{field.helpText}</p>
                )}
                {fieldState.error && (
                  <p className="text-xs text-red-500">{fieldState.error.message}</p>
                )}
              </div>
            )}
          />
        );

      case 'textarea':
        return (
          <Controller
            key={field.id}
            control={form.control}
            name={fieldKey}
            render={({ field: formField, fieldState }) => (
              <div className="space-y-2">
                <Label htmlFor={fieldKey}>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </Label>
                <Textarea
                  id={fieldKey}
                  {...formField}
                  placeholder={field.placeholder}
                  rows={3}
                />
                {field.helpText && (
                  <p className="text-xs text-muted-foreground">{field.helpText}</p>
                )}
                {fieldState.error && (
                  <p className="text-xs text-red-500">{fieldState.error.message}</p>
                )}
              </div>
            )}
          />
        );

      case 'number':
        return (
          <Controller
            key={field.id}
            control={form.control}
            name={fieldKey}
            render={({ field: formField, fieldState }) => (
              <div className="space-y-2">
                <Label htmlFor={fieldKey}>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </Label>
                <Input
                  id={fieldKey}
                  {...formField}
                  type="number"
                  placeholder={field.placeholder}
                  onChange={(e) => formField.onChange(parseFloat(e.target.value) || '')}
                />
                {field.helpText && (
                  <p className="text-xs text-muted-foreground">{field.helpText}</p>
                )}
                {fieldState.error && (
                  <p className="text-xs text-red-500">{fieldState.error.message}</p>
                )}
              </div>
            )}
          />
        );

      case 'dropdown':
        return (
          <DropdownField
            key={field.id}
            field={field}
            fieldKey={fieldKey}
            form={form}
          />
        );

      case 'multiselect':
        return (
          <MultiselectField
            key={field.id}
            field={field}
            fieldKey={fieldKey}
            form={form}
          />
        );

      default:
        return (
          <div key={field.id} className="text-muted-foreground text-sm">
            Unsupported field type: {field.fieldType}
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {formStructure.sections.map((section: FormSection) => (
        <div key={section.id} className="space-y-4">
          {section.name && section.name !== 'Section Name' && (
            <h5 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              {section.name}
            </h5>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section.fields.map((field) => (
              <div
                key={field.id}
                className={field.width === 'full' ? 'md:col-span-2' : 'md:col-span-1'}
              >
                {renderField(field)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}