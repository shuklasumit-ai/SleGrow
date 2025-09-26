import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, Plus, Heart, Share2, Edit, Trash2, Star, MessageSquare, Download, Filter, Check, ChevronsUpDown, User, Building, Calendar, Target, HelpCircle, Lightbulb, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { SPALayout } from "@/components/layout/SPALayout";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";

// Form validation schemas
const promptSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  promptTemplate: z.string().min(1, "Prompt template is required"),
  systemPrompt: z.string().optional(),
  isFavorite: z.boolean(),
  isShared: z.boolean(),
});

const interactionSchema = z.object({
  userPrompt: z.string().min(1, "Prompt is required"),
  configurationId: z.number().min(1, "Please select a configuration"),
  promptId: z.number().optional(),
  contextData: z.any().optional(),
});

type PromptFormData = z.infer<typeof promptSchema>;
type InteractionFormData = z.infer<typeof interactionSchema>;

interface Prompt {
  id: number;
  name: string;
  description?: string;
  category: string;
  promptTemplate: string;
  systemPrompt?: string;
  isFavorite: boolean;
  isShared: boolean;
  usageCount: number;
  lastUsed?: string;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

interface Configuration {
  id: number;
  provider: string;
  model?: string;
  isActive: boolean;
  isDefault: boolean;
}

interface Interaction {
  id: number;
  userPrompt: string;
  aiResponse: string;
  provider?: string;
  model?: string;
  promptName?: string;
  promptCategory?: string;
  tokensUsed?: number;
  responseTime?: number;
  rating?: number;
  createdAt: string;
}

const CATEGORIES = [
  "Lead Analysis",
  "Account Insights", 
  "Sales Efficiency"
];

const CATEGORY_LABELS = {
  "Lead Analysis": "Lead Analysis",
  "Account Insights": "Account Insights",
  "Sales Efficiency": "Sales Efficiency"
};

// Dynamic value suggestions based on category
const CATEGORY_DYNAMIC_VALUES = {
  "Lead Analysis": [
    { value: "{leadName}", label: "Lead Name", description: "Name of the lead person" },
    { value: "{leadId}", label: "Lead ID", description: "Unique identifier for the lead" },
    { value: "{companyName}", label: "Company Name", description: "Lead's company or organization" },
    { value: "{jobTitle}", label: "Job Title", description: "Lead's position or role" },
    { value: "{email}", label: "Email", description: "Lead's email address" },
    { value: "{phone}", label: "Phone", description: "Lead's phone number" },
    { value: "{leadStatus}", label: "Lead Status", description: "Current status of the lead" },
    { value: "{leadScore}", label: "Lead Score", description: "Qualification score of the lead" },
    { value: "{interestedProducts}", label: "Interested Products", description: "Products the lead is interested in" },
    { value: "{lastContact}", label: "Last Contact", description: "Date of last interaction" },
    { value: "{source}", label: "Lead Source", description: "How the lead was acquired" }
  ],
  "Account Insights": [
    { value: "{accountName}", label: "Account Name", description: "Name of the account/company" },
    { value: "{accountType}", label: "Account Type", description: "Type of account (customer, prospect, etc.)" },
    { value: "{industry}", label: "Industry", description: "Industry sector of the account" },
    { value: "{accountStage}", label: "Account Stage", description: "Current stage in the sales process" },
    { value: "{revenue}", label: "Revenue", description: "Account's annual revenue" },
    { value: "{employees}", label: "Employees", description: "Number of employees" },
    { value: "{location}", label: "Location", description: "Geographic location" },
    { value: "{accountOwner}", label: "Account Owner", description: "Sales rep managing the account" },
    { value: "{renewalDate}", label: "Renewal Date", description: "Contract renewal date" },
    { value: "{totalValue}", label: "Total Value", description: "Total contract value" }
  ],
  "Sales Efficiency": [
    { value: "{salesRep}", label: "Sales Rep", description: "Name of the sales representative" },
    { value: "{territory}", label: "Territory", description: "Sales territory or region" },
    { value: "{quota}", label: "Quota", description: "Sales quota target" },
    { value: "{performance}", label: "Performance", description: "Current performance metrics" },
    { value: "{pipeline}", label: "Pipeline", description: "Current pipeline value" },
    { value: "{timeperiod}", label: "Time Period", description: "Reporting time period" },
    { value: "{dealStage}", label: "Deal Stage", description: "Current stage of the deal" },
    { value: "{closeDate}", label: "Close Date", description: "Expected close date" },
    { value: "{probability}", label: "Probability", description: "Probability of closing" },
    { value: "{activities}", label: "Activities", description: "Recent sales activities" }
  ]
};

// Searchable Select Component
function SearchableSelect({ value, onValueChange, options, placeholder }: {
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between text-sm h-auto py-2 px-3 text-left"
        >
          <span className="truncate block max-w-[calc(100%-20px)] text-left">
            {value
              ? options.find((option) => option.value === value)?.label
              : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0 min-w-[300px]">
        <Command>
          <CommandInput placeholder={`Search ${placeholder.toLowerCase()}...`} className="h-9" />
          <CommandEmpty>No options found.</CommandEmpty>
          <CommandGroup>
            <CommandList className="max-h-[200px]">
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  onSelect={(currentValue) => {
                    console.log('SearchableSelect onSelect:', currentValue, 'current value:', value);
                    onValueChange(currentValue);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={`mr-2 h-3 w-3 ${
                      value === option.value ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <span className="truncate block max-w-full">{option.label}</span>
                </CommandItem>
              ))}
            </CommandList>
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default function GrowaiPrompt() {
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [isCreatePromptDialogOpen, setIsCreatePromptDialogOpen] = useState(false);
  const [isEditPromptDialogOpen, setIsEditPromptDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>>([]);
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("chat");
  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [detectedPlaceholders, setDetectedPlaceholders] = useState<string[]>([]);
  const [deleteInteractionId, setDeleteInteractionId] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch prompts
  const { data: prompts = [], isLoading: isLoadingPrompts } = useQuery<Prompt[]>({
    queryKey: ['/api/growai/prompts', selectedCategory !== 'all' ? selectedCategory : undefined],
  });

  // Fetch configurations
  const { data: configurations = [] } = useQuery<Configuration[]>({
    queryKey: ['/api/growai/configurations'],
  });

  // Fetch recent interactions
  const { data: interactions = [] } = useQuery<Interaction[]>({
    queryKey: ['/api/growai/interactions'],
  });

  // Fetch leads for dynamic placeholders
  const { data: leadsData = [] } = useQuery<any[]>({
    queryKey: ['/api/leads'],
  });
  
  // Log leads data for debugging
  console.log('Leads data from API:', leadsData);

  // Fetch accounts for dynamic placeholders
  const { data: accounts = [] } = useQuery<any[]>({
    queryKey: ['/api/accounts'],
  });

  // Fetch lead stages for dropdown
  const { data: leadStages = [] } = useQuery<any[]>({
    queryKey: ['/api/lead-stages'],
  });

  // Get default configuration
  const defaultConfig = configurations.find((c: Configuration) => c.isDefault && c.isActive);

  // Create prompt mutation
  const createPromptMutation = useMutation({
    mutationFn: (data: PromptFormData) => 
      apiRequest('/api/growai/prompts', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/prompts'] });
      setIsCreatePromptDialogOpen(false);
      toast({
        title: "Success",
        description: "Prompt created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create prompt",
        variant: "destructive",
      });
    },
  });

  // Update prompt mutation
  const updatePromptMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<PromptFormData> }) =>
      apiRequest(`/api/growai/prompts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/prompts'] });
      setIsEditPromptDialogOpen(false);
      setSelectedPrompt(null);
      toast({
        title: "Success",
        description: "Prompt updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update prompt",
        variant: "destructive",
      });
    },
  });

  // Delete prompt mutation
  const deletePromptMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/growai/prompts/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/prompts'] });
      toast({
        title: "Success",
        description: "Prompt deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete prompt",
        variant: "destructive",
      });
    },
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: ({ id, isFavorite }: { id: number; isFavorite: boolean }) =>
      apiRequest(`/api/growai/prompts/${id}/favorite`, {
        method: 'POST',
        body: JSON.stringify({ isFavorite }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/prompts'] });
    },
  });

  // Send interaction mutation
  const sendInteractionMutation = useMutation({
    mutationFn: (data: InteractionFormData) => {
      console.log('Mutation function called with data:', data);
      return apiRequest('/api/growai/interactions', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: (response) => {
      console.log('Interaction successful, response:', response);
      queryClient.invalidateQueries({ queryKey: ['/api/growai/interactions'] });
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: response.aiResponse || 'Response received successfully',
        timestamp: new Date()
      }]);
      setIsLoadingResponse(false);
      
      // Scroll to bottom
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    },
    onError: (error: any) => {
      console.error('Mutation error:', error);
      setIsLoadingResponse(false);
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

  const deleteInteractionMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/growai/interactions/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/interactions'] });
      toast({
        title: "Success",
        description: "Interaction deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete interaction",
        variant: "destructive",
      });
    },
  });

  const promptForm = useForm<PromptFormData>({
    resolver: zodResolver(promptSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "custom",
      promptTemplate: "",
      systemPrompt: "",
      isFavorite: false,
      isShared: false,
    },
  });

  const chatForm = useForm<InteractionFormData>({
    resolver: zodResolver(interactionSchema),
    defaultValues: {
      userPrompt: "",
      configurationId: defaultConfig?.id || 1,
    },
  });

  // Update form when defaultConfig changes
  useEffect(() => {
    if (defaultConfig?.id) {
      console.log('Setting configuration ID to:', defaultConfig.id);
      chatForm.setValue('configurationId', defaultConfig.id);
    }
  }, [defaultConfig?.id, chatForm]);

  // Extract placeholders from text
  const extractPlaceholders = (text: string): string[] => {
    const matches = text.match(/\{([^}]+)\}/g);
    return matches ? matches.map(m => m.slice(1, -1)) : [];
  };



  // Replace placeholders with enriched context
  const replacePlaceholders = (text: string): string => {
    let result = text;
    
    Object.entries(dynamicValues).forEach(([key, value]) => {
      if (value) {
        result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
      }
    });
    
    return result;
  };



  const onCreatePromptSubmit = (data: PromptFormData) => {
    createPromptMutation.mutate(data);
  };

  const onEditPromptSubmit = (data: PromptFormData) => {
    if (selectedPrompt) {
      updatePromptMutation.mutate({ id: selectedPrompt.id, data });
    }
  };

  const onChatSubmit = (data: InteractionFormData) => {
    console.log('Chat submit triggered with data:', data);
    console.log('Form validation errors:', chatForm.formState.errors);
    
    if (!defaultConfig) {
      console.log('No default configuration found');
      toast({
        title: "No Configuration",
        description: "Please configure an LLM provider first",
        variant: "destructive",
      });
      return;
    }

    console.log('Default config:', defaultConfig);

    // Replace placeholders in the prompt
    const processedPrompt = replacePlaceholders(data.userPrompt);
    console.log('Original prompt:', data.userPrompt);
    console.log('Processed prompt:', processedPrompt);

    // Add user message to chat
    setChatMessages(prev => [...prev, {
      role: 'user',
      content: processedPrompt,
      timestamp: new Date()
    }]);

    setIsLoadingResponse(true);
    
    const submitData = {
      ...data,
      userPrompt: processedPrompt,
      configurationId: defaultConfig.id,
    };
    
    console.log('Submitting interaction data:', submitData);
    
    // Send to API
    sendInteractionMutation.mutate(submitData);

    // Clear the input
    chatForm.reset({ 
      userPrompt: "",
      configurationId: defaultConfig.id,
    });
  };

  const handleEdit = (prompt: Prompt) => {
    setSelectedPrompt(prompt);
    promptForm.reset({
      name: prompt.name,
      description: prompt.description || "",
      category: prompt.category,
      promptTemplate: prompt.promptTemplate,
      systemPrompt: prompt.systemPrompt || "",
      isFavorite: prompt.isFavorite,
      isShared: prompt.isShared,
    });
    setIsEditPromptDialogOpen(true);
  };

  const handleUsePrompt = (prompt: Prompt) => {
    // Store the original template for later reference
    setOriginalTemplate(prompt.promptTemplate);
    
    chatForm.setValue('userPrompt', prompt.promptTemplate);
    if (prompt.id) {
      chatForm.setValue('promptId', prompt.id);
    }
    
    // Detect placeholders in the prompt
    const placeholders = extractPlaceholders(prompt.promptTemplate);
    setDetectedPlaceholders(placeholders);
    
    // Clear any previous dynamic values
    setDynamicValues({});
    
    // Switch to chat tab to show the loaded prompt
    setActiveTab("chat");
    // Show success feedback
    toast({
      title: "Prompt Applied",
      description: `"${prompt.name}" has been loaded. ${placeholders.length > 0 ? 'Fill in the dynamic values below.' : ''}`,
    });
  }

  // Manual function to update prompt with current dynamic values
  const updatePromptWithDynamicValues = () => {
    if (originalTemplate && detectedPlaceholders.length > 0) {
      let updatedPrompt = originalTemplate;
      
      // Replace placeholders with current values
      Object.entries(dynamicValues).forEach(([key, value]) => {
        if (value) {
          updatedPrompt = updatedPrompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
        }
      });
      
      // Update the form
      chatForm.setValue('userPrompt', updatedPrompt, { shouldValidate: false });
    }
  };

  const handleToggleFavorite = (prompt: Prompt) => {
    toggleFavoriteMutation.mutate({
      id: prompt.id,
      isFavorite: !prompt.isFavorite,
    });
  };

  // Store original template separately to avoid conflicts
  const [originalTemplate, setOriginalTemplate] = useState('');

  const filteredPrompts = prompts.filter((prompt: Prompt) => 
    selectedCategory === 'all' || prompt.category === selectedCategory
  );

  const PromptForm = ({ form, onSubmit, isSubmitting }: {
    form: any;
    onSubmit: (data: PromptFormData) => void;
    isSubmitting: boolean;
  }) => {
    const [selectedCategory, setSelectedCategory] = useState(form.getValues('category') || 'Lead Analysis');
    const [showDynamicValues, setShowDynamicValues] = useState(false);
    const [promptTemplate, setPromptTemplate] = useState(form.getValues('promptTemplate') || '');

    // Get dynamic values for selected category
    const categoryDynamicValues = CATEGORY_DYNAMIC_VALUES[selectedCategory as keyof typeof CATEGORY_DYNAMIC_VALUES] || [];

    // Insert dynamic value into prompt template
    const insertDynamicValue = (value: string) => {
      const textarea = document.getElementById('promptTemplate') as HTMLTextAreaElement;
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newValue = promptTemplate.substring(0, start) + value + promptTemplate.substring(end);
        setPromptTemplate(newValue);
        form.setValue('promptTemplate', newValue);
        
        // Set cursor position after inserted value
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + value.length, start + value.length);
        }, 0);
      } else {
        // Fallback: append to end
        const newValue = promptTemplate + value;
        setPromptTemplate(newValue);
        form.setValue('promptTemplate', newValue);
      }
    };

    return (
      <TooltipProvider>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Header with Help */}
            <div className="border-b pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Create New Prompt</h3>
                  <p className="text-sm text-gray-600 mt-1">Design AI prompts with dynamic values for personalized interactions</p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <HelpCircle className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>Create reusable AI prompts with dynamic placeholders. Select a category to see relevant dynamic values you can insert.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>

            {/* Basic Information */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <FormLabel className="text-sm font-medium">Prompt Name</FormLabel>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3 h-3 text-gray-400" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Choose a descriptive name for easy identification</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <FormControl>
                        <Input 
                          placeholder="e.g., Lead Qualification Analysis" 
                          className="h-10"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <FormLabel className="text-sm font-medium">Category</FormLabel>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3 h-3 text-gray-400" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Category determines available dynamic values</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <Select 
                        onValueChange={(value) => {
                          field.onChange(value);
                          setSelectedCategory(value);
                        }} 
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="h-10">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CATEGORIES.map((category) => (
                            <SelectItem key={category} value={category}>
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
                    <div className="flex items-center gap-2">
                      <FormLabel className="text-sm font-medium">Description</FormLabel>
                      <Badge variant="secondary" className="text-xs">Optional</Badge>
                    </div>
                    <FormControl>
                      <Input 
                        placeholder="Brief description of what this prompt does" 
                        className="h-10"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Prompt Template with Dynamic Values */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FormLabel className="text-sm font-medium">Prompt Template</FormLabel>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-3 h-3 text-gray-400" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p>Write your prompt text here. Use dynamic values like {'{leadName}'} to personalize for each interaction.</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDynamicValues(!showDynamicValues)}
                  className="flex items-center gap-2"
                >
                  <Lightbulb className="w-4 h-4" />
                  {showDynamicValues ? 'Hide' : 'Show'} Dynamic Values
                </Button>
              </div>

              {showDynamicValues && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-blue-600" />
                    <h4 className="text-sm font-medium text-blue-900">
                      Available Dynamic Values for {CATEGORY_LABELS[selectedCategory as keyof typeof CATEGORY_LABELS]}
                    </h4>
                  </div>
                  <p className="text-xs text-blue-700">
                    Click any value to insert it into your prompt template at the cursor position.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {categoryDynamicValues.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => insertDynamicValue(item.value)}
                        className="text-left p-3 bg-white border border-blue-200 rounded hover:border-blue-300 hover:bg-blue-25 transition-colors group"
                      >
                        <div className="font-medium text-sm text-blue-800 group-hover:text-blue-900">
                          {item.label}
                        </div>
                        <div className="text-xs text-blue-600 mt-1 font-mono bg-blue-100 px-2 py-1 rounded">
                          {item.value}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          {item.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <FormField
                control={form.control}
                name="promptTemplate"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        id="promptTemplate"
                        placeholder="Write your prompt here. Use dynamic values like {leadName}, {companyName}, etc. to personalize each interaction..."
                        rows={8}
                        className="resize-none font-mono text-sm"
                        value={promptTemplate}
                        onChange={(e) => {
                          setPromptTemplate(e.target.value);
                          field.onChange(e.target.value);
                        }}
                      />
                    </FormControl>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Use {'{'} {'}'} around variable names for dynamic values</span>
                      <span>{promptTemplate.length} characters</span>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* System Prompt */}
            <FormField
              control={form.control}
              name="systemPrompt"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-2">
                    <FormLabel className="text-sm font-medium">System Prompt</FormLabel>
                    <Badge variant="secondary" className="text-xs">Optional</Badge>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-3 h-3 text-gray-400" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p>System instructions that define the AI's behavior and response style</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <FormControl>
                    <Textarea 
                      placeholder="You are a sales assistant specialized in CRM analysis. Provide insights that are actionable and data-driven..."
                      rows={4}
                      className="resize-none text-sm"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Settings */}
            <div className="space-y-4">
              <Separator />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="isFavorite"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 space-y-0">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Star className="w-4 h-4 text-yellow-500" />
                          <FormLabel className="text-sm font-medium">Mark as Favorite</FormLabel>
                        </div>
                        <div className="text-xs text-gray-600">Add to your favorite prompts for quick access</div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isShared"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 space-y-0">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Share2 className="w-4 h-4 text-blue-500" />
                          <FormLabel className="text-sm font-medium">Share with Team</FormLabel>
                        </div>
                        <div className="text-xs text-gray-600">Make this prompt available to all team members</div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => form.reset()}>
                Reset Form
              </Button>
              <Button type="submit" disabled={isSubmitting} className="min-w-[120px]">
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Saving...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Create Prompt
                  </div>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </TooltipProvider>
    );
  };

  return (
    <SPALayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">GrowAI Prompt</h1>
            <p className="text-gray-600">Interact with AI and manage prompt templates</p>
          </div>
          <Dialog open={isCreatePromptDialogOpen} onOpenChange={setIsCreatePromptDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Prompt
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="sr-only">Create New Prompt</DialogTitle>
              </DialogHeader>
              <PromptForm 
                form={promptForm}
                onSubmit={onCreatePromptSubmit}
                isSubmitting={createPromptMutation.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="chat">AI Chat</TabsTrigger>
            <TabsTrigger value="prompts">Prompt Library</TabsTrigger>
            <TabsTrigger value="history">Interaction History</TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Chat Interface */}
              <div className="lg:col-span-2">
                <Card className="min-h-[600px] flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="w-5 h-5" />
                      AI Assistant
                      {defaultConfig && (
                        <Badge variant="outline">
                          {defaultConfig.provider} {defaultConfig.model && `(${defaultConfig.model})`}
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                      {chatMessages.length === 0 && (
                        <div className="text-center text-gray-500 py-8">
                          <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                          <p>Start a conversation with the AI assistant</p>
                        </div>
                      )}
                      {chatMessages.map((message, index) => (
                        <div
                          key={index}
                          className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] p-3 rounded-lg ${
                              message.role === 'user'
                                ? 'bg-blue-500 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{message.content}</p>
                            <div className="text-xs opacity-75 mt-1">
                              {message.timestamp.toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      ))}
                      {isLoadingResponse && (
                        <div className="flex justify-start">
                          <div className="bg-gray-100 text-gray-900 p-3 rounded-lg">
                            <div className="flex items-center gap-2">
                              <div className="animate-pulse">Thinking...</div>
                            </div>
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Input Form */}
                    <Form {...chatForm}>
                      <form onSubmit={chatForm.handleSubmit(onChatSubmit, (errors) => {
                        console.log('Form validation failed:', errors);
                      })} className="flex gap-2 w-full max-w-full">
                        <FormField
                          control={chatForm.control}
                          name="userPrompt"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Textarea
                                  placeholder="Type your message..."
                                  rows={5}
                                  disabled={!defaultConfig || isLoadingResponse}
                                  className="resize-none overflow-auto break-words whitespace-pre-wrap w-full"
                                  style={{ 
                                    wordBreak: 'break-word', 
                                    overflowWrap: 'break-word',
                                    whiteSpace: 'pre-wrap',
                                    maxWidth: '100%'
                                  }}
                                  {...field}
                                />
                              </FormControl>
                              <div className="text-xs text-red-500">
                                {chatForm.formState.errors.userPrompt?.message}
                              </div>
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="submit" 
                          disabled={!defaultConfig || isLoadingResponse}
                          size="sm"
                          onClick={() => {
                            console.log('Button clicked!');
                            console.log('Form errors:', chatForm.formState.errors);
                            console.log('Form values:', chatForm.getValues());
                            console.log('Default config:', defaultConfig);
                          }}
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      </form>
                    </Form>

                    {/* Manual Input Fields Only */}
                    {detectedPlaceholders.length > 0 && (
                      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                          <Target className="w-4 h-4 text-blue-600" />
                          <h4 className="text-sm font-medium text-blue-900">Fill in the Required Values</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {detectedPlaceholders.map((placeholder) => (
                            <div key={placeholder} className="space-y-1">
                              <label className="text-xs text-blue-600 capitalize font-medium">
                                {placeholder.replace(/([A-Z])/g, ' $1').trim()}
                              </label>
                              <Input
                                value={dynamicValues[placeholder] || ''}
                                onChange={(e) => {
                                  const newValues = { ...dynamicValues, [placeholder]: e.target.value };
                                  setDynamicValues(newValues);
                                  
                                  // Immediately update the prompt with new values
                                  if (originalTemplate) {
                                    let updatedPrompt = originalTemplate;
                                    Object.entries(newValues).forEach(([key, value]) => {
                                      if (value) {
                                        updatedPrompt = updatedPrompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
                                      }
                                    });
                                    chatForm.setValue('userPrompt', updatedPrompt, { shouldValidate: false });
                                  }
                                }}
                                className="text-sm"
                                placeholder={`Enter ${placeholder.toLowerCase()}`}
                              />
                            </div>
                          ))}
                        </div>
                        <div className="text-xs text-blue-700 mt-3">
                          Fill in all required values, then click Send to process your prompt.
                        </div>
                      </div>
                    )}

                    {!defaultConfig && (
                      <div className="text-sm text-amber-600 mt-2">
                        ⚠️ No active configuration found. Please configure an LLM provider first.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Quick Prompts */}
              <div>
                <Card className="h-[600px]">
                  <CardHeader>
                    <CardTitle>Quick Prompts</CardTitle>
                    <CardDescription>Click to use a template</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[500px] overflow-y-auto space-y-2 px-4">
                    {prompts.slice(0, 10).map((prompt: Prompt) => (
                      <Button
                        key={prompt.id}
                        variant="outline"
                        className="w-full justify-start text-left h-auto p-3 block overflow-hidden"
                        onClick={() => handleUsePrompt(prompt)}
                        title={`${prompt.name}: ${prompt.description || prompt.promptTemplate}`}
                      >
                        <div className="space-y-1 max-w-full">
                          <div className="font-medium text-sm truncate">
                            {prompt.name}
                          </div>
                          <div className="text-xs text-gray-600 line-clamp-2">
                            {prompt.description || prompt.promptTemplate.substring(0, 80) + '...'}
                          </div>
                        </div>
                      </Button>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="prompts" className="space-y-4">
            {/* Filter Bar */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                <span className="text-sm font-medium">Category:</span>
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Prompts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {isLoadingPrompts ? (
                <div className="col-span-full text-center py-8">
                  <div className="text-gray-500">Loading prompts...</div>
                </div>
              ) : filteredPrompts.length === 0 ? (
                <div className="col-span-full text-center py-8">
                  <div className="text-gray-500">No prompts found</div>
                </div>
              ) : (
                filteredPrompts.map((prompt: Prompt) => (
                  <Card key={prompt.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg line-clamp-1">{prompt.name}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {CATEGORY_LABELS[prompt.category as keyof typeof CATEGORY_LABELS]}
                            </Badge>
                            {prompt.isFavorite && (
                              <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            )}
                            {prompt.isShared && (
                              <Share2 className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleFavorite(prompt)}
                        >
                          <Heart className={`w-4 h-4 ${prompt.isFavorite ? 'text-red-500 fill-current' : ''}`} />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {prompt.description && (
                        <p className="text-sm text-gray-600 line-clamp-2">{prompt.description}</p>
                      )}
                      <div className="text-xs text-gray-500 space-y-1">
                        <div>Usage: {prompt.usageCount} times</div>
                        {prompt.lastUsed && (
                          <div>Last used: {new Date(prompt.lastUsed).toLocaleDateString()}</div>
                        )}
                      </div>
                      <Separator />
                      <div className="flex justify-between items-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUsePrompt(prompt)}
                        >
                          Use Prompt
                        </Button>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(prompt)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deletePromptMutation.mutate(prompt.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="space-y-4">
              {interactions.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <div className="text-gray-500">No interactions yet</div>
                  </CardContent>
                </Card>
              ) : (
                interactions.map((interaction: Interaction) => (
                  <Card key={interaction.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">
                            {interaction.promptName || "Direct Message"}
                          </CardTitle>
                          {interaction.provider && (
                            <Badge variant="outline">
                              {interaction.provider} {interaction.model && `(${interaction.model})`}
                            </Badge>
                          )}
                          {interaction.promptCategory && (
                            <Badge variant="secondary">
                              {CATEGORY_LABELS[interaction.promptCategory as keyof typeof CATEGORY_LABELS]}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm text-gray-500">
                            {new Date(interaction.createdAt).toLocaleString()}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteInteractionId(interaction.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">User:</div>
                        <div className="text-sm bg-gray-50 p-3 rounded">
                          {interaction.userPrompt}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">AI Response:</div>
                        <div className="text-sm bg-blue-50 p-3 rounded">
                          {interaction.aiResponse}
                        </div>
                      </div>
                      {(interaction.tokensUsed || interaction.responseTime) && (
                        <div className="flex gap-4 text-xs text-gray-500">
                          {interaction.tokensUsed && (
                            <span>Tokens: {interaction.tokensUsed.toLocaleString()}</span>
                          )}
                          {interaction.responseTime && (
                            <span>Response Time: {interaction.responseTime}ms</span>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Edit Dialog */}
        <Dialog open={isEditPromptDialogOpen} onOpenChange={setIsEditPromptDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Prompt</DialogTitle>
            </DialogHeader>
            <PromptForm 
              form={promptForm}
              onSubmit={onEditPromptSubmit}
              isSubmitting={updatePromptMutation.isPending}
            />
          </DialogContent>
        </Dialog>

        {/* Delete Interaction Confirmation Dialog */}
        <AlertDialog open={deleteInteractionId !== null} onOpenChange={(open) => !open && setDeleteInteractionId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <AlertDialogTitle className="text-red-900">
                  Delete Interaction?
                </AlertDialogTitle>
              </div>
              <AlertDialogDescription className="space-y-3">
                <p>This action will permanently remove this AI interaction from your history.</p>
                <div>
                  <p className="font-medium text-gray-900 mb-2">This action will permanently remove:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li className="text-sm text-gray-700">The entire conversation (prompt and AI response) will be permanently deleted</li>
                    <li className="text-sm text-gray-700">Usage statistics and token consumption data will be removed</li>
                    <li className="text-sm text-gray-700">This action cannot be undone</li>
                    <li className="text-sm text-gray-700">Related analytics data will be updated accordingly</li>
                  </ul>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleteInteractionMutation.isPending}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteInteractionId) {
                    deleteInteractionMutation.mutate(deleteInteractionId);
                    setDeleteInteractionId(null);
                  }
                }}
                disabled={deleteInteractionMutation.isPending}
                className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
              >
                {deleteInteractionMutation.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </SPALayout>
  );
}