import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  Loader2
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ContactLookupDialog } from "@/components/leads/ContactLookupDialog";
import { CompanyLookupDialog } from "@/components/leads/CompanyLookupDialog";
import { FormTemplateRenderer } from "@/components/leads/FormTemplateRenderer";
import { EnhancedProductSelection } from "@/components/leads/EnhancedProductSelection";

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
  assignedTo: z.number().optional(),
  assignmentReason: z.string().optional(),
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

export default function EditLeadMultiStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Multi-step state
  const [currentStep, setCurrentStep] = useState(1);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  
  // UI state
  const [showCompanyLookup, setShowCompanyLookup] = useState(false);
  const [showContactLookup, setShowContactLookup] = useState(false);
  const [selectedCompanyCurrency, setSelectedCompanyCurrency] = useState<{
    code: string;
    symbol: string;
  }>({ code: '', symbol: '' });
  
  // Product selection state
  const [selectedProducts, setSelectedProducts] = useState<Array<{
    id: number;
    name: string;
    sku: string;
    price: number;
    currency: string;
    currencySymbol?: string;
    quantity: number;
    notes: string;
  }>>([]);
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [showProductDetails, setShowProductDetails] = useState<number | null>(null);

  // Fetch existing lead data
  const { data: lead, isLoading } = useQuery({
    queryKey: ["/api/leads", id],
    queryFn: async () => {
      if (!id) throw new Error("Lead ID is required");
      return await apiRequest(`/api/leads/${id}`);
    },
    enabled: !!id,
  });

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
      currentStageId: 1,
      value: 0,
      source: "manual",
      referrer: "",
      assignedTo: undefined,
      assignmentReason: "",
    },
  });

  // Step 2 form for custom fields
  const step2Form = useForm({
    defaultValues: {},
  });

  // Populate form with existing lead data
  useEffect(() => {
    if (lead) {
      step1Form.reset({
        leadName: lead.leadName || "",
        name: lead.name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        company: lead.company || "",
        companyId: lead.companyId || undefined,
        position: lead.position || "",
        currentStageId: lead.currentStageId || 1,
        value: lead.value || 0,
        source: lead.source || "manual",
        referrer: lead.referrer || "",
        assignedTo: lead.assignedTo || undefined,
        assignmentReason: "",
      });
      setStep1Data(step1Form.getValues());

      // Populate Step 2 form with existing custom field data
      if (lead.formData) {
        step2Form.reset(lead.formData);
      }

      // Populate Step 3 with existing associated products
      if (lead.associatedProducts && Array.isArray(lead.associatedProducts)) {
        setSelectedProducts(lead.associatedProducts);
      }
    }
  }, [lead, step1Form, step2Form]);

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

  // Fetch lead stages for display purposes
  const { data: leadStages = [] } = useQuery<LeadStage[]>({
    queryKey: ["/api/lead-stages"],
    queryFn: async () => await apiRequest("/api/lead-stages"),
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

  // Get all users for assignment
  const { data: users } = useQuery({
    queryKey: ["/api/users"],
    queryFn: async () => await apiRequest("/api/users"),
  });

  // Get lead owner information for display
  const { data: leadOwnerInfo } = useQuery({
    queryKey: ["/api/users", lead?.leadOwner],
    queryFn: async () => {
      if (!lead?.leadOwner) return null;
      return await apiRequest(`/api/users/${lead.leadOwner}`);
    },
    enabled: !!lead?.leadOwner,
  });

  // Get assigned user information for display
  const { data: assignedToInfo } = useQuery({
    queryKey: ["/api/users", lead?.assignedTo],
    queryFn: async () => {
      if (!lead?.assignedTo) return null;
      return await apiRequest(`/api/users/${lead.assignedTo}`);
    },
    enabled: !!lead?.assignedTo,
  });

  // Get available products
  // Get company currency ID for currency-aware products
  const companyCurrencyId = companyDetails?.currency ? 
    currencies?.find((c: any) => c.code === companyDetails.currency)?.id : 
    undefined;

  const { data: products } = useQuery({
    queryKey: ["/api/products/with-pricing", companyCurrencyId],
    queryFn: async () => {
      if (companyCurrencyId) {
        return await apiRequest(`/api/products/with-pricing?currencyId=${companyCurrencyId}`);
      } else {
        return await apiRequest("/api/products");
      }
    },
    enabled: currentStep === 3 && !!companyDetails,
  });

  // Update currency when company details are loaded
  useEffect(() => {
    if (currencies && currencies.length > 0) {
      if (companyDetails?.currency) {
        const currencyDetails = currencies.find((curr: any) => curr.code === companyDetails.currency);
        if (currencyDetails) {
          setSelectedCompanyCurrency({
            code: currencyDetails.code,
            symbol: currencyDetails.symbol
          });
        }
      } else {
        const defaultCurrency = currencies.find((curr: any) => curr.isDefault);
        if (defaultCurrency) {
          setSelectedCompanyCurrency({
            code: defaultCurrency.code,
            symbol: defaultCurrency.symbol
          });
        } else if (currencies.length > 0) {
          setSelectedCompanyCurrency({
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

  // Product selection handlers
  const handleProductSelect = (product: any) => {
    const existingProduct = selectedProducts.find(p => p.id === product.id);
    if (existingProduct) {
      // Increase quantity if already selected
      setSelectedProducts(prev => 
        prev.map(p => 
          p.id === product.id 
            ? { ...p, quantity: p.quantity + 1 }
            : p
        )
      );
    } else {
      // Use proper currency-aware pricing when available
      const leadCurrency = selectedCompanyCurrency?.code || companyDetails?.currency || 'USD';
      const currencySymbol = selectedCompanyCurrency?.symbol;
      
      if (product.hasPricingInCurrency && product.price) {
        // Use currency-specific pricing
        setSelectedProducts(prev => [...prev, {
          id: product.id,
          name: product.name,
          sku: product.sku,
          category: product.category,
          price: product.price,
          currency: leadCurrency,
          currencySymbol: product.currencySymbol,
          quantity: 1,
          notes: ''
        }]);
      } else {
        toast({
          title: "No price available",
          description: `Product "${product.name}" has no price in ${leadCurrency}. Please add a price first.`,
          variant: "destructive",
        });
        return;
      }
    }
  };

  const handleProductRemove = (productId: number) => {
    setSelectedProducts(prev => prev.filter(p => p.id !== productId));
  };

  const handleQuantityChange = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      handleProductRemove(productId);
      return;
    }
    setSelectedProducts(prev => 
      prev.map(p => 
        p.id === productId 
          ? { ...p, quantity }
          : p
      )
    );
  };

  const handleNotesChange = (productId: number, notes: string) => {
    setSelectedProducts(prev => 
      prev.map(p => 
        p.id === productId 
          ? { ...p, notes }
          : p
      )
    );
  };

  // Filter products based on search
  const filteredProducts = products?.filter((product: any) => 
    product.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(productSearchTerm.toLowerCase())
  ) || [];

  // Calculate total value
  const calculateTotalValue = () => {
    return selectedProducts.reduce((total, product) => 
      total + (product.price * product.quantity), 0
    );
  };

  // Update Lead Mutation (Step 1)
  const updateLeadMutation = useMutation({
    mutationFn: async (data: Step1Data) => {
      if (!id) throw new Error("Lead ID is required");
      
      // Check if assignment has changed and handle it separately
      const assignmentChanged = data.assignedTo !== lead?.assignedTo;
      
      if (assignmentChanged && data.assignedTo) {
        // Handle assignment change through assignment API
        await apiRequest(`/api/leads/${id}/assign`, {
          method: "POST",
          body: JSON.stringify({
            assignedTo: data.assignedTo,
            reason: data.assignmentReason || "Assignment updated via edit form",
            assignedBy: 1, // TODO: Get current user ID from context
          }),
        });
      }
      
      // Update basic lead information (including assignment change)
      return await apiRequest(`/api/leads/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          leadName: data.leadName,
          name: data.name,
          email: data.email,
          phone: data.phone,
          company: data.company,
          companyId: data.companyId,
          position: data.position,
          currentStageId: data.currentStageId,
          value: data.value,
          source: data.source,
          referrer: data.referrer,
          assignedTo: data.assignedTo, // Include assignment in main update
        }),
      });
    },
    onSuccess: (updatedLead) => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] }); // Refresh user data
      queryClient.invalidateQueries({ queryKey: ["/api/leads", id, "assignment-history"] });
      setStep1Data(step1Form.getValues());
      // Toast will be shown in handleStep1Submit for save actions
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update lead",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Custom Fields Update Mutation (Step 2)
  const updateCustomFieldsMutation = useMutation({
    mutationFn: async (formData: any) => {
      if (!id) throw new Error("Lead ID is required");
      return await apiRequest(`/api/leads/${id}/custom-fields`, {
        method: "PUT",
        body: JSON.stringify(formData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
      // Toast will be shown in handleStep2Submit for save actions
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update custom fields",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle Step 1 submission
  const handleStep1Submit = (action: 'save' | 'next') => {
    const data = step1Form.getValues();
    
    if (action === 'save') {
      // Update lead and exit
      updateLeadMutation.mutate(data, {
        onSuccess: () => {
          toast({
            title: "Lead updated successfully",
            description: "Basic lead information has been saved.",
          });
          setTimeout(() => navigate("/leads"), 1000);
        }
      });
    } else if (action === 'next') {
      // Update lead and move to step 2
      updateLeadMutation.mutate(data);
      // Step will be advanced in the success handler
      setTimeout(() => setCurrentStep(2), 1000);
    }
  };

  // Handle Step 2 submission (Custom Fields)
  const handleStep2Submit = (action: 'save' | 'next') => {
    const formData = step2Form.getValues();
    
    if (action === 'save') {
      // Save custom fields and exit
      updateCustomFieldsMutation.mutate(formData, {
        onSuccess: () => {
          toast({
            title: "Lead updated successfully", 
            description: "Basic information and custom fields have been saved.",
          });
          setTimeout(() => navigate("/leads"), 1000);
        }
      });
    } else if (action === 'next') {
      // Save custom fields and move to step 3
      updateCustomFieldsMutation.mutate(formData);
      setTimeout(() => setCurrentStep(3), 1000);
    }
  };

  // Update Products Mutation (Step 3)
  const updateProductsMutation = useMutation({
    mutationFn: async (productsData: any[]) => {
      if (!id) throw new Error("Lead ID is required");
      return await apiRequest(`/api/leads/${id}`, {
        method: "PUT",
        body: JSON.stringify({ associatedProducts: productsData }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", id] });
      // Toast will be shown in handleStep3Submit for save actions
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update products",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle Step 3 submission (Products)
  const handleStep3Submit = (action: 'save') => {
    if (action === 'save') {
      // Save products and exit
      updateProductsMutation.mutate(selectedProducts, {
        onSuccess: () => {
          const updatedSections = [];
          if (step1Data) updatedSections.push("basic information");
          if (Object.keys(step2Form.getValues()).length > 0) updatedSections.push("custom fields");
          if (selectedProducts.length > 0) updatedSections.push(`${selectedProducts.length} product(s)`);
          
          toast({
            title: "Lead updated successfully",
            description: `All changes saved: ${updatedSections.join(", ")}.`,
          });
          setTimeout(() => navigate("/leads"), 1000);
        }
      });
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
                ${step <= currentStep + 1 ? 'cursor-pointer' : 'cursor-default'}
              `}
              onClick={() => goToStep(step)}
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

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading lead details...</span>
        </div>
      </AppLayout>
    );
  }

  if (!lead) {
    return (
      <AppLayout>
        <div className="text-center py-8">
          <p className="text-muted-foreground">Lead not found.</p>
          <Button onClick={() => navigate("/leads")} className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Leads
          </Button>
        </div>
      </AppLayout>
    );
  }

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
          <h1 className="text-3xl font-bold">Edit Lead</h1>
          <p className="text-muted-foreground">
            Update the lead information and details for {lead.name}.
          </p>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}
        {renderStepLabels()}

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
                      render={({ field }) => {
                        const currentStage = leadStages.find(stage => stage.id === field.value);
                        return (
                          <FormItem>
                            <FormLabel>Lead Stage</FormLabel>
                            <FormControl>
                              <Input 
                                value={currentStage?.name || 'Loading...'}
                                readOnly
                                className="bg-muted/50 cursor-not-allowed"
                              />
                            </FormControl>
                            <FormDescription>
                              Lead stage cannot be changed during edit. Use lead progression system to advance stages.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />

                    <FormField
                      control={step1Form.control}
                      name="source"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lead Source</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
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

              {/* Lead Assignment Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Lead Assignment
                  </CardTitle>
                  <CardDescription>
                    Manage who is responsible for working on this lead
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={step1Form.control}
                      name="assignedTo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assigned To</FormLabel>
                          <Select 
                            onValueChange={(value) => field.onChange(value ? parseInt(value) : undefined)} 
                            value={field.value?.toString() || ""}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a user" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {users?.map((user: any) => (
                                <SelectItem key={user.id} value={user.id.toString()}>
                                  {user.firstName && user.lastName ? 
                                    `${user.firstName} ${user.lastName}` : 
                                    user.name || user.username} {user.department && `(${user.department})`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Person responsible for working on this lead
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={step1Form.control}
                      name="assignmentReason"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assignment Reason</FormLabel>
                          <FormControl>
                            <Input placeholder="Why is this person being assigned?" {...field} />
                          </FormControl>
                          <FormDescription>
                            Optional reason for assignment change
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {/* Current assignment info */}
                  {lead && (
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">Current Assignment Information</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Lead Owner:</p>
                          <p className="font-medium">
                            {leadOwnerInfo ? 
                              `${leadOwnerInfo.firstName || ''} ${leadOwnerInfo.lastName || ''}`.trim() || leadOwnerInfo.email :
                              `Loading... (ID: ${lead.leadOwner})`
                            }
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Currently Assigned To:</p>
                          <p className="font-medium">
                            {lead.assignedTo ? (
                              assignedToInfo ? 
                                `${assignedToInfo.firstName || ''} ${assignedToInfo.lastName || ''}`.trim() || assignedToInfo.email :
                                `Loading... (ID: ${lead.assignedTo})`
                            ) : 'Unassigned'}
                          </p>
                        </div>
                      </div>
                      {lead.assignedAt && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Last assigned on {new Date(lead.assignedAt).toLocaleDateString()}
                        </p>
                      )}

                    </div>
                  )}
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
                    disabled={updateLeadMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save & Exit
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleStep1Submit('next')}
                    disabled={updateLeadMutation.isPending}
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
                Update additional details using the custom form template for {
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
                    Update the additional information form to enhance your lead profile.
                  </p>
                  <div className="space-y-6">
                    {leadFormTemplates.map((template: any) => (
                      <div key={template.id} className="border rounded-lg p-6 bg-muted/30">
                        <h4 className="font-medium mb-4 flex items-center">
                          <FileText className="h-4 w-4 mr-2" />
                          {template.name}
                        </h4>
                        <FormTemplateRenderer
                          formId={template.id}
                          form={step2Form}
                          initialData={lead?.formData || {}}
                          onDataChange={(data) => {
                            console.log('Form data changed:', data);
                          }}
                        />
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
                  onClick={() => handleStep2Submit('save')}
                  disabled={updateCustomFieldsMutation.isPending}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save & Exit
                </Button>
                <Button
                  type="button"
                  onClick={() => handleStep2Submit('next')}
                  disabled={updateCustomFieldsMutation.isPending}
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
                Update product associations for this lead opportunity
              </CardDescription>
            </CardHeader>
            <CardContent>
              {products && products.length > 0 ? (
                <div className="space-y-6">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search products by name or SKU..."
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Product Selection */}
                    <div>
                      <h3 className="text-lg font-medium mb-4">Available Products ({filteredProducts.length})</h3>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {filteredProducts.map((product: any) => {
                          const isSelected = selectedProducts.some(p => p.id === product.id);
                          return (
                            <div
                              key={product.id}
                              className={`p-3 border rounded-lg cursor-pointer transition-colors hover:bg-muted/50 ${
                                isSelected ? 'border-primary bg-primary/5' : 'border-border'
                              }`}
                              onClick={() => handleProductSelect(product)}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h4 className="font-medium">{product.name}</h4>
                                  <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                                  {product.category && (
                                    <Badge variant="outline" className="mt-1 text-xs">
                                      {product.category}
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-right">
                                  {product.hasPricingInCurrency ? (
                                    <div className="font-medium">
                                      {product.currencySymbol}{product.price.toFixed(2)}
                                    </div>
                                  ) : (
                                    <div className="text-sm text-red-600">
                                      No {companyDetails?.currency || 'currency'} price
                                    </div>
                                  )}
                                  {isSelected && (
                                    <Badge variant="default" className="mt-1">
                                      Selected
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {filteredProducts.length === 0 && (
                          <div className="text-center py-8 text-muted-foreground">
                            {productSearchTerm ? 'No products match your search' : 'No products available'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Selected Products */}
                    <div>
                      <h3 className="text-lg font-medium mb-4">
                        Selected Products ({selectedProducts.length})
                        {selectedProducts.length > 0 && (
                          <span className="text-sm font-normal text-muted-foreground ml-2">
                            Total: {selectedCompanyCurrency?.symbol}{calculateTotalValue().toFixed(2)}
                          </span>
                        )}
                      </h3>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {selectedProducts.map((product) => (
                          <div key={product.id} className="p-4 border rounded-lg bg-muted/20">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <h4 className="font-medium">{product.name}</h4>
                                <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleProductRemove(product.id)}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                Remove
                              </Button>
                            </div>
                            
                            {/* Quantity Input */}
                            <div className="space-y-3">
                              <div className="flex items-center space-x-2">
                                <label className="text-sm font-medium w-16">Qty:</label>
                                <Input
                                  type="number"
                                  min="1"
                                  value={product.quantity}
                                  onChange={(e) => handleQuantityChange(product.id, parseInt(e.target.value) || 1)}
                                  className="w-20"
                                />
                                <span className="text-sm text-muted-foreground">
                                  × {product.currencySymbol}{product.price.toFixed(2)} = {product.currencySymbol}{(product.price * product.quantity).toFixed(2)}
                                </span>
                              </div>
                              
                              {/* Notes Input */}
                              <div>
                                <label className="text-sm font-medium">Notes (optional):</label>
                                <Input
                                  placeholder="Add notes for this product..."
                                  value={product.notes}
                                  onChange={(e) => handleNotesChange(product.id, e.target.value)}
                                  className="mt-1"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                        {selectedProducts.length === 0 && (
                          <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                            <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p>No products selected</p>
                            <p className="text-xs mt-1">Click on products to add them</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    No products available for association
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    You can skip this step or add products in the Products section.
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
                  onClick={() => handleStep3Submit('save')}
                  disabled={updateProductsMutation.isPending}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save & Exit
                </Button>
                <Button
                  type="button"
                  onClick={() => handleStep3Submit('save')}
                  disabled={updateProductsMutation.isPending}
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