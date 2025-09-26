import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { QuotePreview } from "./QuotePreview";
import { TieredPricingDialog } from "./TieredPricingDialog";
import { DiscountInput } from "./DiscountInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useAppSelector } from "@/hooks/redux-hooks";
import { 
  Save, 
  Send, 
  Plus, 
  Trash2, 
  Search, 
  Calculator,
  Package,
  DollarSign,
  Percent,
  FileText,
  Eye,
  Settings,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Building
} from "lucide-react";

// Quote builder schema
const quoteBuilderSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  leadId: z.number().min(1, "Please select a lead"),
  currencyId: z.number().min(1, "Currency is required"),
  validUntil: z.string().optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
  status: z.string().default("draft"),
  termsAndConditions: z.string().optional(),
  footerCompanyName: z.string().optional(),
  footerAddress: z.string().optional(),
  footerPhone: z.string().optional(),
  footerEmail: z.string().optional(),
});

type QuoteBuilderFormData = z.infer<typeof quoteBuilderSchema>;

interface QuoteLineItem {
  id?: number;
  productId: number | null; // null for ad-hoc products
  productName: string;
  productSku: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  pricingTiers?: Array<{
    minQuantity: number;
    maxQuantity: number;
    unitPrice: number;
  }>;
  selectedTier?: number;
  customPrice?: boolean;
  isAdHoc?: boolean; // true for ad-hoc products not in catalog
}

interface QuoteTax {
  id?: number;
  taxName: string;
  taxType: 'percentage' | 'fixed_amount';
  taxRate: number;
  appliesTo: 'subtotal' | 'after_discount';
  taxAmount: number;
}

interface QuoteFee {
  id?: number;
  feeName: string;
  feeType: 'fixed_amount' | 'percentage' | 'per_item';
  feeValue: number;
  description: string;
  feeAmount: number;
}

interface QuoteBuilderProps {
  quoteId?: number;
  initialData?: any;
  isEditing?: boolean;
  onProgressUpdate?: (progress: number) => void;
}

export function QuoteBuilder({ quoteId, initialData, isEditing = false, onProgressUpdate }: QuoteBuilderProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get current user for discount validation
  const getCurrentUser = () => {
    const token = localStorage.getItem("token");
    if (!token) return null;
    try {
      return JSON.parse(atob(token));
    } catch {
      return null;
    }
  };
  
  const currentUser = getCurrentUser();

  // State for quote components
  const [lineItems, setLineItems] = useState<QuoteLineItem[]>([]);
  const [taxes, setTaxes] = useState<QuoteTax[]>([]);
  const [fees, setFees] = useState<QuoteFee[]>([]);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [showQuotePreview, setShowQuotePreview] = useState(false);
  const [selectedLineItemForTiers, setSelectedLineItemForTiers] = useState<number | null>(null);
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [newProductData, setNewProductData] = useState({
    name: '',
    sku: '',
    description: '',
    unitPrice: 0
  });

  const form = useForm<QuoteBuilderFormData>({
    resolver: zodResolver(quoteBuilderSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      leadId: initialData?.leadId || 0,
      currencyId: initialData?.currencyId || 1,
      validUntil: '',
      paymentTerms: initialData?.paymentTerms || 'Net 30',
      notes: initialData?.notes || '',
      status: initialData?.status || 'draft',
    },
  });

  // Fetch data
  const { data: leads = [] } = useQuery({
    queryKey: ['/api/leads'],
    select: (data) => Array.isArray(data) ? data : []
  });

  const { data: currencies = [] } = useQuery({
    queryKey: ['/api/currencies'],
    select: (data) => Array.isArray(data) ? data : []
  });

  // Get selected lead and its account currency
  const selectedLead = leads.find(lead => lead.id === form.watch('leadId'));
  const accountCurrency = selectedLead?.accountCurrency || currencies.find(c => c.code === 'USD');
  const currencySymbol = accountCurrency?.symbol || '$';

  const { data: products = [] } = useQuery({
    queryKey: ['/api/products', 'includePricing=true'],
    queryFn: () => apiRequest('/api/products?includePricing=true'),
    enabled: showProductSearch,
    select: (data) => Array.isArray(data) ? data.filter((p: any) => 
      !productSearchTerm || 
      p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(productSearchTerm.toLowerCase()))
    ) : []
  });

  // Calculate totals
  const calculateTotals = () => {
    // Line totals already include discounts, so subtotal is the actual amount after line-level discounts
    const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const totalDiscount = lineItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.discount / 100), 0);
    const subtotalAfterDiscount = subtotal; // subtotal already reflects discounted line totals
    
    const totalTax = taxes.reduce((sum, tax) => {
      if (tax.taxType === 'percentage') {
        // Apply tax to subtotal (which already includes line-level discounts)
        return sum + (subtotal * tax.taxRate / 100);
      } else {
        return sum + tax.taxRate;
      }
    }, 0);

    const totalFees = fees.reduce((sum, fee) => {
      if (fee.feeType === 'percentage') {
        return sum + (subtotal * fee.feeValue / 100);
      } else if (fee.feeType === 'per_item') {
        const totalQuantity = lineItems.reduce((sum, item) => sum + item.quantity, 0);
        return sum + (totalQuantity * fee.feeValue);
      } else {
        return sum + fee.feeValue;
      }
    }, 0);

    const grandTotal = subtotal + totalTax + totalFees;

    return {
      subtotal,
      totalDiscount,
      subtotalAfterDiscount: subtotal, // Keep for compatibility
      totalTax,
      totalFees,
      grandTotal
    };
  };

  const totals = calculateTotals();

  // Calculate completion progress
  const calculateProgress = () => {
    let progress = 20; // Base progress for starting
    
    if (form.watch('title')) progress += 10; // Title filled
    if (form.watch('leadId') > 0) progress += 15; // Lead selected
    if (form.watch('validUntil')) progress += 10; // Valid until date set
    if (lineItems.length > 0) progress += 25; // Products added
    if (totals.grandTotal > 0) progress += 20; // Quote has value
    
    return Math.min(progress, 100);
  };

  // Update progress when form changes
  React.useEffect(() => {
    const progress = calculateProgress();
    onProgressUpdate?.(progress);
  }, [form.watch(), lineItems, onProgressUpdate]);

  // Add existing product to line items
  const addProduct = (product: any) => {
    const currencyCode = accountCurrency?.code || 'USD';
    const productPrice = product.prices && product.prices[currencyCode] 
      ? parseFloat(product.prices[currencyCode].sellingPrice) 
      : 0;
    
    const hasPriceInCurrency = product.prices && product.prices[currencyCode];
    
    const newLineItem: QuoteLineItem = {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      description: product.description || '',
      quantity: 1,
      unitPrice: productPrice,
      discount: 0,
      lineTotal: productPrice,
      pricingTiers: product.pricingTiers || [],
      customPrice: !hasPriceInCurrency
    };
    
    setLineItems([...lineItems, newLineItem]);
    setShowProductSearch(false);
    setProductSearchTerm("");
  };

  // Add new ad-hoc product to line items (without saving to products catalog)
  const addNewProduct = () => {
    if (!newProductData.name.trim()) {
      toast({
        title: "Product name required",
        description: "Please enter a product name before adding.",
        variant: "destructive"
      });
      return;
    }

    const newLineItem: QuoteLineItem = {
      productId: null, // No product ID for ad-hoc products
      productName: newProductData.name,
      productSku: newProductData.sku || `TEMP-${Date.now()}`, // Generate temporary SKU
      description: newProductData.description,
      quantity: 1,
      unitPrice: newProductData.unitPrice,
      discount: 0,
      lineTotal: newProductData.unitPrice,
      pricingTiers: [],
      customPrice: true, // Always custom price for new products
      isAdHoc: true // Mark as ad-hoc product
    };
    
    setLineItems([...lineItems, newLineItem]);
    setShowCreateProduct(false);
    setShowProductSearch(false);
    setNewProductData({ name: '', sku: '', description: '', unitPrice: 0 });
    
    toast({
      title: "Product added",
      description: `"${newProductData.name}" added to quote as ad-hoc product.`
    });
  };

  // Update line item
  const updateLineItem = (index: number, field: string, value: any) => {
    const updatedItems = [...lineItems];
    updatedItems[index] = { 
      ...updatedItems[index], 
      [field]: value 
    };
    
    // Recalculate line total
    if (field === 'quantity' || field === 'unitPrice' || field === 'discount') {
      const item = updatedItems[index];
      const baseTotal = item.quantity * item.unitPrice;
      const discountAmount = baseTotal * (item.discount / 100);
      updatedItems[index].lineTotal = baseTotal - discountAmount;
    }
    
    setLineItems(updatedItems);
  };

  // Remove line item
  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  // Add tax
  const addTax = () => {
    setTaxes([...taxes, {
      taxName: '',
      taxType: 'percentage',
      taxRate: 0,
      appliesTo: 'subtotal',
      taxAmount: 0
    }]);
  };

  // Update tax
  const updateTax = (index: number, field: string, value: any) => {
    const updatedTaxes = [...taxes];
    updatedTaxes[index] = { ...updatedTaxes[index], [field]: value };
    setTaxes(updatedTaxes);
  };

  // Remove tax
  const removeTax = (index: number) => {
    setTaxes(taxes.filter((_, i) => i !== index));
  };

  // Add fee
  const addFee = () => {
    setFees([...fees, {
      feeName: '',
      feeType: 'fixed_amount',
      feeValue: 0,
      description: '',
      feeAmount: 0
    }]);
  };

  // Update fee
  const updateFee = (index: number, field: string, value: any) => {
    const updatedFees = [...fees];
    updatedFees[index] = { ...updatedFees[index], [field]: value };
    setFees(updatedFees);
  };

  // Remove fee
  const removeFee = (index: number) => {
    setFees(fees.filter((_, i) => i !== index));
  };

  // Apply tiered pricing
  const applyTieredPricing = (lineItemIndex: number, tierIndex: number, newPrice: number) => {
    const updatedItems = [...lineItems];
    updatedItems[lineItemIndex] = {
      ...updatedItems[lineItemIndex],
      unitPrice: newPrice,
      selectedTier: tierIndex,
      customPrice: false
    };
    
    // Recalculate line total
    const item = updatedItems[lineItemIndex];
    const baseTotal = item.quantity * item.unitPrice;
    const discountAmount = baseTotal * (item.discount / 100);
    updatedItems[lineItemIndex].lineTotal = baseTotal - discountAmount;
    
    setLineItems(updatedItems);
  };

  // Create quote mutation
  const createQuoteMutation = useMutation({
    mutationFn: async (data: QuoteBuilderFormData) => {
      const payload = {
        ...data,
        createdBy: 1, // In real app, get from auth context
        lineItems,
        taxes,
        fees,
        totals
      };
      
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to create quote');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Quote created successfully",
        description: "Your quote has been saved as draft.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      setLocation('/quotes');
    },
    onError: (error: any) => {
      toast({
        title: "Error creating quote",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: QuoteBuilderFormData) => {
    if (lineItems.length === 0) {
      toast({
        title: "No line items",
        description: "Please add at least one product to the quote.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedLead) {
      toast({
        title: "No lead selected",
        description: "Please select a lead to create the quote.",
        variant: "destructive",
      });
      return;
    }
    
    // Set currency from account
    const formDataWithCurrency = {
      ...data,
      currencyId: accountCurrency?.id || 1
    };
    
    createQuoteMutation.mutate(formDataWithCurrency);
  };

  return (
    <div className="space-y-6">
      {/* Enterprise Progress Tracker */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <span className="text-lg font-semibold text-blue-900 dark:text-blue-100">Quote Builder Progress</span>
                <p className="text-sm text-blue-700 dark:text-blue-300">Complete all sections for a professional quote</p>
              </div>
            </div>
            <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-300">
              {calculateProgress()}% Complete
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`p-3 rounded-lg border ${form.watch('title') ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-center space-x-2">
                {form.watch('title') ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-gray-400" />
                )}
                <span className={`text-sm font-medium ${form.watch('title') ? 'text-green-800' : 'text-gray-600'}`}>
                  Quote Details
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">Title, description, terms</p>
            </div>
            
            <div className={`p-3 rounded-lg border ${form.watch('leadId') > 0 ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-center space-x-2">
                {form.watch('leadId') > 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-gray-400" />
                )}
                <span className={`text-sm font-medium ${form.watch('leadId') > 0 ? 'text-green-800' : 'text-gray-600'}`}>
                  Customer Info
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">Lead selection, currency</p>
            </div>
            
            <div className={`p-3 rounded-lg border ${lineItems.length > 0 ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-center space-x-2">
                {lineItems.length > 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-gray-400" />
                )}
                <span className={`text-sm font-medium ${lineItems.length > 0 ? 'text-green-800' : 'text-gray-600'}`}>
                  Products & Pricing
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">{lineItems.length} items added</p>
            </div>
            
            <div className={`p-3 rounded-lg border ${totals.grandTotal > 0 ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-center space-x-2">
                {totals.grandTotal > 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-gray-400" />
                )}
                <span className={`text-sm font-medium ${totals.grandTotal > 0 ? 'text-green-800' : 'text-gray-600'}`}>
                  Total Value
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">{currencySymbol}{totals.grandTotal.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Professional Quote Header Information */}
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
              <CardTitle className="flex items-center gap-2 text-gray-800">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <span className="text-xl">Quote Information</span>
                  <p className="text-sm font-normal text-gray-600 mt-1">Essential details for your professional quote</p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quote Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enterprise Package - Q1 2024" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="viewed">Viewed</SelectItem>
                          <SelectItem value="accepted">Accepted</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="leadId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lead (Required)</FormLabel>
                      <FormControl>
                        <SearchableSelect
                          value={field.value?.toString() || ""}
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          placeholder="Search and select a lead..."
                          searchPlaceholder="Type to search leads..."
                          emptyMessage="No leads found. Try different search terms."
                          options={leads.map((lead: any) => ({
                            value: lead.id.toString(),
                            label: `${lead.leadName || lead.name} - ${lead.name}`,
                            searchableText: `${lead.leadName || lead.name} ${lead.name} ${lead.company || ''} ${lead.email || ''}`,
                          }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currencyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency (From Account)</FormLabel>
                      <FormControl>
                        <Input 
                          value={accountCurrency ? `${accountCurrency.code} - ${accountCurrency.name}` : 'Select a lead first'}
                          readOnly
                          className="bg-muted"
                        />
                      </FormControl>
                      <div className="text-xs text-muted-foreground">
                        Currency is automatically set based on the selected lead's account
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <FormField
                  control={form.control}
                  name="validUntil"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valid Until</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentTerms"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Terms</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Net 30" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="lg:col-span-2">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center space-x-2">
                        <FileText className="h-4 w-4" />
                        <span>Quote Description</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Provide a detailed description of what this quote covers, including key deliverables, timeline, and special considerations..."
                          className="min-h-[100px] resize-none"
                        />
                      </FormControl>
                      <div className="text-xs text-muted-foreground">
                        A clear description helps customers understand the value proposition and scope of work.
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Professional Product Selection Section */}
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-gray-800">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Package className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <span className="text-xl">Products & Line Items</span>
                    <p className="text-sm font-normal text-gray-600 mt-1">Add products and configure pricing for this quote</p>
                  </div>
                </CardTitle>
                <div className="flex items-center space-x-3">
                  {lineItems.length > 0 && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      {lineItems.length} item{lineItems.length > 1 ? 's' : ''} added
                    </Badge>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowProductSearch(true)}
                    className="border-green-200 text-green-700 hover:bg-green-50"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Product Search & Creation */}
              {showProductSearch && (
                <div className="mb-6 p-4 border rounded-lg bg-muted/50">
                  {/* Toggle between search and create modes */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant={!showCreateProduct ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setShowCreateProduct(false)}
                      >
                        <Search className="h-4 w-4 mr-2" />
                        Search Existing
                      </Button>
                      <Button
                        type="button"
                        variant={showCreateProduct ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setShowCreateProduct(true)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create New
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowProductSearch(false);
                        setShowCreateProduct(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>

                  {/* Search existing products */}
                  {!showCreateProduct && (
                    <>
                      <div className="flex items-center gap-2 mb-4">
                        <Search className="h-4 w-4" />
                        <Input
                          placeholder="Search products by name or SKU..."
                          value={productSearchTerm}
                          onChange={(e) => setProductSearchTerm(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  {/* Create new product form */}
                  {showCreateProduct && (
                    <div className="space-y-4 p-4 border rounded-lg bg-white">
                      <div className="flex items-center gap-2 mb-4">
                        <Package className="h-4 w-4" />
                        <h4 className="font-medium">Create Ad-Hoc Product</h4>
                        <Badge variant="secondary" className="text-xs">
                          Won't be saved to catalog
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-2 block">Product Name *</label>
                          <Input
                            placeholder="Enter product name..."
                            value={newProductData.name}
                            onChange={(e) => setNewProductData(prev => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium mb-2 block">SKU (Optional)</label>
                          <Input
                            placeholder="Enter SKU or leave blank for auto-generation"
                            value={newProductData.sku}
                            onChange={(e) => setNewProductData(prev => ({ ...prev, sku: e.target.value }))}
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium mb-2 block">Unit Price ({currencySymbol})</label>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={newProductData.unitPrice}
                            onChange={(e) => setNewProductData(prev => ({ ...prev, unitPrice: parseFloat(e.target.value) || 0 }))}
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium mb-2 block">Description (Optional)</label>
                          <Input
                            placeholder="Brief product description"
                            value={newProductData.description}
                            onChange={(e) => setNewProductData(prev => ({ ...prev, description: e.target.value }))}
                          />
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between pt-2">
                        <div className="text-xs text-muted-foreground">
                          This product will only be used in this quote and won't be added to your main product catalog.
                        </div>
                        <Button
                          type="button"
                          onClick={addNewProduct}
                          disabled={!newProductData.name.trim()}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add to Quote
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  {/* Search results */}
                  {!showCreateProduct && (products.length > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {products.map((product: any) => (
                        <div
                          key={product.id}
                          className="flex items-center justify-between p-3 border rounded-lg cursor-pointer hover:bg-accent"
                          onClick={() => addProduct(product)}
                        >
                          <div>
                            <div className="font-medium">{product.name}</div>
                            <div className="text-sm text-muted-foreground">{product.sku}</div>
                          </div>
                          <div className="text-right">
                            {product.prices && product.prices[accountCurrency?.code] ? (
                              <div>
                                <div className="font-medium">
                                  {currencySymbol}{parseFloat(product.prices[accountCurrency.code].sellingPrice).toFixed(2)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {accountCurrency.code} Price Available
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="text-sm text-orange-600 font-medium">Price not set</div>
                                <div className="text-xs text-muted-foreground">Manual entry required</div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      {productSearchTerm ? (
                        <div>
                          <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No products found matching "{productSearchTerm}"</p>
                          <p className="text-sm">Try a different search term or check the product name/SKU</p>
                        </div>
                      ) : (
                        <div>
                          <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>Start typing to search for products...</p>
                          <p className="text-sm">Search by product name, SKU, or description</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Line Items Table */}
              {lineItems.length > 0 ? (
                <div className="space-y-4">
                  {lineItems.map((item, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{item.productSku}</Badge>
                          <span className="font-medium">{item.productName}</span>
                          {item.isAdHoc && (
                            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                              Ad-Hoc
                            </Badge>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLineItem(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div>
                          <label className="text-sm font-medium">Quantity</label>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 1)}
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium flex items-center gap-2">
                            Unit Price ({currencySymbol})
                            {item.pricingTiers && item.pricingTiers.length > 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedLineItemForTiers(index)}
                                className="h-6 px-2"
                              >
                                <TrendingUp className="h-3 w-3 mr-1" />
                                Tiers
                              </Button>
                            )}
                          </label>
                          <div className="space-y-2">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) => updateLineItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                              placeholder={`0.00 ${accountCurrency?.code || ''}`}
                              className={item.customPrice ? "border-orange-300 bg-orange-50" : ""}
                            />
                            {item.customPrice && (
                              <div className="text-xs text-orange-600 flex items-center gap-1">
                                <Settings className="h-3 w-3" />
                                Price not set in product. Manual entry required or set up pricing in Products.
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium">Discount %</label>
                          <DiscountInput
                            value={item.discount}
                            onChange={(value) => updateLineItem(index, 'discount', value)}
                            userId={currentUser?.id}
                            userRole={currentUser?.role}
                            teamId={currentUser?.teamId}
                            currencyId={accountCurrency?.id}
                            orderAmount={lineItems.reduce((sum, item) => sum + item.lineTotal, 0)}
                            lineTotal={item.quantity * item.unitPrice}
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium">Line Total</label>
                          <Input
                            value={`${currencySymbol}${item.lineTotal.toFixed(2)}`}
                            readOnly
                            className="bg-muted"
                          />
                        </div>
                        
                        <div className="flex items-end">
                          <Badge variant="secondary" className="text-xs">
                            {currencySymbol}{(item.quantity * item.unitPrice).toFixed(2)} gross
                          </Badge>
                        </div>
                      </div>
                      
                      <Textarea
                        placeholder="Line item description..."
                        value={item.description}
                        onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No products added yet</p>
                  <p className="text-sm">Click "Add Product" to start building your quote</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Taxes Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Percent className="h-5 w-5" />
                  Taxes
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTax}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Tax
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {taxes.length > 0 ? (
                <div className="space-y-4">
                  {taxes.map((tax, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <Input
                          placeholder="Tax name (e.g., VAT, Sales Tax)"
                          value={tax.taxName}
                          onChange={(e) => updateTax(index, 'taxName', e.target.value)}
                          className="flex-1 mr-4"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTax(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <Select
                          value={tax.taxType}
                          onValueChange={(value) => updateTax(index, 'taxType', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="percentage">Percentage</SelectItem>
                            <SelectItem value="fixed_amount">Fixed Amount</SelectItem>
                          </SelectContent>
                        </Select>
                        
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder={tax.taxType === 'percentage' ? '0.00%' : `${currencySymbol}0.00`}
                          value={tax.taxRate}
                          onChange={(e) => updateTax(index, 'taxRate', parseFloat(e.target.value) || 0)}
                        />
                        
                        <Select
                          value={tax.appliesTo}
                          onValueChange={(value) => updateTax(index, 'appliesTo', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="subtotal">Apply to Subtotal</SelectItem>
                            <SelectItem value="after_discount">Apply After Discounts</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>No taxes configured</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fees Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Additional Fees
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addFee}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Fee
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {fees.length > 0 ? (
                <div className="space-y-4">
                  {fees.map((fee, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <Input
                          placeholder="Fee name (e.g., Shipping, Setup Fee)"
                          value={fee.feeName}
                          onChange={(e) => updateFee(index, 'feeName', e.target.value)}
                          className="flex-1 mr-4"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFee(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <Select
                          value={fee.feeType}
                          onValueChange={(value) => updateFee(index, 'feeType', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="fixed_amount">Fixed Amount</SelectItem>
                            <SelectItem value="percentage">Percentage</SelectItem>
                            <SelectItem value="per_item">Per Item</SelectItem>
                          </SelectContent>
                        </Select>
                        
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder={fee.feeType === 'percentage' ? '0.00%' : `${currencySymbol}0.00`}
                          value={fee.feeValue}
                          onChange={(e) => updateFee(index, 'feeValue', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      
                      <Input
                        placeholder="Fee description"
                        value={fee.description}
                        onChange={(e) => updateFee(index, 'description', e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>No additional fees configured</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quote Totals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Quote Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Subtotal (including line discounts)</span>
                  <span>{currencySymbol}{totals.subtotal.toFixed(2)}</span>
                </div>
                {totals.totalDiscount > 0 && (
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Total line discounts applied</span>
                    <span>-{currencySymbol}{totals.totalDiscount.toFixed(2)}</span>
                  </div>
                )}
                {totals.totalTax > 0 && (
                  <div className="flex justify-between">
                    <span>Total Tax</span>
                    <span>{currencySymbol}{totals.totalTax.toFixed(2)}</span>
                  </div>
                )}
                {totals.totalFees > 0 && (
                  <div className="flex justify-between">
                    <span>Total Fees</span>
                    <span>{currencySymbol}{totals.totalFees.toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-lg font-semibold">
                  <span>Grand Total</span>
                  <span>{currencySymbol}{totals.grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Internal Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Internal notes (not visible to customer)"
                        rows={4}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Terms and Conditions Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Terms and Conditions
                </CardTitle>
              </div>
              <p className="text-sm text-muted-foreground">
                Add custom terms and conditions for this quote. Leave empty to use default T&C.
              </p>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="termsAndConditions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custom Terms and Conditions</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter custom terms and conditions for this quote (optional)"
                        className="min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Quote Footer Configuration */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Quote Footer Information
                </CardTitle>
              </div>
              <p className="text-sm text-muted-foreground">
                Customize the company information displayed in the quote footer.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="footerCompanyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your Company Name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="footerEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Email</FormLabel>
                      <FormControl>
                        <Input placeholder="quotes@company.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="footerPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="(555) 123-4567" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div></div> {/* Spacer */}
              </div>
              <FormField
                control={form.control}
                name="footerAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Address</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="123 Business Street&#10;Suite 100&#10;City, State 12345"
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-between">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setShowQuotePreview(true)}
              disabled={lineItems.length === 0}
              className="flex items-center gap-2"
            >
              <Eye className="h-4 w-4" />
              Preview Quote
            </Button>
            
            <div className="flex space-x-4">
              <Link to="/quotes">
                <Button type="button" variant="outline">
                  Back to Quotes
                </Button>
              </Link>
              <Button 
                type="submit" 
                disabled={createQuoteMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isEditing ? 'Update Quote' : 'Save Quote'}
              </Button>
            </div>
          </div>

          {/* Quote Preview Dialog */}
          <QuotePreview
            open={showQuotePreview}
            onOpenChange={setShowQuotePreview}
            quote={{
              title: form.watch('title') || 'Untitled Quote',
              leadInfo: selectedLead,
              validUntil: form.watch('validUntil'),
              paymentTerms: form.watch('paymentTerms'),
              description: form.watch('description'),
              termsAndConditions: form.watch('termsAndConditions'),
              footerCompanyName: form.watch('footerCompanyName'),
              footerAddress: form.watch('footerAddress'),
              footerPhone: form.watch('footerPhone'),
              footerEmail: form.watch('footerEmail'),
              lineItems,
              taxes,
              fees,
              totals,
              currencySymbol,
              accountCurrency
            }}
          />

          {/* Tiered Pricing Dialog */}
          <TieredPricingDialog
            open={selectedLineItemForTiers !== null}
            onOpenChange={(open) => !open && setSelectedLineItemForTiers(null)}
            lineItem={selectedLineItemForTiers !== null ? lineItems[selectedLineItemForTiers] : null}
            currencySymbol={currencySymbol}
            onApplyTier={(tierIndex, newPrice) => {
              if (selectedLineItemForTiers !== null) {
                applyTieredPricing(selectedLineItemForTiers, tierIndex, newPrice);
                setSelectedLineItemForTiers(null);
              }
            }}
          />
        </form>
      </Form>
    </div>
  );
}