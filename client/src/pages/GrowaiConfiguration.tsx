import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Settings, TestTube, Trash2, Edit, CheckCircle, XCircle, Brain, Star, HelpCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { SPALayout } from "@/components/layout/SPALayout";

// Form validation schema
const configurationSchema = z.object({
  provider: z.string().min(1, "Provider is required"),
  apiKey: z.string().min(1, "API Key is required"),
  model: z.string().optional(),
  isActive: z.boolean(),
  isDefault: z.boolean(),
  maxTokens: z.number().int().min(100).max(10000),
  temperature: z.number().min(0).max(2),
});

type ConfigurationFormData = z.infer<typeof configurationSchema>;

interface Configuration {
  id: number;
  provider: string;
  apiKey: string;
  model?: string;
  isActive: boolean;
  isDefault: boolean;
  maxTokens: number;
  temperature: number;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI", models: ["gpt-4o", "gpt-4", "gpt-3.5-turbo"] },
  { value: "anthropic", label: "Anthropic (Claude)", models: ["claude-sonnet-4-20250514", "claude-3-7-sonnet-20250219", "claude-3-5-sonnet-20241022"] },
  { value: "gemini", label: "Google Gemini", models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-1.5-pro"] },
  { value: "perplexity", label: "Perplexity", models: ["sonar-pro", "sonar", "sonar-reasoning", "sonar-reasoning-pro", "sonar-deep-research"] },
];

const ConfigurationForm = ({ form, onSubmit, isSubmitting }: {
  form: any;
  onSubmit: (data: ConfigurationFormData) => void;
  isSubmitting: boolean;
}) => {
  const getProviderModels = (provider: string) => {
    return PROVIDER_OPTIONS.find(p => p.value === provider)?.models || [];
  };

  return (
    <Form {...form}>
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-start gap-3">
          <Brain className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-blue-900 mb-1">AI Provider Setup</h3>
            <p className="text-xs text-blue-700">
              Configure your AI service to enable intelligent lead analysis, automated insights, and smart recommendations throughout your CRM.
            </p>
          </div>
        </div>
      </div>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="provider"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-2">
                  <FormLabel>AI Provider</FormLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-gray-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">Choose your AI service provider:<br/>
                        <strong>OpenAI:</strong> GPT models, versatile<br/>
                        <strong>Anthropic:</strong> Claude, great for analysis<br/>
                        <strong>Google Gemini:</strong> Multimodal capabilities<br/>
                        <strong>Perplexity:</strong> Real-time web data</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select LLM provider" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PROVIDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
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
            name="model"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-2">
                  <FormLabel>AI Model (Optional)</FormLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-gray-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">Specific AI model version. Leave blank to use the provider's default model. Newer models typically offer better performance.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select model" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {getProviderModels(form.watch("provider")).map((model) => (
                      <SelectItem key={model} value={model}>
                        {model}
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
          name="apiKey"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center gap-2">
                <FormLabel>API Key</FormLabel>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-4 h-4 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="text-sm">Your secret API key from the AI provider. This key authenticates requests and tracks usage. Keep it secure and never share it.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <FormControl>
                <Input type="password" placeholder="Enter your API key" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="maxTokens"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-2">
                  <FormLabel>Max Tokens</FormLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-gray-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">Maximum length of AI responses (words/phrases). Higher values allow longer responses but cost more. Range: 100-10,000.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <FormControl>
                  <Input 
                    type="number" 
                    min={100} 
                    max={10000} 
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="temperature"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-2">
                  <FormLabel>Temperature</FormLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-gray-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">Controls AI creativity. Lower values (0.0-0.3) = more focused, consistent responses. Higher values (0.7-1.0) = more creative, varied responses.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <FormControl>
                  <Input 
                    type="number" 
                    step="0.1" 
                    min={0} 
                    max={2} 
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="bg-gray-50 rounded-lg p-6 space-y-4">
          <h4 className="text-sm font-medium text-gray-900">Configuration Settings</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between bg-white rounded-lg p-4 border">
                  <div className="space-y-1">
                    <FormLabel className="text-sm font-medium text-gray-900">Active Configuration</FormLabel>
                    <p className="text-xs text-gray-600">Enable this configuration for use</p>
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

            <FormField
              control={form.control}
              name="isDefault"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between bg-white rounded-lg p-4 border">
                  <div className="space-y-1">
                    <FormLabel className="text-sm font-medium text-gray-900">Default Provider</FormLabel>
                    <p className="text-xs text-gray-600">Use as primary AI provider</p>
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
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button 
            type="submit" 
            disabled={isSubmitting}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-8"
          >
            {isSubmitting ? (
              <>
                <Settings className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Save Configuration
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

function GrowaiConfiguration() {
  const [selectedConfig, setSelectedConfig] = useState<Configuration | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [testingConfigId, setTestingConfigId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch configurations
  const { data: configurations = [], isLoading } = useQuery<Configuration[]>({
    queryKey: ['/api/growai/configurations'],
  });

  // Create configuration mutation
  const createMutation = useMutation({
    mutationFn: (data: ConfigurationFormData) => 
      apiRequest('/api/growai/configurations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/configurations'] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Configuration created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create configuration",
        variant: "destructive",
      });
    },
  });

  // Update configuration mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ConfigurationFormData> }) =>
      apiRequest(`/api/growai/configurations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/configurations'] });
      setIsEditDialogOpen(false);
      setSelectedConfig(null);
      toast({
        title: "Success",
        description: "Configuration updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update configuration",
        variant: "destructive",
      });
    },
  });

  // Delete configuration mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/growai/configurations/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/growai/configurations'] });
      toast({
        title: "Success",
        description: "Configuration deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete configuration",
        variant: "destructive",
      });
    },
  });

  // Test configuration mutation
  const testMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/growai/configurations/${id}/test`, {
        method: 'POST',
      }),
    onSuccess: (result) => {
      setTestingConfigId(null);
      toast({
        title: result.success ? "Test Successful" : "Test Failed",
        description: result.success 
          ? `Connection successful (${result.responseTime}ms)` 
          : result.error || "Test failed",
        variant: result.success ? "default" : "destructive",
      });
    },
    onError: (error: any) => {
      setTestingConfigId(null);
      toast({
        title: "Test Failed",
        description: error.message || "Failed to test configuration",
        variant: "destructive",
      });
    },
  });

  const createForm = useForm<ConfigurationFormData>({
    resolver: zodResolver(configurationSchema),
    defaultValues: {
      provider: "",
      apiKey: "",
      model: "",
      isActive: true,
      isDefault: false,
      maxTokens: 2000,
      temperature: 0.7,
    },
  });

  const editForm = useForm<ConfigurationFormData>({
    resolver: zodResolver(configurationSchema),
  });

  const onCreateSubmit = (data: ConfigurationFormData) => {
    // Ensure proper data types for API - temperature must be string for numeric DB field
    const processedData = {
      ...data,
      temperature: String(data.temperature), // Convert to string for numeric DB field
      maxTokens: Number(data.maxTokens), // Ensure it's a number
      model: data.model || undefined, // Convert empty string to undefined
    };
    
    console.log('Submitting configuration data:', processedData);
    createMutation.mutate(processedData);
  };

  const onEditSubmit = (data: ConfigurationFormData) => {
    if (selectedConfig) {
      // Process data same as create
      const processedData = {
        ...data,
        temperature: String(data.temperature), // Convert to string for numeric DB field
        maxTokens: Number(data.maxTokens), // Ensure it's a number
        model: data.model || undefined, // Convert empty string to undefined
      };
      updateMutation.mutate({ id: selectedConfig.id, data: processedData });
    }
  };

  const handleEdit = (config: Configuration) => {
    setSelectedConfig(config);
    editForm.reset({
      provider: config.provider,
      apiKey: config.apiKey,
      model: config.model || "",
      isActive: config.isActive,
      isDefault: config.isDefault,
      maxTokens: Number(config.maxTokens),
      temperature: Number(config.temperature), // Ensure temperature is converted to number
    });
    setIsEditDialogOpen(true);
  };

  const handleTest = (configId: number) => {
    setTestingConfigId(configId);
    testMutation.mutate(configId);
  };

  const getProviderLabel = (provider: string) => {
    return PROVIDER_OPTIONS.find(p => p.value === provider)?.label || provider;
  };

  return (
    <SPALayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        {/* Header Section */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">GrowAI Configuration</h1>
                  <p className="text-sm text-gray-600 mt-1">Configure LLM providers for AI-powered CRM features</p>
                </div>
              </div>
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Configuration
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-semibold text-gray-900">Add LLM Configuration</DialogTitle>
                    <DialogDescription className="text-sm text-gray-600 mt-2">
                      Configure a new AI provider for enhanced CRM capabilities
                    </DialogDescription>
                  </DialogHeader>
                  <ConfigurationForm 
                    form={createForm}
                    onSubmit={onCreateSubmit}
                    isSubmitting={createMutation.isPending}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 py-8">

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-200">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600 uppercase tracking-wide">Total Configurations</CardTitle>
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Settings className="w-4 h-4 text-blue-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{configurations.length}</div>
                <p className="text-xs text-gray-500 mt-1">LLM providers configured</p>
              </CardContent>
            </Card>
            
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-200">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600 uppercase tracking-wide">Active Configurations</CardTitle>
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">
                  {configurations.filter((c: Configuration) => c.isActive).length}
                </div>
                <p className="text-xs text-gray-500 mt-1">Ready for use</p>
              </CardContent>
            </Card>
            
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-200">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-gray-600 uppercase tracking-wide">Default Provider</CardTitle>
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Star className="w-4 h-4 text-purple-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold text-gray-900 capitalize">
                  {configurations.find((c: Configuration) => c.isDefault)?.provider || "None"}
                </div>
                <p className="text-xs text-gray-500 mt-1">Primary AI provider</p>
              </CardContent>
            </Card>
          </div>

        {/* Configurations List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Settings className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-3" />
                <div className="text-sm text-gray-500">Loading configurations...</div>
              </div>
            </div>
          ) : configurations.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Settings className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Configurations Yet</h3>
              <p className="text-gray-600 mb-4">Get started by adding your first LLM configuration to unlock AI-powered features.</p>
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Configuration
              </Button>
            </div>
          ) : (
            configurations.map((config: Configuration) => (
              <Card key={config.id} className="border-0 shadow-md hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        config.provider === 'openai' ? 'bg-green-100' :
                        config.provider === 'anthropic' ? 'bg-orange-100' :
                        config.provider === 'google' ? 'bg-blue-100' :
                        config.provider === 'perplexity' ? 'bg-purple-100' : 'bg-gray-100'
                      }`}>
                        <Settings className={`w-5 h-5 ${
                          config.provider === 'openai' ? 'text-green-600' :
                          config.provider === 'anthropic' ? 'text-orange-600' :
                          config.provider === 'google' ? 'text-blue-600' :
                          config.provider === 'perplexity' ? 'text-purple-600' : 'text-gray-600'
                        }`} />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-semibold text-gray-900">
                          {getProviderLabel(config.provider)}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          {config.isDefault && (
                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-200">
                              <Star className="w-3 h-3 mr-1" />
                              Default
                            </Badge>
                          )}
                          {config.isActive ? (
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-gray-500 border-gray-200 bg-gray-50">
                              <XCircle className="w-3 h-3 mr-1" />
                              Inactive
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTest(config.id)}
                        disabled={testingConfigId === config.id}
                        className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                      >
                        <TestTube className="w-4 h-4 mr-1" />
                        {testingConfigId === config.id ? "Testing..." : "Test"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(config)}
                        className="hover:bg-gray-50"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteMutation.mutate(config.id)}
                        disabled={deleteMutation.isPending}
                        className="hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Model</div>
                      <div className="font-medium text-gray-900">{config.model || "Default"}</div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Max Tokens</div>
                      <div className="font-medium text-gray-900">{config.maxTokens.toLocaleString()}</div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Temperature</div>
                      <div className="font-medium text-gray-900">{config.temperature}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
                    <span>Created: {new Date(config.createdAt).toLocaleDateString()}</span>
                    <span>Updated: {new Date(config.updatedAt).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
        </div>

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Configuration</DialogTitle>
              <DialogDescription>
                Update the AI provider configuration settings
              </DialogDescription>
            </DialogHeader>
            <ConfigurationForm 
              form={editForm}
              onSubmit={onEditSubmit}
              isSubmitting={updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>
    </SPALayout>
  );
}

export default GrowaiConfiguration;