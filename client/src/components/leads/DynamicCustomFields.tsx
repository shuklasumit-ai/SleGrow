import React from "react";
import { useForm, UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { CalendarIcon, Layers, X, Building, User, DollarSign, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface CustomField {
  id: number;
  name: string;
  label: string;
  description?: string;
  fieldType: string;
  isRequired: boolean;
  defaultValue?: string;
  validationRules?: Record<string, any>;
  fieldGroupId?: number;
  fieldGroup?: {
    id: number;
    name: string;
    description?: string;
  };
}

interface DynamicCustomFieldsProps {
  form: UseFormReturn<any>;
}

export function DynamicCustomFields({ form }: DynamicCustomFieldsProps) {
  // Fetch active custom fields for leads
  const { data: customFields = [], isLoading } = useQuery<CustomField[]>({
    queryKey: ["/api/custom-fields"],
    queryFn: async () => {
      const response = await apiRequest("/api/custom-fields");
      return response.filter((field: CustomField) => field.isActive);
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Layers className="h-5 w-5 mr-2" />
            Custom Fields
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <div className="text-sm text-muted-foreground">Loading custom fields...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (customFields.length === 0) {
    return null; // Don't render anything if no custom fields exist
  }

  // Group fields by field group
  const groupedFields = customFields.reduce((groups, field) => {
    const groupName = field.fieldGroup?.name || "Additional Information";
    if (!groups[groupName]) {
      groups[groupName] = [];
    }
    groups[groupName].push(field);
    return groups;
  }, {} as Record<string, CustomField[]>);

  const renderField = (field: CustomField) => {
    const fieldName = `customField_${field.name}`;
    
    switch (field.fieldType) {
      case "text":
      case "email":
      case "phone":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Input
                    type={field.fieldType === "email" ? "email" : field.fieldType === "phone" ? "tel" : "text"}
                    placeholder={field.defaultValue || `Enter ${field.label.toLowerCase()}`}
                    {...formField}
                  />
                </FormControl>
                {field.description && (
                  <FormDescription>{field.description}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case "textarea":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={field.defaultValue || `Enter ${field.label.toLowerCase()}`}
                    rows={3}
                    {...formField}
                  />
                </FormControl>
                {field.description && (
                  <FormDescription>{field.description}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case "number":
      case "currency":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step={field.fieldType === "currency" ? "0.01" : "any"}
                    placeholder={field.defaultValue || "0"}
                    {...formField}
                    onChange={(e) => formField.onChange(parseFloat(e.target.value) || 0)}
                  />
                </FormControl>
                {field.description && (
                  <FormDescription>
                    {field.description}
                    {field.fieldType === "currency" && " (Amount without currency symbol - currency inherited from account)"}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case "date":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !formField.value && "text-muted-foreground"
                        )}
                      >
                        {formField.value ? (
                          format(formField.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formField.value}
                      onSelect={formField.onChange}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {field.description && (
                  <FormDescription>{field.description}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case "boolean":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">
                    {field.label}
                    {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                  </FormLabel>
                  {field.description && (
                    <FormDescription>{field.description}</FormDescription>
                  )}
                </div>
                <FormControl>
                  <Switch
                    checked={formField.value}
                    onCheckedChange={formField.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        );

      case "dropdown":
        const dropdownOptions = field.validationRules?.options || [];
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </FormLabel>
                <Select onValueChange={formField.onChange} value={formField.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {dropdownOptions.map((option: string, index: number) => (
                      <SelectItem key={index} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {field.description && (
                  <FormDescription>{field.description}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case "multiselect":
        const multiselectOptions = field.validationRules?.options || [];
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={fieldName}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>
                  {field.label}
                  {field.isRequired && <span className="text-red-500 ml-1">*</span>}
                </FormLabel>
                <div className="space-y-2">
                  {multiselectOptions.map((option: string, index: number) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${fieldName}_${index}`}
                        checked={(formField.value || []).includes(option)}
                        onCheckedChange={(checked) => {
                          const currentValue = formField.value || [];
                          if (checked) {
                            formField.onChange([...currentValue, option]);
                          } else {
                            formField.onChange(currentValue.filter((v: string) => v !== option));
                          }
                        }}
                      />
                      <label htmlFor={`${fieldName}_${index}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        {option}
                      </label>
                    </div>
                  ))}
                </div>
                {/* Show selected values as badges */}
                {formField.value && formField.value.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {formField.value.map((value: string, index: number) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {value}
                        <button
                          type="button"
                          className="ml-1 hover:bg-secondary-foreground/20 rounded-full"
                          onClick={() => {
                            const newValue = formField.value.filter((v: string) => v !== value);
                            formField.onChange(newValue);
                          }}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                {field.description && (
                  <FormDescription>{field.description}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      default:
        return null;
    }
  };

  // Define proper section icons
  const getSectionIcon = (groupName: string) => {
    switch (groupName) {
      case "Business Information":
        return <Building className="h-5 w-5 mr-2" />;
      case "Contact Preferences":
        return <User className="h-5 w-5 mr-2" />;
      case "Sales Information":
        return <DollarSign className="h-5 w-5 mr-2" />;
      case "Communication Preferences":
        return <MessageSquare className="h-5 w-5 mr-2" />;
      default:
        return <Layers className="h-5 w-5 mr-2" />;
    }
  };

  // Sort groups in logical order
  const groupOrder = ["Business Information", "Contact Preferences", "Sales Information", "Communication Preferences"];
  const sortedGroups = Object.entries(groupedFields).sort(([a], [b]) => {
    const aIndex = groupOrder.indexOf(a);
    const bIndex = groupOrder.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  return (
    <>
      {sortedGroups.map(([groupName, fields]) => (
        <Card key={groupName}>
          <CardHeader>
            <CardTitle className="flex items-center">
              {getSectionIcon(groupName)}
              {groupName}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {fields.map(renderField)}
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}