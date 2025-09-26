import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { apiRequest } from "@/lib/queryClient";
import type { FieldGroup, GlobalList, AccountType, AccountStage, Industry, Currency } from "@shared/schema";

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

const createFieldSchema = z.object({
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

type CreateFieldFormData = z.infer<typeof createFieldSchema>;

interface CreateFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: FieldGroup[];
}

export function CreateFieldDialog({ open, onOpenChange, groups }: CreateFieldDialogProps) {
  const [dropdownOptions, setDropdownOptions] = useState<string[]>([]);
  const [dropdownDataSource, setDropdownDataSource] = useState<"manual" | "global-list" | "master-data">("manual");
  const [selectedGlobalList, setSelectedGlobalList] = useState<number | null>(null);
  const [selectedMasterData, setSelectedMasterData] = useState<string>("");
  const queryClient = useQueryClient();

  // Fetch Global Lists
  const { data: globalLists = [] } = useQuery<GlobalList[]>({
    queryKey: ["/api/global-lists"],
    enabled: dropdownDataSource === "global-list"
  });

  // Fetch Master Data options
  const { data: accountTypes = [] } = useQuery<AccountType[]>({
    queryKey: ["/api/account-types"],
    enabled: dropdownDataSource === "master-data"
  });

  const { data: accountStages = [] } = useQuery<AccountStage[]>({
    queryKey: ["/api/account-stages"],
    enabled: dropdownDataSource === "master-data"
  });

  const { data: industries = [] } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
    enabled: dropdownDataSource === "master-data"
  });

  const { data: currencies = [] } = useQuery<Currency[]>({
    queryKey: ["/api/currencies"],
    enabled: dropdownDataSource === "master-data"
  });

  const form = useForm<CreateFieldFormData>({
    resolver: zodResolver(createFieldSchema),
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

  const createFieldMutation = useMutation({
    mutationFn: async (data: CreateFieldFormData) => {
      // Add dropdown configuration to validation rules if it's a dropdown/multiselect
      const finalData = { ...data };
      if (data.fieldType === "dropdown" || data.fieldType === "multiselect") {
        finalData.validationRules = {
          dataSource: dropdownDataSource,
          options: dropdownDataSource === "manual" ? dropdownOptions : undefined,
          globalListId: dropdownDataSource === "global-list" ? selectedGlobalList : undefined,
          masterDataType: dropdownDataSource === "master-data" ? selectedMasterData : undefined,
        };
      }
      
      return await apiRequest("/api/custom-fields", {
        method: "POST",
        body: JSON.stringify(finalData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-fields"] });
      form.reset();
      setDropdownOptions([]);
      setDropdownDataSource("manual");
      setSelectedGlobalList(null);
      setSelectedMasterData("");
      onOpenChange(false);
    },
  });

  const watchedFieldType = form.watch("fieldType");
  const watchedLabel = form.watch("label");

  // Auto-generate field name from label
  const generateFieldName = (label: string) => {
    return label
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .replace(/^[0-9]/, 'field_$&');
  };

  const handleLabelChange = (label: string) => {
    if (!form.getValues("name") || form.getValues("name") === generateFieldName(form.getValues("label"))) {
      form.setValue("name", generateFieldName(label));
    }
  };

  const handleSubmit = (data: CreateFieldFormData) => {
    createFieldMutation.mutate(data);
  };

  const addDropdownOption = () => {
    const input = document.getElementById('dropdown-option') as HTMLInputElement;
    const value = input?.value.trim();
    if (value && !dropdownOptions.includes(value)) {
      setDropdownOptions([...dropdownOptions, value]);
      input.value = '';
    }
  };

  const removeDropdownOption = (option: string) => {
    setDropdownOptions(dropdownOptions.filter(o => o !== option));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Custom Field</DialogTitle>
          <DialogDescription>
            Add a new custom field to capture specific lead information.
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
                      <Input
                        placeholder="Company Size"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleLabelChange(e.target.value);
                        }}
                      />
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
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                    <Select onValueChange={(value) => field.onChange(value === "none" ? undefined : parseInt(value))}>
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
              <div className="space-y-4">
                <div>
                  <FormLabel className="text-base font-medium">Data Source</FormLabel>
                  <p className="text-sm text-muted-foreground mb-3">
                    Choose where dropdown options should come from
                  </p>
                  
                  <RadioGroup
                    value={dropdownDataSource}
                    onValueChange={(value: "manual" | "global-list" | "master-data") => {
                      setDropdownDataSource(value);
                      setSelectedGlobalList(null);
                      setSelectedMasterData("");
                    }}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="manual" id="manual" />
                      <Label htmlFor="manual" className="font-medium">Manual Entry</Label>
                      <span className="text-sm text-muted-foreground">- Add options manually</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="global-list" id="global-list" />
                      <Label htmlFor="global-list" className="font-medium">Global Lists</Label>
                      <span className="text-sm text-muted-foreground">- Use predefined lists</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="master-data" id="master-data" />
                      <Label htmlFor="master-data" className="font-medium">Master Data</Label>
                      <span className="text-sm text-muted-foreground">- Use system master data</span>
                    </div>
                  </RadioGroup>
                </div>

                {/* Manual Entry Options */}
                {dropdownDataSource === "manual" && (
                  <div className="space-y-3">
                    <FormLabel>Manual Options</FormLabel>
                    <div className="flex gap-2">
                      <Input
                        id="dropdown-option"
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

                {/* Global List Selection */}
                {dropdownDataSource === "global-list" && (
                  <div className="space-y-3">
                    <FormLabel>Select Global List</FormLabel>
                    <Select 
                      value={selectedGlobalList?.toString() || ""} 
                      onValueChange={(value) => setSelectedGlobalList(parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a global list..." />
                      </SelectTrigger>
                      <SelectContent>
                        {globalLists.map((list) => (
                          <SelectItem key={list.id} value={list.id.toString()}>
                            <div>
                              <div className="font-medium">{list.name}</div>
                              {list.description && (
                                <div className="text-xs text-muted-foreground">{list.description}</div>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedGlobalList && (
                      <p className="text-sm text-muted-foreground">
                        Options will be automatically loaded from the selected global list
                      </p>
                    )}
                  </div>
                )}

                {/* Master Data Selection */}
                {dropdownDataSource === "master-data" && (
                  <div className="space-y-3">
                    <FormLabel>Select Master Data Type</FormLabel>
                    <Select 
                      value={selectedMasterData} 
                      onValueChange={setSelectedMasterData}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose master data type..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="account-types">
                          <div>
                            <div className="font-medium">Account Types</div>
                            <div className="text-xs text-muted-foreground">Customer, Prospect, Partner, Vendor</div>
                          </div>
                        </SelectItem>
                        <SelectItem value="account-stages">
                          <div>
                            <div className="font-medium">Account Stages</div>
                            <div className="text-xs text-muted-foreground">Lead, Prospect, Opportunity, Customer</div>
                          </div>
                        </SelectItem>
                        <SelectItem value="industries">
                          <div>
                            <div className="font-medium">Industries</div>
                            <div className="text-xs text-muted-foreground">Technology, Healthcare, Finance, etc.</div>
                          </div>
                        </SelectItem>
                        <SelectItem value="currencies">
                          <div>
                            <div className="font-medium">Currencies</div>
                            <div className="text-xs text-muted-foreground">USD, EUR, GBP, INR, etc.</div>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {selectedMasterData && (
                      <p className="text-sm text-muted-foreground">
                        Options will be automatically loaded from {selectedMasterData.replace('-', ' ')} master data
                      </p>
                    )}
                  </div>
                )}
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
              <Button type="submit" disabled={createFieldMutation.isPending}>
                {createFieldMutation.isPending ? "Creating..." : "Create Field"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}