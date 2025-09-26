import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Plus, Settings, Eye, MoreVertical, GripVertical, DragHandleDots2Icon } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { GlobalList, GlobalListItem, AccountType, AccountStage, Industry, Currency } from "@shared/schema";

interface CustomLeadForm {
  id: number;
  name: string;
  description?: string;
  slug: string;
  displayRules?: any;
  isPublic: boolean;
  isActive: boolean;
  submitButtonText: string;
  successMessage: string;
  createdAt: string;
}

interface FormSection {
  id: number;
  formId: number;
  name: string;
  description?: string;
  sortOrder: number;
  isCollapsible: boolean;
  isCollapsedByDefault: boolean;
}

interface FormField {
  id: number;
  formId: number;
  sectionId?: number;
  fieldDefinitionId?: number;
  fieldGroupId?: number;
  isRequired: boolean;
  isVisible: boolean;
  placeholder?: string;
  helpText?: string;
  sortOrder: number;
  width: string;
}

const addSectionSchema = z.object({
  name: z.string().min(1, "Section name is required").max(100),
  description: z.string().optional(),
  isCollapsible: z.boolean().default(false),
  isCollapsedByDefault: z.boolean().default(false),
});

const addFieldSchema = z.object({
  fieldDefinitionId: z.number().optional(),
  fieldGroupId: z.number().optional(),
  isRequired: z.boolean().default(false),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  width: z.enum(["full", "half", "third"]).default("full"),
  formValidationRules: z.record(z.any()).optional(),
  validations: z.object({
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    customMessage: z.string().optional(),
  }).optional(),
});

type AddSectionData = z.infer<typeof addSectionSchema>;
type AddFieldData = z.infer<typeof addFieldSchema>;

// Preview component for dropdown fields in form preview
interface PreviewDropdownFieldProps {
  field: FormField;
  fieldDef: any;
  globalLists: GlobalList[];
  accountTypes: AccountType[];
  accountStages: AccountStage[];
  industries: Industry[];
  currencies: Currency[];
}

function PreviewDropdownField({ 
  field, 
  fieldDef, 
  globalLists, 
  accountTypes, 
  accountStages, 
  industries, 
  currencies 
}: PreviewDropdownFieldProps) {
  const [options, setOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOptions = async () => {
      setLoading(true);
      try {
        // Parse form validation rules to get data source configuration
        const validationRules = field.formValidationRules || {};
        const dataSource = validationRules.dataSource;
        
        if (dataSource === "global-list" && validationRules.globalListId) {
          // Load options from Global List
          const listId = parseInt(validationRules.globalListId);
          const response = await apiRequest(`/api/global-lists/${listId}/items`);
          setOptions(response.map((item: any) => ({
            value: item.value || item.name || item.displayName,
            label: item.displayName || item.name
          })));
        } else if (dataSource === "master-data" && validationRules.masterDataType) {
          // Load options from Master Data
          const masterDataType = validationRules.masterDataType;
          let masterData: any[] = [];
          
          switch (masterDataType) {
            case "account-types":
              masterData = accountTypes;
              break;
            case "account-stages":
              masterData = accountStages;
              break;
            case "industries":
              masterData = industries;
              break;
            case "currencies":
              masterData = currencies;
              break;
          }
          
          setOptions(masterData.map((item: any) => ({
            value: item.code || item.id?.toString() || item.name,
            label: item.name || item.label
          })));
        } else if (dataSource === "manual" && validationRules.options) {
          // Load manual options
          const manualOptions = validationRules.options;
          setOptions(manualOptions.map((option: string) => ({
            value: option,
            label: option
          })));
        } else {
          // Fallback - show placeholder
          setOptions([
            { value: "option1", label: "Sample Option 1" },
            { value: "option2", label: "Sample Option 2" },
            { value: "option3", label: "Sample Option 3" }
          ]);
        }
      } catch (error) {
        console.error("Error loading dropdown options:", error);
        setOptions([
          { value: "error", label: "Error loading options" }
        ]);
      } finally {
        setLoading(false);
      }
    };

    loadOptions();
  }, [field, fieldDef, globalLists, accountTypes, accountStages, industries, currencies]);

  if (loading) {
    return (
      <Select disabled>
        <SelectTrigger>
          <SelectValue placeholder="Loading options..." />
        </SelectTrigger>
      </Select>
    );
  }

  // Check if this is a multiselect field
  const isMultiselect = fieldDef?.fieldType === 'multiselect';

  if (isMultiselect) {
    // Render multiselect as checkboxes
    return (
      <div className="space-y-2">
        <div className="text-sm text-muted-foreground mb-2">Multiple selections allowed:</div>
        <div className="grid grid-cols-2 gap-2">
          {options.map((option, index) => (
            <div key={option.value || `option-${index}`} className="flex items-center space-x-2">
              <Checkbox 
                id={`preview-${field.id}-${index}`}
                disabled 
              />
              <label
                htmlFor={`preview-${field.id}-${index}`}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {option.label}
              </label>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Regular dropdown
  return (
    <Select>
      <SelectTrigger>
        <SelectValue placeholder={field.placeholder || "Select option"} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option, index) => (
          <SelectItem 
            key={option.value || `option-${index}`} 
            value={option.value || `fallback-${index}`}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function EditLeadForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAddSectionDialog, setShowAddSectionDialog] = useState(false);
  const [showEditSectionDialog, setShowEditSectionDialog] = useState(false);
  const [showAddFieldSheet, setShowAddFieldSheet] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [addingFieldToSection, setAddingFieldToSection] = useState<number | null>(null);
  const [editingField, setEditingField] = useState<any>(null);
  const [draggedField, setDraggedField] = useState<any>(null);
  const [draggedFromLibrary, setDraggedFromLibrary] = useState<any>(null);
  
  // Dropdown field configuration state
  const [fieldDropdownDataSource, setFieldDropdownDataSource] = useState<"manual" | "global-list" | "master-data">("manual");
  const [selectedFieldGlobalList, setSelectedFieldGlobalList] = useState<number | null>(null);
  const [selectedFieldMasterData, setSelectedFieldMasterData] = useState<string>("");
  const [fieldDropdownOptions, setFieldDropdownOptions] = useState<string[]>([]);

  // Add section form - moved to top to follow Rules of Hooks
  const addSectionForm = useForm<AddSectionData>({
    resolver: zodResolver(addSectionSchema),
    defaultValues: {
      name: "",
      description: "",
      isCollapsible: false,
      isCollapsedByDefault: false,
    },
  });

  // Edit section form
  const editSectionForm = useForm<AddSectionData>({
    resolver: zodResolver(addSectionSchema),
    defaultValues: {
      name: "",
      description: "",
      isCollapsible: false,
      isCollapsedByDefault: false,
    },
  });

  // Add field form
  const addFieldForm = useForm<AddFieldData>({
    resolver: zodResolver(addFieldSchema),
    defaultValues: {
      fieldDefinitionId: undefined,
      fieldGroupId: undefined,
      isRequired: false,
      placeholder: "",
      helpText: "",
      width: "full",
      formValidationRules: {},
      validations: {
        minLength: undefined,
        maxLength: undefined,
        pattern: "",
        min: undefined,
        max: undefined,
        customMessage: "",
      },
    },
  });

  // Fetch form details
  const { data: form, isLoading: formLoading } = useQuery<CustomLeadForm>({
    queryKey: [`/api/lead-forms/${id}`],
    queryFn: () => apiRequest(`/api/lead-forms/${id}`),
    enabled: !!id,
  });

  // Fetch form sections
  const { data: sections = [], isLoading: sectionsLoading } = useQuery<FormSection[]>({
    queryKey: [`/api/lead-forms/${id}/sections`],
    queryFn: () => apiRequest(`/api/lead-forms/${id}/sections`),
    enabled: !!id,
  });

  // Fetch form fields
  const { data: fields = [], isLoading: fieldsLoading } = useQuery<FormField[]>({
    queryKey: [`/api/lead-forms/${id}/fields`],
    queryFn: () => apiRequest(`/api/lead-forms/${id}/fields`),
    enabled: !!id,
  });

  // Fetch custom field definitions for adding fields
  const { data: fieldDefinitions = [] } = useQuery({
    queryKey: ["/api/custom-fields"],
    queryFn: () => apiRequest("/api/custom-fields"),
  });

  // Fetch field groups
  const { data: fieldGroups = [] } = useQuery({
    queryKey: ["/api/field-groups"],
    queryFn: () => apiRequest("/api/field-groups"),
  });

  // Fetch Global Lists for dropdown configuration
  const { data: globalLists = [] } = useQuery<GlobalList[]>({
    queryKey: ["/api/global-lists"],
    enabled: fieldDropdownDataSource === "global-list"
  });

  // Fetch Master Data options for dropdown configuration
  const { data: accountTypes = [] } = useQuery<AccountType[]>({
    queryKey: ["/api/account-types"],
    enabled: fieldDropdownDataSource === "master-data"
  });

  const { data: accountStages = [] } = useQuery<AccountStage[]>({
    queryKey: ["/api/account-stages"],
    enabled: fieldDropdownDataSource === "master-data"
  });

  const { data: industries = [] } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
    enabled: fieldDropdownDataSource === "master-data"
  });

  const { data: currencies = [] } = useQuery<Currency[]>({
    queryKey: ["/api/currencies"],
    enabled: fieldDropdownDataSource === "master-data"
  });

  // ALL MUTATIONS - Moved to top level to fix hooks order
  // Add section mutation
  const addSectionMutation = useMutation({
    mutationFn: async (data: AddSectionData) => {
      const sectionData = {
        ...data,
        formId: parseInt(id!),
        sortOrder: sections.length, // Add at the end
      };
      return await apiRequest(`/api/lead-forms/${id}/sections`, {
        method: "POST",
        body: JSON.stringify(sectionData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/sections`] });
      setShowAddSectionDialog(false);
      addSectionForm.reset();
      toast({
        title: "Section added",
        description: "New section has been added to your template.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to add section",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Edit section mutation
  const editSectionMutation = useMutation({
    mutationFn: async (data: AddSectionData & { id: number }) => {
      const { id: sectionId, ...sectionData } = data;
      return await apiRequest(`/api/lead-forms/${id}/sections/${sectionId}`, {
        method: "PATCH",
        body: JSON.stringify(sectionData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/sections`] });
      setShowEditSectionDialog(false);
      setEditingSectionId(null);
      editSectionForm.reset();
      toast({
        title: "Section updated",
        description: "Section has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update section",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete section mutation
  const deleteSectionMutation = useMutation({
    mutationFn: async (sectionId: number) => {
      return await apiRequest(`/api/lead-forms/${id}/sections/${sectionId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/sections`] });
      toast({
        title: "Section deleted",
        description: "Section has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete section",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Duplicate section mutation
  const duplicateSectionMutation = useMutation({
    mutationFn: async (sectionId: number) => {
      const section = sections.find(s => s.id === sectionId);
      if (!section) throw new Error("Section not found");
      
      const duplicateData = {
        name: `${section.name} (Copy)`,
        description: section.description,
        formId: parseInt(id!),
        sortOrder: sections.length,
        isCollapsible: section.isCollapsible,
        isCollapsedByDefault: section.isCollapsedByDefault,
      };
      
      return await apiRequest(`/api/lead-forms/${id}/sections`, {
        method: "POST",
        body: JSON.stringify(duplicateData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/sections`] });
      toast({
        title: "Section duplicated",
        description: "Section has been duplicated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to duplicate section",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Add field mutation
  const addFieldMutation = useMutation({
    mutationFn: async (data: AddFieldData & { sectionId?: number; sortOrder?: number }) => {
      const { sectionId, ...fieldData } = data;
      const fieldPayload = {
        ...fieldData,
        formId: parseInt(id!),
        sectionId: sectionId || null,
        sortOrder: fieldData.sortOrder !== undefined ? fieldData.sortOrder : fields.filter(f => f.sectionId === sectionId).length,
        isVisible: true,
      };
      console.log("API Request payload:", fieldPayload);
      return await apiRequest(`/api/lead-forms/${id}/fields`, {
        method: "POST",
        body: JSON.stringify(fieldPayload),
      });
    },
    onSuccess: (data, variables) => {
      console.log("Field mutation success:", data, variables);
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/fields`] });
      
      // Only reset form state if this was NOT a drag and drop operation
      const isDragAndDrop = !showAddFieldSheet;
      console.log("Is drag and drop operation:", isDragAndDrop);
      
      if (!isDragAndDrop) {
        setShowAddFieldSheet(false);
        setAddingFieldToSection(null);
        addFieldForm.reset();
        // Reset dropdown configuration state
        setFieldDropdownDataSource("manual");
        setSelectedFieldGlobalList(null);
        setSelectedFieldMasterData("");
        setFieldDropdownOptions([]);
      }
      
      toast({
        title: "Field added",
        description: "New field has been added to your template.",
      });
    },
    onError: (error: any) => {
      console.error("Field mutation error:", error);
      toast({
        title: "Failed to add field",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update Field Mutation
  const updateFieldMutation = useMutation({
    mutationFn: async (fieldData: AddFieldData & { id: number; sectionId?: number; sortOrder?: number }) => {
      const { id: fieldId, ...updateData } = fieldData;
      return apiRequest(`/api/lead-forms/${id}/fields/${fieldId}`, {
        method: "PATCH",
        body: JSON.stringify(updateData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/fields`] });
      handleCloseFieldSheet();
      toast({
        title: "Field Updated",
        description: "Field has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update field.",
        variant: "destructive",
      });
    },
  });

  // Delete Field Mutation (Disassociate from form)
  const deleteFieldMutation = useMutation({
    mutationFn: async (fieldId: number) => {
      return apiRequest(`/api/lead-forms/${id}/fields/${fieldId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lead-forms/${id}/fields`] });
      toast({
        title: "Field removed",
        description: "Field has been disassociated from this form template.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to remove field",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  if (formLoading || !form) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">Loading form...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Helper functions
  const getFieldsBySection = (sectionId?: number) => {
    return fields.filter(field => field.sectionId === sectionId);
  };

  const handleAddSection = () => {
    setShowAddSectionDialog(true);
  };

  const handleAddSectionSubmit = (data: AddSectionData) => {
    addSectionMutation.mutate(data);
  };

  const handleEditSection = (section: FormSection) => {
    setEditingSectionId(section.id);
    editSectionForm.reset({
      name: section.name,
      description: section.description || "",
      isCollapsible: section.isCollapsible,
      isCollapsedByDefault: section.isCollapsedByDefault,
    });
    setShowEditSectionDialog(true);
  };

  const handleEditSectionSubmit = (data: AddSectionData) => {
    if (editingSectionId) {
      editSectionMutation.mutate({ ...data, id: editingSectionId });
    }
  };

  const handleDeleteSection = (sectionId: number) => {
    if (confirm('Are you sure you want to delete this section? This action cannot be undone.')) {
      deleteSectionMutation.mutate(sectionId);
    }
  };

  const handleDuplicateSection = (sectionId: number) => {
    duplicateSectionMutation.mutate(sectionId);
  };

  const handleAddField = (sectionId?: number) => {
    setAddingFieldToSection(sectionId || null);
    setShowAddFieldSheet(true);
  };

  const handleAddFieldSubmit = (data: AddFieldData) => {
    // Get the selected field definition to check if it's a dropdown
    const selectedFieldDef = fieldDefinitions.find(def => def.id === data.fieldDefinitionId);
    const isDropdownField = selectedFieldDef && (selectedFieldDef.fieldType === "dropdown" || selectedFieldDef.fieldType === "multiselect");
    
    // Prepare the field data with dropdown configuration if applicable
    let fieldData = { ...data };
    
    if (isDropdownField) {
      // Add dropdown configuration to validations
      const dropdownConfig: any = {
        dataSource: fieldDropdownDataSource
      };
      
      if (fieldDropdownDataSource === "manual") {
        dropdownConfig.options = fieldDropdownOptions;
      } else if (fieldDropdownDataSource === "global-list" && selectedFieldGlobalList) {
        dropdownConfig.globalListId = selectedFieldGlobalList;
      } else if (fieldDropdownDataSource === "master-data" && selectedFieldMasterData) {
        dropdownConfig.masterDataType = selectedFieldMasterData;
      }
      
      fieldData.formValidationRules = {
        ...fieldData.validations,
        ...dropdownConfig
      };
      console.log("Saving dropdown config:", dropdownConfig, "Final payload:", fieldData);
    }

    if (editingField) {
      // Update existing field
      updateFieldMutation.mutate({ 
        id: editingField.id, 
        ...fieldData, 
        sectionId: editingField.sectionId 
      });
    } else {
      // Add new field
      addFieldMutation.mutate({ ...fieldData, sectionId: addingFieldToSection || undefined });
    }
  };

  const handleEditField = (field: any) => {
    setEditingField(field);
    
    // Pre-populate the form with existing field data
    const fieldDef = fieldDefinitions.find(def => def.id === field.fieldDefinitionId);
    addFieldForm.reset({
      fieldDefinitionId: field.fieldDefinitionId,
      placeholder: field.placeholder || '',
      helpText: field.helpText || '',
      width: field.width || 'full',
      isRequired: field.isRequired || false,
      formValidationRules: field.formValidationRules || {},
      validations: field.validations || {}
    });
    
    // Load dropdown configuration if available
    const dropdownConfig = field.formValidationRules || {};
    console.log("Loading dropdown config for field:", field.id, dropdownConfig);
    if (dropdownConfig.dataSource) {
      setFieldDropdownDataSource(dropdownConfig.dataSource);
      
      if (dropdownConfig.dataSource === "manual" && dropdownConfig.options) {
        setFieldDropdownOptions(dropdownConfig.options);
      } else if (dropdownConfig.dataSource === "global-list" && dropdownConfig.globalListId) {
        setSelectedFieldGlobalList(dropdownConfig.globalListId);
      } else if (dropdownConfig.dataSource === "master-data" && dropdownConfig.masterDataType) {
        setSelectedFieldMasterData(dropdownConfig.masterDataType);
      }
    }
    
    setShowAddFieldSheet(true);
  };

  const handleCloseFieldSheet = () => {
    setShowAddFieldSheet(false);
    setEditingField(null);
    setAddingFieldToSection(null);
    addFieldForm.reset();
    // Reset dropdown configuration state
    setFieldDropdownDataSource("manual");
    setSelectedFieldGlobalList(null);
    setSelectedFieldMasterData("");
    setFieldDropdownOptions([]);
  };

  const addFieldDropdownOption = () => {
    const input = document.getElementById('field-dropdown-option') as HTMLInputElement;
    const value = input?.value.trim();
    if (value && !fieldDropdownOptions.includes(value)) {
      setFieldDropdownOptions([...fieldDropdownOptions, value]);
      input.value = '';
    }
  };

  const removeFieldDropdownOption = (option: string) => {
    setFieldDropdownOptions(fieldDropdownOptions.filter(o => o !== option));
  };

  const handlePreviewForm = () => {
    setShowPreview(true);
  };

  const handleDeleteField = (fieldId: number) => {
    deleteFieldMutation.mutate(fieldId);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, field: FormField) => {
    console.log("Starting drag from existing field:", field);
    // Clear any existing drag state
    setDraggedFromLibrary(null);
    setDraggedField(field);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', 'existing-field');
  };

  const handleDragFromLibrary = (e: React.DragEvent, fieldDef: any) => {
    console.log("Starting drag from library:", fieldDef);
    // Clear any existing drag state
    setDraggedField(null);
    setDraggedFromLibrary(fieldDef);
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', 'field-from-library');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Set drop effect based on drag state (not dataTransfer which can be unreliable)
    if (draggedFromLibrary) {
      e.dataTransfer.dropEffect = 'copy';
    } else if (draggedField) {
      e.dataTransfer.dropEffect = 'move';
    }
    
    // Add visual feedback for drop zones
    const target = e.currentTarget as HTMLElement;
    target.classList.add('border-primary', 'bg-primary/5');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    target.classList.remove('border-primary', 'bg-primary/5');
  };

  const handleDrop = (e: React.DragEvent, targetSectionId?: number, insertPosition?: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    console.log("Drop event triggered:", {
      targetSectionId,
      insertPosition,
      draggedFromLibrary,
      draggedField
    });
    
    // Remove visual feedback
    const target = e.currentTarget as HTMLElement;
    target.classList.remove('border-primary', 'bg-primary/5');
    
    if (draggedFromLibrary) {
      // Calculate sort order based on insert position
      const sectionFields = fields.filter(f => f.sectionId === targetSectionId);
      const sortOrder = insertPosition !== undefined ? insertPosition : sectionFields.length;
      
      // Add new field from library with half width for better 2-column layout
      const newFieldData = {
        fieldDefinitionId: draggedFromLibrary.id,
        isRequired: false,
        placeholder: '',
        helpText: '',
        width: 'half' as const, // Default to half width for 2-column layout
        sectionId: targetSectionId,
        sortOrder: sortOrder,
        formValidationRules: {},
        validations: {},
      };
      
      console.log("Adding field via drag&drop:", newFieldData);
      console.log("Current fields before mutation:", fields);
      addFieldMutation.mutate(newFieldData);
      setDraggedFromLibrary(null);
      
      toast({
        title: "Field Added",
        description: `${draggedFromLibrary.label} field added successfully.`,
      });
    } else if (draggedField) {
      // Move existing field to different section or reorder within section
      console.log("Moving existing field:", draggedField);
      
      // Calculate new sort order
      const sectionFields = fields.filter(f => f.sectionId === targetSectionId && f.id !== draggedField.id);
      const newSortOrder = insertPosition !== undefined ? insertPosition : sectionFields.length;
      
      updateFieldMutation.mutate({
        id: draggedField.id,
        fieldDefinitionId: draggedField.fieldDefinitionId,
        placeholder: draggedField.placeholder || '',
        helpText: draggedField.helpText || '',
        width: draggedField.width,
        isRequired: draggedField.isRequired,
        formValidationRules: draggedField.formValidationRules || {},
        validations: draggedField.validations || {},
        sectionId: targetSectionId,
        sortOrder: newSortOrder,
      });
      
      toast({
        title: "Field Moved",
        description: "Field repositioned successfully.",
      });
      setDraggedField(null);
    } else {
      console.log("No dragged item found - drag state may have been lost");
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button variant="ghost" onClick={() => navigate("/lead-forms")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Templates
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{form.name}</h1>
              <p className="text-muted-foreground mt-2">
                Design your form template by adding sections and fields for enhanced lead data collection
              </p>
              <div className="flex items-center space-x-4 mt-3">
                <Badge variant={form.isActive ? "default" : "secondary"}>
                  {form.isActive ? "Active" : "Inactive"}
                </Badge>
                <Badge variant="outline">
                  CRM Template
                </Badge>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button variant="outline" onClick={handlePreviewForm}>
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button variant="outline" onClick={() => navigate(`/lead-forms/${id}/settings`)}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </div>
          </div>
        </div>

        {/* Form Designer */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Form Canvas */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Template Design</CardTitle>
                    <CardDescription>
                      Drag and drop sections and fields to build your template
                    </CardDescription>
                  </div>
                  <Button onClick={handleAddSection}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Section
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Form Header */}
                <div className="border-2 border-dashed border-muted rounded-lg p-6 bg-muted/10">
                  <h3 className="font-semibold text-lg mb-2">{form.name}</h3>
                  {form.description && (
                    <p className="text-muted-foreground mb-4">{form.description}</p>
                  )}
                  <div className="text-sm text-muted-foreground">
                    Form header - this content appears at the top of your form
                  </div>
                </div>

                {/* Sections and Fields */}
                {sectionsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading sections...</p>
                  </div>
                ) : sections.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-muted rounded-lg">
                    <div className="text-muted-foreground mb-4">
                      No sections created yet. Add your first section to get started.
                    </div>
                    <Button onClick={handleAddSection}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Section
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sections.map((section) => (
                      <Card key={section.id} className="border-l-4 border-l-primary">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
                              <div>
                                <h4 className="font-medium">{section.name}</h4>
                                {section.description && (
                                  <p className="text-sm text-muted-foreground">{section.description}</p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button size="sm" variant="outline" onClick={() => handleAddField(section.id)}>
                                <Plus className="h-3 w-3 mr-1" />
                                Add Field
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="sm" variant="ghost">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEditSection(section)}>
                                    Edit Section
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleDuplicateSection(section.id)}>
                                    Duplicate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    className="text-destructive"
                                    onClick={() => handleDeleteSection(section.id)}
                                  >
                                    Delete Section
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </CardHeader>
                        
                        <CardContent className="pt-0">
                          {/* Fields in this section */}
                          <div className="space-y-3">
                            {getFieldsBySection(section.id).length === 0 ? (
                              <div 
                                className="text-center py-6 border-2 border-dashed border-muted rounded-lg bg-muted/5 transition-colors"
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => {
                                  const target = e.currentTarget as HTMLElement;
                                  target.classList.remove('border-primary', 'bg-primary/5');
                                  handleDrop(e, section.id);
                                }}
                              >
                                <p className="text-sm text-muted-foreground mb-2">
                                  No fields in this section yet. Drag from Field Library or click to add.
                                </p>
                                <Button size="sm" variant="outline" onClick={() => handleAddField(section.id)}>
                                  <Plus className="h-3 w-3 mr-1" />
                                  Add Field
                                </Button>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {/* Render fields in proper 2-column layout based on width */}
                                {(() => {
                                  const sectionFields = getFieldsBySection(section.id);
                                  const fieldRows: any[][] = [];
                                  let currentRow: any[] = [];
                                  let currentRowWidth = 0;
                                  
                                  sectionFields.forEach((field) => {
                                    const fieldWidth = field.width === 'half' ? 1 : 2; // half = 1 unit, full = 2 units
                                    
                                    // If adding this field would exceed 2 units, start a new row
                                    if (currentRowWidth + fieldWidth > 2) {
                                      if (currentRow.length > 0) {
                                        fieldRows.push([...currentRow]);
                                        currentRow = [];
                                        currentRowWidth = 0;
                                      }
                                    }
                                    
                                    currentRow.push(field);
                                    currentRowWidth += fieldWidth;
                                    
                                    // If row is full (2 units), complete it
                                    if (currentRowWidth >= 2) {
                                      fieldRows.push([...currentRow]);
                                      currentRow = [];
                                      currentRowWidth = 0;
                                    }
                                  });
                                  
                                  // Add any remaining fields in current row
                                  if (currentRow.length > 0) {
                                    fieldRows.push(currentRow);
                                  }
                                  
                                  return fieldRows.map((row, rowIndex) => (
                                    <div key={`row-${rowIndex}`} className="space-y-2">
                                      {/* Drop zone above row */}
                                      <div 
                                        className="h-2 border-2 border-dashed border-transparent hover:border-primary/50 transition-colors rounded"
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          const target = e.currentTarget as HTMLElement;
                                          target.classList.remove('border-primary', 'bg-primary/5');
                                          // Insert at the beginning of this row
                                          const sectionFields = getFieldsBySection(section.id);
                                          const firstFieldInRow = row[0];
                                          const insertIndex = sectionFields.findIndex(f => f.id === firstFieldInRow.id);
                                          handleDrop(e, section.id, insertIndex);
                                        }}
                                      />
                                      
                                      <div className="grid grid-cols-2 gap-3">
                                        {row.map((field, fieldIndex) => {
                                          const fieldDef = fieldDefinitions.find(def => def.id === field.fieldDefinitionId);
                                          const colSpan = field.width === 'half' ? 'col-span-1' : 'col-span-2';
                                          
                                          return (
                                            <div key={field.id} className={colSpan}>
                                              <div 
                                                className="border rounded-lg p-3 bg-background hover:bg-accent/50 transition-colors cursor-move"
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, field)}
                                                onDragOver={(e) => {
                                                  e.preventDefault();
                                                  e.stopPropagation();
                                                }}
                                                onDrop={(e) => {
                                                  e.preventDefault();
                                                  e.stopPropagation();
                                                  // Calculate precise insert position based on field position
                                                  const sectionFields = getFieldsBySection(section.id);
                                                  const insertIndex = sectionFields.findIndex(f => f.id === field.id);
                                                  handleDrop(e, section.id, insertIndex);
                                                }}
                                              >
                                                <div className="flex items-center justify-between">
                                                  <div className="flex items-center space-x-2">
                                                    <GripVertical className="h-3 w-3 text-muted-foreground cursor-grab hover:cursor-grabbing" />
                                                    <div className="min-w-0 flex-1">
                                                      <p className="font-medium text-sm truncate">
                                                        {fieldDef?.label || `Field ${field.id}`}
                                                        {field.isRequired && <span className="text-destructive ml-1">*</span>}
                                                      </p>
                                                      <div className="text-xs text-muted-foreground mt-1">
                                                        {fieldDef?.fieldType || 'Unknown Type'} • 
                                                        <Badge variant="outline" className="ml-1 text-xs h-4">
                                                          {field.width === 'half' ? 'Half Width' : 'Full Width'}
                                                        </Badge>
                                                      </div>
                                                      {field.placeholder && (
                                                        <p className="text-xs text-muted-foreground mt-1 truncate">
                                                          Placeholder: {field.placeholder}
                                                        </p>
                                                      )}
                                                      {field.helpText && (
                                                        <p className="text-xs text-muted-foreground mt-1 truncate">
                                                          Help: {field.helpText}
                                                        </p>
                                                      )}
                                                    </div>
                                                  </div>
                                                  <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                      <Button size="sm" variant="ghost">
                                                        <MoreVertical className="h-3 w-3" />
                                                      </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                      <DropdownMenuItem onClick={() => handleEditField(field)}>
                                                        Edit Field
                                                      </DropdownMenuItem>
                                                      <DropdownMenuItem 
                                                        className="text-destructive"
                                                        onClick={() => handleDeleteField(field.id)}
                                                      >
                                                        Remove from Form
                                                      </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                  </DropdownMenu>
                                                </div>
                                              </div>
                                              

                                            </div>
                                          );
                                        })}
                                        
                                        {/* Drop zone to the right for half-width fields when there's space */}
                                        {row.length === 1 && row[0].width === 'half' && (
                                          <div 
                                            className="col-span-1 border-2 border-dashed border-muted-foreground/20 hover:border-primary/50 bg-muted/5 hover:bg-primary/5 rounded-lg p-3 transition-colors min-h-[80px] flex items-center justify-center"
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              const target = e.currentTarget as HTMLElement;
                                              target.classList.remove('border-primary', 'bg-primary/5');
                                              // Insert right after this field
                                              const sectionFields = getFieldsBySection(section.id);
                                              const insertIndex = sectionFields.findIndex(f => f.id === row[0].id) + 1;
                                              handleDrop(e, section.id, insertIndex);
                                            }}
                                          >
                                            <p className="text-xs text-muted-foreground text-center">
                                              Drop here for<br />half-width field
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                      
                                      {/* Drop zone below row */}
                                      {rowIndex === fieldRows.length - 1 && (
                                        <div 
                                          className="h-2 border-2 border-dashed border-transparent hover:border-primary/50 transition-colors rounded"
                                          onDragOver={handleDragOver}
                                          onDragLeave={handleDragLeave}
                                          onDrop={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            const target = e.currentTarget as HTMLElement;
                                            target.classList.remove('border-primary', 'bg-primary/5');
                                            // Insert at the end
                                            const sectionFields = getFieldsBySection(section.id);
                                            handleDrop(e, section.id, sectionFields.length);
                                          }}
                                        />
                                      )}
                                    </div>
                                  ));
                                })()}
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Unsectioned Fields */}
                {getFieldsBySection(undefined).length > 0 && (
                  <Card className="border-dashed">
                    <CardHeader>
                      <CardTitle className="text-sm">Unsectioned Fields</CardTitle>
                      <CardDescription className="text-xs">
                        Fields not assigned to any section
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {getFieldsBySection(undefined).map((field) => (
                          <div key={field.id} className="border rounded p-2 text-sm">
                            Field {field.id} {field.isRequired && <span className="text-destructive">*</span>}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Form Footer */}
                <div className="border-2 border-dashed border-muted rounded-lg p-6 bg-muted/10">
                  <div className="flex items-center justify-center">
                    <Button className="w-full max-w-xs text-white">
                      {form.submitButtonText || "Submit"}
                    </Button>
                  </div>
                  <div className="text-xs text-center text-muted-foreground mt-2">
                    Form footer - submit button and success message
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Field Library */}
          <div className="space-y-6">
            {/* Field Library */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Field Library</CardTitle>
                <CardDescription className="text-xs">
                  Drag fields to add them to sections
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Custom Fields
                </div>
                {fieldDefinitions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No custom fields available. Create some in Custom Fields first.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {fieldDefinitions.slice(0, 5).map((field: any) => (
                      <div
                        key={field.id}
                        draggable
                        onDragStart={(e) => handleDragFromLibrary(e, field)}
                        className="border rounded p-2 cursor-grab active:cursor-grabbing hover:bg-muted/50 transition-colors flex items-center space-x-2"
                      >
                        <GripVertical className="h-3 w-3 text-muted-foreground" />
                        <div>
                          <p className="text-xs font-medium">{field.label}</p>
                          <p className="text-xs text-muted-foreground">{field.fieldType}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <Separator />

                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Field Groups
                </div>
                {fieldGroups.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No field groups available.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {fieldGroups.slice(0, 3).map((group: any) => (
                      <div
                        key={group.id}
                        className="border rounded p-2 cursor-pointer hover:bg-muted/50 transition-colors"
                      >
                        <p className="text-xs font-medium">{group.name}</p>
                        <p className="text-xs text-muted-foreground">Field Group</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Form Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Form Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span>Sections:</span>
                  <span className="font-medium">{sections.length}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Fields:</span>
                  <span className="font-medium">{fields.length}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Required Fields:</span>
                  <span className="font-medium">{fields.filter(f => f.isRequired).length}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Form Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Form Preview: {form?.name}</DialogTitle>
            <DialogDescription>
              This is how your form template will appear when used in lead creation
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Form Header */}
            <div className="text-center border-b pb-4">
              <h2 className="text-xl font-semibold">{form?.name}</h2>
              {form?.description && (
                <p className="text-muted-foreground mt-2">{form.description}</p>
              )}
            </div>

            {/* Form Sections and Fields */}
            {sections.map((section) => (
              <div key={section.id} className="space-y-4">
                <h3 className="text-lg font-medium border-l-4 border-primary pl-3">
                  {section.name}
                </h3>
                {section.description && (
                  <p className="text-sm text-muted-foreground pl-3">{section.description}</p>
                )}
                
                {/* Render preview fields in proper 2-column layout */}
                <div className="pl-3 space-y-4">
                  {(() => {
                    const sectionFields = getFieldsBySection(section.id);
                    const fieldRows: any[][] = [];
                    let currentRow: any[] = [];
                    let currentRowWidth = 0;
                    
                    sectionFields.forEach((field) => {
                      const fieldWidth = field.width === 'half' ? 1 : 2;
                      
                      if (currentRowWidth + fieldWidth > 2) {
                        if (currentRow.length > 0) {
                          fieldRows.push([...currentRow]);
                          currentRow = [];
                          currentRowWidth = 0;
                        }
                      }
                      
                      currentRow.push(field);
                      currentRowWidth += fieldWidth;
                      
                      if (currentRowWidth >= 2) {
                        fieldRows.push([...currentRow]);
                        currentRow = [];
                        currentRowWidth = 0;
                      }
                    });
                    
                    if (currentRow.length > 0) {
                      fieldRows.push(currentRow);
                    }
                    
                    return fieldRows.map((row, rowIndex) => (
                      <div key={`preview-row-${rowIndex}`} className="grid grid-cols-2 gap-4">
                        {row.map((field) => {
                          const fieldDef = fieldDefinitions.find(def => def.id === field.fieldDefinitionId);
                          if (!fieldDef) return null;
                          
                          const colSpan = field.width === 'half' ? 'col-span-1' : 'col-span-2';
                          
                          return (
                            <div key={field.id} className={`${colSpan} space-y-2`}>
                              <label className="text-sm font-medium">
                                {fieldDef.label}
                                {field.isRequired && <span className="text-destructive ml-1">*</span>}
                              </label>
                        
                              {/* Render different field types */}
                              {fieldDef.fieldType === 'text' && (
                                <Input 
                                  placeholder={field.placeholder || `Enter ${fieldDef.label.toLowerCase()}`}
                                  disabled
                                  className="bg-muted"
                                />
                              )}
                              {fieldDef.fieldType === 'textarea' && (
                                <Textarea 
                                  placeholder={field.placeholder || `Enter ${fieldDef.label.toLowerCase()}`}
                                  disabled
                                  className="bg-muted"
                                  rows={3}
                                />
                              )}
                              {fieldDef.fieldType === 'email' && (
                                <Input 
                                  type="email"
                                  placeholder={field.placeholder || "Enter email address"}
                                  disabled
                                  className="bg-muted"
                                />
                              )}
                              {fieldDef.fieldType === 'phone' && (
                                <Input 
                                  type="tel"
                                  placeholder={field.placeholder || "Enter phone number"}
                                  disabled
                                  className="bg-muted"
                                />
                              )}
                              {fieldDef.fieldType === 'number' && (
                                <Input 
                                  type="number"
                                  placeholder={field.placeholder || "Enter number"}
                                  disabled
                                  className="bg-muted"
                                />
                              )}
                              {fieldDef.fieldType === 'date' && (
                                <Input 
                                  type="date"
                                  disabled
                                  className="bg-muted"
                                />
                              )}
                              {fieldDef.fieldType === 'boolean' && (
                                <div className="flex items-center space-x-2">
                                  <Switch disabled />
                                  <span className="text-sm">{fieldDef.label}</span>
                                </div>
                              )}
                              {(fieldDef.fieldType === 'dropdown' || fieldDef.fieldType === 'multiselect') && (
                                <PreviewDropdownField 
                                  field={field}
                                  fieldDef={fieldDef}
                                  globalLists={globalLists}
                                  accountTypes={accountTypes}
                                  accountStages={accountStages}
                                  industries={industries}
                                  currencies={currencies}
                                />
                              )}
                              
                              {field.helpText && (
                                <p className="text-xs text-muted-foreground">{field.helpText}</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ));
                  })()}
                </div>
              </div>
            ))}

            {/* Form Footer */}
            <div className="text-center pt-6 border-t">
              <Button disabled className="w-full max-w-xs">
                {form?.submitButtonText || "Submit"}
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Preview only - form is not functional
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Section Dialog */}
      <Dialog open={showAddSectionDialog} onOpenChange={setShowAddSectionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Section</DialogTitle>
            <DialogDescription>
              Create a new section to organize fields in your CRM template
            </DialogDescription>
          </DialogHeader>
          
          <Form {...addSectionForm}>
            <form onSubmit={addSectionForm.handleSubmit(handleAddSectionSubmit)} className="space-y-4">
              <FormField
                control={addSectionForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Section Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Section Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addSectionForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Some description for this section..."
                        rows={2}
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Help text explaining the purpose of this section to CRM users
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addSectionForm.control}
                name="isCollapsible"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm">Collapsible Section</FormLabel>
                      <FormDescription className="text-xs">
                        Users can expand/collapse this section when entering lead data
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

              {addSectionForm.watch("isCollapsible") && (
                <FormField
                  control={addSectionForm.control}
                  name="isCollapsedByDefault"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm">Collapsed by Default</FormLabel>
                        <FormDescription className="text-xs">
                          Section will start collapsed when entering new leads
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
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowAddSectionDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addSectionMutation.isPending}>
                  {addSectionMutation.isPending ? "Adding..." : "Add Section"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Section Dialog */}
      <Dialog open={showEditSectionDialog} onOpenChange={setShowEditSectionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Section</DialogTitle>
            <DialogDescription>
              Update section details for your CRM template
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editSectionForm}>
            <form onSubmit={editSectionForm.handleSubmit(handleEditSectionSubmit)} className="space-y-4">
              <FormField
                control={editSectionForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Section Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Section Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editSectionForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Some description for this section..."
                        rows={2}
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Help text explaining the purpose of this section to CRM users
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editSectionForm.control}
                name="isCollapsible"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm">Collapsible Section</FormLabel>
                      <FormDescription className="text-xs">
                        Users can expand/collapse this section when entering lead data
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

              {editSectionForm.watch("isCollapsible") && (
                <FormField
                  control={editSectionForm.control}
                  name="isCollapsedByDefault"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm">Collapsed by Default</FormLabel>
                        <FormDescription className="text-xs">
                          Section will start collapsed when entering new leads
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
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowEditSectionDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editSectionMutation.isPending}>
                  {editSectionMutation.isPending ? "Updating..." : "Update Section"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Field Configuration Sheet */}
      <Sheet open={showAddFieldSheet} onOpenChange={handleCloseFieldSheet}>
        <SheetContent className="w-[600px] sm:w-[600px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {editingField ? 'Edit Field Configuration' : 'Add Field Configuration'}
            </SheetTitle>
            <SheetDescription>
              {editingField 
                ? `Modify field properties and validation settings`
                : `Configure field details, validation rules, and display options for ${addingFieldToSection ? 'the selected section' : 'the unsectioned area'}`
              }
            </SheetDescription>
          </SheetHeader>
          
          <Form {...addFieldForm}>
            <form onSubmit={addFieldForm.handleSubmit(handleAddFieldSubmit)} className="space-y-6 pt-6">
              <FormField
                control={addFieldForm.control}
                name="fieldDefinitionId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Field *</FormLabel>
                    <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a field type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {fieldDefinitions.map((fieldDef: any) => (
                          <SelectItem key={fieldDef.id} value={fieldDef.id.toString()}>
                            {fieldDef.label} ({fieldDef.fieldType})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Choose from available custom field definitions
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addFieldForm.control}
                name="placeholder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Placeholder Text</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter placeholder text..." {...field} />
                    </FormControl>
                    <FormDescription>
                      Text shown in empty field to guide users
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addFieldForm.control}
                name="helpText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Help Text</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional help or instructions..."
                        rows={2}
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Additional guidance displayed below the field
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addFieldForm.control}
                name="width"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Field Width</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select width" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="full">Full Width</SelectItem>
                        <SelectItem value="half">Half Width</SelectItem>
                        <SelectItem value="third">Third Width</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      How much horizontal space the field takes
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Dropdown Configuration for dropdown/multiselect fields */}
              {(() => {
                const selectedFieldDef = fieldDefinitions.find(def => def.id === addFieldForm.watch("fieldDefinitionId"));
                return selectedFieldDef && (selectedFieldDef.fieldType === "dropdown" || selectedFieldDef.fieldType === "multiselect");
              })() && (
                <div className="space-y-4 border rounded-lg p-4 bg-muted/10">
                  <div>
                    <FormLabel className="text-base font-medium">Dropdown Data Source</FormLabel>
                    <p className="text-sm text-muted-foreground mb-3">
                      Configure where dropdown options should come from for this field
                    </p>
                    
                    <RadioGroup
                      value={fieldDropdownDataSource}
                      onValueChange={(value: "manual" | "global-list" | "master-data") => {
                        setFieldDropdownDataSource(value);
                        setSelectedFieldGlobalList(null);
                        setSelectedFieldMasterData("");
                      }}
                      className="space-y-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="manual" id="field-manual" />
                        <Label htmlFor="field-manual" className="font-medium">Manual Entry</Label>
                        <span className="text-sm text-muted-foreground">- Add options manually for this field</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="global-list" id="field-global-list" />
                        <Label htmlFor="field-global-list" className="font-medium">Global Lists</Label>
                        <span className="text-sm text-muted-foreground">- Use predefined lists from Global Lists</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="master-data" id="field-master-data" />
                        <Label htmlFor="field-master-data" className="font-medium">Master Data</Label>
                        <span className="text-sm text-muted-foreground">- Use system master data</span>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Manual Entry Options */}
                  {fieldDropdownDataSource === "manual" && (
                    <div className="space-y-3">
                      <FormLabel>Manual Options</FormLabel>
                      <div className="flex gap-2">
                        <Input
                          id="field-dropdown-option"
                          placeholder="Enter option..."
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addFieldDropdownOption();
                            }
                          }}
                        />
                        <Button type="button" onClick={addFieldDropdownOption} variant="outline">
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {fieldDropdownOptions.map((option) => (
                          <Badge 
                            key={option} 
                            variant="secondary" 
                            className="cursor-pointer"
                            onClick={() => removeFieldDropdownOption(option)}
                          >
                            {option} ×
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Global List Selection */}
                  {fieldDropdownDataSource === "global-list" && (
                    <div className="space-y-3">
                      <FormLabel>Select Global List</FormLabel>
                      <Select 
                        value={selectedFieldGlobalList?.toString() || ""} 
                        onValueChange={(value) => setSelectedFieldGlobalList(parseInt(value))}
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
                      {selectedFieldGlobalList && (
                        <p className="text-sm text-muted-foreground">
                          Options will be loaded from the selected global list when users fill forms
                        </p>
                      )}
                    </div>
                  )}

                  {/* Master Data Selection */}
                  {fieldDropdownDataSource === "master-data" && (
                    <div className="space-y-3">
                      <FormLabel>Select Master Data Type</FormLabel>
                      <Select 
                        value={selectedFieldMasterData} 
                        onValueChange={setSelectedFieldMasterData}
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
                      {selectedFieldMasterData && (
                        <p className="text-sm text-muted-foreground">
                          Options will be loaded from {selectedFieldMasterData.replace('-', ' ')} master data
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <FormField
                control={addFieldForm.control}
                name="isRequired"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm">Required Field</FormLabel>
                      <FormDescription className="text-xs">
                        Users must fill this field when creating leads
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

              <SheetFooter className="pt-6">
                <Button type="button" variant="outline" onClick={handleCloseFieldSheet}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={editingField ? updateFieldMutation.isPending : addFieldMutation.isPending}
                >
                  {editingField 
                    ? (updateFieldMutation.isPending ? "Updating..." : "Update Field")
                    : (addFieldMutation.isPending ? "Adding..." : "Add Field")
                  }
                </Button>
              </SheetFooter>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </AppLayout>
  );
}