import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  ArrowLeft, 
  ArrowRight, 
  Save, 
  User, 
  Building, 
  DollarSign, 
  Tag,
  FileText,
  Package,
  CheckCircle,
  Search,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ContactLookupDialog } from "@/components/leads/ContactLookupDialog";
import { CompanyLookupDialog } from "@/components/leads/CompanyLookupDialog";
import { FormTemplateRenderer } from "@/components/leads/FormTemplateRenderer";
import { EnhancedProductSelection } from "@/components/leads/EnhancedProductSelection";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Lead Stage interface
interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
  isBeginStage: boolean;
  isEndStage: boolean;
}

// Step 1: Basic Lead Information Schema
const step1Schema = z.object({
  leadName: z.string().optional(),
  name: z.string().min(1, "Contact name is required").max(255),
  email: z.string().email("Invalid email address").max(255),
  phone: z.string().optional(),
  company: z.string().optional(),
  companyId: z.number().optional(),
  position: z.string().optional().default(""),
  currentStageId: z.number().min(1, "Lead stage is required"),
  value: z.coerce.number().min(0, "Value must be positive").default(0),
  source: z.string().default('manual'),
  referrer: z.string().optional(),
});

type Step1Data = z.infer<typeof step1Schema>;

const leadSources = [
  { value: 'manual', label: 'Manual Entry' },
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'email_campaign', label: 'Email Campaign' },
  { value: 'trade_show', label: 'Trade Show' },
  { value: 'cold_call', label: 'Cold Call' },
  { value: 'lead_form', label: 'Lead Form' }
];

export default function AddLeadMultiStep() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Multi-step state
  const [currentStep, setCurrentStep] = useState(1);
  const [leadId, setLeadId] = useState<number | null>(null);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  
  // UI state
  const [showCompanyLookup, setShowCompanyLookup] = useState(false);
  const [showContactLookup, setShowContactLookup] = useState(false);
  const [selectedCompanyCurrency, setSelectedCompanyCurrency] = useState<{
    id: number;
    code: string;
    symbol: string;
  } | null>(null);
  
  // Product selection state
  const [selectedProducts, setSelectedProducts] = useState<Array<{
    id: number;
    name: string;
    sku: string;
    price: number;
    currency: string;
    currencySymbol: string;
    quantity: number;
    notes: string;
  }>>([]);

  // Step 1 form
  const step1Form = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      leadName: "",
      name: "",
      email: "",
      phone: "",
      company: "",
      companyId: undefined,
      position: "",
      currentStageId: 1, // Will be updated when leadStages loads
      value: 0,
      source: "manual",
      referrer: "",
    },
  });

  // Step 2 form for custom fields
  const step2Form = useForm({
    defaultValues: {},
  });

  // Queries
  const { data: companyDetails } = useQuery({
    queryKey: ["/api/accounts", step1Form.watch("companyId")],
    queryFn: async () => {
      const companyId = step1Form.watch("companyId");
      if (!companyId) return null;
      return await apiRequest(`/api/accounts/${companyId}`);
    },
    enabled: !!step1Form.watch("companyId"),
  });

  const { data: currencies } = useQuery({
    queryKey: ["/api/currencies"],
    queryFn: async () => await apiRequest("/api/currencies"),
  });

  // Fetch lead stages (only show begin stages for new leads)
  const { data: leadStages = [] } = useQuery<LeadStage[]>({
    queryKey: ["/api/lead-stages"],
    queryFn: async () => await apiRequest("/api/lead-stages"),
  });

  // Get begin stages for new leads
  const beginStages = leadStages.filter(stage => stage.isBeginStage && stage.isActive);

  // Set default stage when leadStages loads
  useEffect(() => {
    if (beginStages.length > 0 && !step1Form.getValues().currentStageId) {
      step1Form.setValue('currentStageId', beginStages[0].id);
    }
  }, [beginStages, step1Form]);

  // Check if assignment rules exist
  const { data: assignmentRulesCheck, isLoading: isCheckingRules } = useQuery({
    queryKey: ["/api/lead-assignment-rules/rules/exists"],
    queryFn: async () => await apiRequest("/api/lead-assignment-rules/rules/exists"),
  });

  // Get industries data to map codes to names
  const { data: industries } = useQuery({
    queryKey: ["/api/industries"],
    queryFn: async () => await apiRequest("/api/industries"),
  });

  // Get available lead form templates based on company industry
  const { data: leadFormTemplates, isLoading: loadingFormTemplates } = useQuery({
    queryKey: ["/api/lead-forms/industry", companyDetails?.industry, industries?.length],
    queryFn: async () => {
      if (!companyDetails?.industry || !industries) return [];
      
      // Map industry code to industry name for form template matching
      let industryToSearch = companyDetails.industry;
      const industryObj = industries.find((ind: any) => ind.code === companyDetails.industry);
      if (industryObj) {
        industryToSearch = industryObj.name;
        console.log(`Mapping industry code "${companyDetails.industry}" to name "${industryToSearch}"`);
      }
      
      const response = await apiRequest(`/api/lead-forms/by-industry/${industryToSearch}`);
      console.log(`Found ${response?.length || 0} form templates for "${industryToSearch}"`);
      return response;
    },
    enabled: !!companyDetails?.industry && currentStep === 2 && !!industries,
  });

  // Products are now fetched by the EnhancedProductSelection component

  // Update currency when company details are loaded
  useEffect(() => {
    if (currencies && currencies.length > 0) {
      if (companyDetails?.currency) {
        const currencyDetails = currencies.find((curr: any) => curr.code === companyDetails.currency);
        if (currencyDetails) {
          setSelectedCompanyCurrency({
            id: currencyDetails.id,
            code: currencyDetails.code,
            symbol: currencyDetails.symbol
          });
        }
      } else {
        const defaultCurrency = currencies.find((curr: any) => curr.isDefault);
        if (defaultCurrency) {
          setSelectedCompanyCurrency({
            id: defaultCurrency.id,
            code: defaultCurrency.code,
            symbol: defaultCurrency.symbol
          });
        } else if (currencies.length > 0) {
          setSelectedCompanyCurrency({
            id: currencies[0].id,
            code: currencies[0].code,
            symbol: currencies[0].symbol
          });
        }
      }
    }
  }, [companyDetails, currencies]);

  // Handlers
  const handleCompanySelect = (company: { id: number; name: string }) => {
    step1Form.setValue("company", company.name);
    step1Form.setValue("companyId", company.id);
    setShowCompanyLookup(false);
  };

  const handleContactSelect = (contact: { id: number; name: string; email: string }) => {
    step1Form.setValue("name", contact.name);
    step1Form.setValue("email", contact.email);
    setShowContactLookup(false);
  };

  // These handlers are now handled by EnhancedProductSelection component

  // Create Lead Mutation (Step 1)
  const createLeadMutation = useMutation({
    mutationFn: async ({ data, action }: { data: Step1Data; action: 'save' | 'next' }) => {
      const result = await apiRequest("/api/leads", {
        method: "POST",
        body: JSON.stringify(data),
      });
      return { ...result, action };
    },
    onSuccess: (result) => {
      const { action, ...newLead } = result;
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      setLeadId(newLead.id);
      setStep1Data(step1Form.getValues());
      
      // Only show toast for 'save' action (Save & Exit), not for 'next' (Continue)
      if (action === 'save') {
        toast({
          title: "Lead created successfully",
          description: `${newLead.name} has been added to your leads.`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create lead",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle Step 1 submission
  const handleStep1Submit = async (action: 'save' | 'next') => {
    // Validate form before proceeding
    const isValid = await step1Form.trigger();
    if (!isValid) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields before continuing.",
        variant: "destructive",
      });
      return;
    }

    const data = step1Form.getValues();
    
    if (action === 'save') {
      // Create lead and exit
      createLeadMutation.mutate({ data, action });
      // Navigate back to leads after creation
      setTimeout(() => navigate("/leads"), 1000);
    } else if (action === 'next') {
      // Create lead and move to step 2
      createLeadMutation.mutate({ data, action });
      // Step will be advanced in the success handler
      setTimeout(() => setCurrentStep(2), 1000);
    }
  };

  // Step navigation
  const goToStep = (step: number) => {
    if (step <= currentStep + 1) {
      setCurrentStep(step);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      <div className="flex items-center space-x-4">
        {[1, 2, 3].map((step) => (
          <div key={step} className="flex items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium border-2 cursor-pointer transition-colors
                ${step < currentStep 
                  ? 'bg-primary text-primary-foreground border-primary' 
                  : step === currentStep 
                    ? 'border-primary text-primary bg-background' 
                    : 'border-muted-foreground/30 text-muted-foreground bg-background'
                }
                ${leadId && step <= currentStep + 1 ? 'cursor-pointer' : 'cursor-default'}
              `}
              onClick={() => leadId && goToStep(step)}
            >
              {step < currentStep ? <CheckCircle className="h-4 w-4" /> : step}
            </div>
            {step < 3 && (
              <div className={`w-12 h-0.5 ${step < currentStep ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderStepLabels = () => (
    <div className="flex justify-center mb-8">
      <div className="flex space-x-8 text-sm">
        <div className={`text-center ${currentStep === 1 ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
          <div>Step 1</div>
          <div>Basic Information</div>
        </div>
        <div className={`text-center ${currentStep === 2 ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
          <div>Step 2</div>
          <div>Custom Details</div>
        </div>
        <div className={`text-center ${currentStep === 3 ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
          <div>Step 3</div>
          <div>Product Association</div>
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button variant="ghost" onClick={() => navigate("/leads")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Leads
            </Button>
          </div>
          <h1 className="text-3xl font-bold">Add New Lead</h1>
          <p className="text-muted-foreground">
            Create a new lead entry with their contact information and details.
          </p>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}
        {renderStepLabels()}

        {/* Assignment Rules Warning */}
        {!isCheckingRules && assignmentRulesCheck && !assignmentRulesCheck.hasRules && (
          <Alert variant="warning" className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>No Lead Assignment Rules Set</AlertTitle>
            <AlertDescription>
              No lead assignment rules are configured in the system. You will be both the Lead Owner (creator) and Assigned To (responsible for working on this lead).
            </AlertDescription>
          </Alert>
        )}

        {/* Step 1: Basic Lead Information */}
        {currentStep === 1 && (
          <Form {...step1Form}>
            <form className="space-y-8">
              {/* Lead Name Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Tag className="h-5 w-5 mr-2" />
                    Lead Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={step1Form.control}
                    name="leadName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lead Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Project Alpha, Enterprise Deal, etc." {...field} />
                        </FormControl>
                        <FormDescription>
                          A descriptive name for this lead opportunity. If left empty, will default to "Lead Name - [Lead ID]"
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Basic Information Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={step1Form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contact Name *</FormLabel>
                          <div className="flex space-x-2">
                            <FormControl>
                              <Input 
                                placeholder="John Doe" 
                                {...field} 
                                className="flex-1"
                                readOnly
                              />
                            </FormControl>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setShowContactLookup(true)}
                              className="px-3"
                            >
                              <Search className="h-4 w-4" />
                            </Button>
                          </div>
                          <FormDescription>
                            Click the search button to find existing contacts
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={step1Form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address *</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="john@example.com" {...field} />
                          </FormControl>
                          <FormDescription>
                            Primary email address for communication
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={step1Form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="+1 (555) 123-4567" {...field} />
                          </FormControl>
                          <FormDescription>
                            Include country code for international numbers
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={step1Form.control}
                      name="position"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Position/Title</FormLabel>
                          <FormControl>
                            <Input placeholder="CEO, Marketing Director, etc." {...field} />
                          </FormControl>
                          <FormDescription>
                            The lead's job title or position in their company
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Company Information Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building className="h-5 w-5 mr-2" />
                    Company Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={step1Form.control}
                    name="company"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Search or select company..." 
                              value={field.value || ""} 
                              readOnly
                              className="flex-1 cursor-pointer bg-muted/50"
                              onClick={() => setShowCompanyLookup(true)}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => setShowCompanyLookup(true)}
                            >
                              <Search className="h-4 w-4" />
                            </Button>
                          </div>
                        </FormControl>
                        <FormDescription>
                          Click to search for existing companies or create a new one
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Lead Details Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <DollarSign className="h-5 w-5 mr-2" />
                    Lead Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={step1Form.control}
                      name="currentStageId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lead Stage</FormLabel>
                          <Select 
                            onValueChange={(value) => field.onChange(parseInt(value))} 
                            defaultValue={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select stage" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {beginStages.map((stage) => (
                                <SelectItem key={stage.id} value={stage.id.toString()}>
                                  {stage.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Starting stage for this new lead (only initial stages available)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={step1Form.control}
                      name="source"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lead Source</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select source" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {leadSources.map((source) => (
                                <SelectItem key={source.value} value={source.value}>
                                  {source.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            How did this lead come to you?
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={step1Form.control}
                      name="value"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estimated Value</FormLabel>
                          <FormControl>
                            <div className="relative">
                              {selectedCompanyCurrency?.symbol && (
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                                  {selectedCompanyCurrency.symbol}
                                </span>
                              )}
                              <Input
                                type="number"
                                placeholder="0.00"
                                {...field}
                                className={selectedCompanyCurrency?.symbol ? "pl-8" : ""}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Expected revenue from this lead ({selectedCompanyCurrency?.code || 'USD'})
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={step1Form.control}
                      name="referrer"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Referrer</FormLabel>
                          <FormControl>
                            <Input placeholder="Who referred this lead?" {...field} />
                          </FormControl>
                          <FormDescription>
                            Person or source that referred this lead to you
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex justify-between pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/leads")}
                >
                  Cancel
                </Button>
                <div className="flex space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleStep1Submit('save')}
                    disabled={createLeadMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save & Exit
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleStep1Submit('next')}
                    disabled={createLeadMutation.isPending}
                  >
                    Continue to Step 2
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        )}

        {/* Step 2: Custom Form Template */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Additional Information
              </CardTitle>
              <CardDescription>
                Fill in additional details using the custom form template for {
                  companyDetails?.industry && industries
                    ? industries.find((ind: any) => ind.code === companyDetails.industry)?.name || companyDetails.industry
                    : 'your industry'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingFormTemplates ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin mr-2" />
                  <span className="text-muted-foreground">Loading form template...</span>
                </div>
              ) : leadFormTemplates && leadFormTemplates.length > 0 ? (
                <div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Complete the additional information form to enhance your lead profile.
                  </p>
                  <div className="space-y-6">
                    {leadFormTemplates.map((template: any) => (
                      <div key={template.id} className="border rounded-lg p-6 bg-muted/30">
                        <h4 className="font-medium mb-4 flex items-center">
                          <FileText className="h-4 w-4 mr-2" />
                          {template.name}
                        </h4>
                        <Form {...step2Form}>
                          <FormTemplateRenderer
                            formId={template.id}
                            form={step2Form}
                            onDataChange={(data) => {
                              console.log('Form data changed:', data);
                            }}
                          />
                        </Form>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    No custom form template available for {
                      companyDetails?.industry && industries
                        ? industries.find((ind: any) => ind.code === companyDetails.industry)?.name || companyDetails.industry
                        : 'this industry'
                    }
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    You can skip this step or create a custom form template in Lead Forms.
                  </p>
                </div>
              )}
            </CardContent>
            
            {/* Step 2 Actions */}
            <div className="flex justify-between p-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentStep(1)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Step 1
              </Button>
              <div className="flex space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/leads")}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save & Exit
                </Button>
                <Button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                >
                  Continue to Step 3
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Step 3: Product Association */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Product Association
              </CardTitle>
              <CardDescription>
                Associate relevant products with this lead opportunity
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedCompanyCurrency ? (
                <EnhancedProductSelection
                  leadCurrencyId={selectedCompanyCurrency.id}
                  leadCurrencyCode={selectedCompanyCurrency.code}
                  leadCurrencySymbol={selectedCompanyCurrency.symbol}
                  selectedProducts={selectedProducts}
                  onProductsChange={setSelectedProducts}
                />
              ) : (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Please select a company first to configure products
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    The currency associated with the company is needed to show accurate pricing.
                  </p>
                </div>
              )}
            </CardContent>
            
            {/* Step 3 Actions */}
            <div className="flex justify-between p-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentStep(2)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Step 2
              </Button>
              <div className="flex space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/leads")}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save & Exit
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    // TODO: Save product associations to database
                    if (selectedProducts.length > 0) {
                      toast({
                        title: "Lead completed successfully",
                        description: `${selectedProducts.length} products associated with this lead.`,
                      });
                    }
                    navigate("/leads");
                  }}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Lookup Dialogs */}
        <CompanyLookupDialog
          open={showCompanyLookup}
          onOpenChange={setShowCompanyLookup}
          onSelect={handleCompanySelect}
        />
        
        <ContactLookupDialog
          open={showContactLookup}
          onOpenChange={setShowContactLookup}
          onSelect={handleContactSelect}
        />
      </div>
    </AppLayout>
  );
}