import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Plus, 
  Trash2, 
  Search, 
  Calculator,
  Package,
  Percent,
  DollarSign,
  FileText,
  Save,
  Send
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { ProductSelector } from "./ProductSelector";
import { QuoteCalculator } from "./QuoteCalculator";

// Quote form schema
const quoteFormSchema = z.object({
  leadId: z.number().optional(),
  quoteNumber: z.string().min(1, "Quote number is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerEmail: z.string().email("Invalid email address"),
  customerPhone: z.string().optional(),
  customerAddress: z.string().optional(),
  validUntil: z.string().min(1, "Valid until date is required"),
  terms: z.string().optional(),
  notes: z.string().optional(),
  currencyId: z.number().min(1, "Currency is required"),
  lineItems: z.array(z.object({
    productId: z.number().optional(),
    customProductName: z.string().optional(),
    customProductDescription: z.string().optional(),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    unitPrice: z.number().min(0, "Unit price must be positive"),
    discount: z.number().min(0).max(100, "Discount must be 0-100%").default(0),
    taxRate: z.number().min(0).max(100, "Tax rate must be 0-100%").default(0),
  })).min(1, "At least one line item is required"),
  discounts: z.array(z.object({
    name: z.string().min(1, "Discount name is required"),
    type: z.enum(["fixed", "percentage"]),
    value: z.number().min(0, "Discount value must be positive"),
    applyTo: z.enum(["subtotal", "total"]),
  })).default([]),
  taxes: z.array(z.object({
    name: z.string().min(1, "Tax name is required"),
    rate: z.number().min(0).max(100, "Tax rate must be 0-100%"),
    applyTo: z.enum(["subtotal", "total"]),
  })).default([]),
  fees: z.array(z.object({
    name: z.string().min(1, "Fee name is required"),
    type: z.enum(["fixed", "percentage"]),
    value: z.number().min(0, "Fee value must be positive"),
    applyTo: z.enum(["subtotal", "total"]),
  })).default([]),
});

type QuoteFormData = z.infer<typeof quoteFormSchema>;

interface QuoteFormProps {
  initialData?: any;
  isEditing?: boolean;
  quoteId?: number;
}

export function QuoteForm({ initialData, isEditing = false, quoteId }: QuoteFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showProductSelector, setShowProductSelector] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [activeLineItem, setActiveLineItem] = useState<number | null>(null);

  // Generate quote number for new quotes
  const generateQuoteNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const time = String(date.getTime()).slice(-4);
    return `Q-${year}${month}${day}-${time}`;
  };

  const form = useForm<QuoteFormData>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      leadId: initialData?.leadId,
      quoteNumber: isEditing ? initialData?.quoteNumber : generateQuoteNumber(),
      customerName: initialData?.customerName || '',
      customerEmail: initialData?.customerEmail || '',
      customerPhone: initialData?.customerPhone || '',
      customerAddress: initialData?.customerAddress || '',
      validUntil: '',
      terms: initialData?.terms || '',
      notes: initialData?.notes || '',
      currencyId: 1, // Default to USD
      lineItems: [
        {
          quantity: 1,
          unitPrice: 0,
          discount: 0,
          taxRate: 0,
        }
      ],
      discounts: [],
      taxes: [],
      fees: [],
    },
  });

  const { fields: lineItemFields, append: appendLineItem, remove: removeLineItem } = useFieldArray({
    control: form.control,
    name: "lineItems",
  });

  const { fields: discountFields, append: appendDiscount, remove: removeDiscount } = useFieldArray({
    control: form.control,
    name: "discounts",
  });

  const { fields: taxFields, append: appendTax, remove: removeTax } = useFieldArray({
    control: form.control,
    name: "taxes",
  });

  const { fields: feeFields, append: appendFee, remove: removeFee } = useFieldArray({
    control: form.control,
    name: "fees",
  });

  // Fetch currencies for selection
  const { data: currencies = [] } = useQuery({
    queryKey: ['/api/currencies'],
    select: (data) => Array.isArray(data) ? data : []
  });

  // Fetch leads for selection
  const { data: leads = [] } = useQuery({
    queryKey: ['/api/leads'],
    select: (data) => Array.isArray(data) ? data : []
  });

  // Create quote mutation
  const createQuoteMutation = useMutation({
    mutationFn: async (data: QuoteFormData) => {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create quote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      toast.success('Quote created successfully');
      navigate('/quotes');
    },
    onError: () => {
      toast.error('Failed to create quote');
    },
  });

  // Update quote mutation
  const updateQuoteMutation = useMutation({
    mutationFn: async (data: QuoteFormData) => {
      const response = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update quote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      toast.success('Quote updated successfully');
      navigate('/quotes');
    },
    onError: () => {
      toast.error('Failed to update quote');
    },
  });

  // Calculate totals
  const watchedLineItems = form.watch("lineItems");
  const watchedDiscounts = form.watch("discounts");
  const watchedTaxes = form.watch("taxes");
  const watchedFees = form.watch("fees");

  const calculateTotals = () => {
    // Calculate line item subtotals
    const lineItemSubtotals = watchedLineItems.map(item => {
      const itemTotal = (item.quantity || 0) * (item.unitPrice || 0);
      const discountAmount = itemTotal * ((item.discount || 0) / 100);
      const afterDiscount = itemTotal - discountAmount;
      const taxAmount = afterDiscount * ((item.taxRate || 0) / 100);
      return afterDiscount + taxAmount;
    });

    const subtotal = lineItemSubtotals.reduce((sum, amount) => sum + amount, 0);

    // Apply quote-level discounts
    let totalAfterDiscounts = subtotal;
    watchedDiscounts.forEach(discount => {
      if (discount.applyTo === 'subtotal') {
        const discountAmount = discount.type === 'percentage' 
          ? totalAfterDiscounts * (discount.value / 100)
          : discount.value;
        totalAfterDiscounts -= discountAmount;
      }
    });

    // Apply quote-level taxes
    let totalAfterTaxes = totalAfterDiscounts;
    watchedTaxes.forEach(tax => {
      if (tax.applyTo === 'subtotal') {
        const taxAmount = totalAfterTaxes * (tax.rate / 100);
        totalAfterTaxes += taxAmount;
      }
    });

    // Apply quote-level fees
    let finalTotal = totalAfterTaxes;
    watchedFees.forEach(fee => {
      const feeAmount = fee.type === 'percentage' 
        ? finalTotal * (fee.value / 100)
        : fee.value;
      finalTotal += feeAmount;
    });

    // Apply discounts/taxes/fees that apply to total
    watchedDiscounts.forEach(discount => {
      if (discount.applyTo === 'total') {
        const discountAmount = discount.type === 'percentage' 
          ? finalTotal * (discount.value / 100)
          : discount.value;
        finalTotal -= discountAmount;
      }
    });

    watchedTaxes.forEach(tax => {
      if (tax.applyTo === 'total') {
        const taxAmount = finalTotal * (tax.rate / 100);
        finalTotal += taxAmount;
      }
    });

    return {
      subtotal,
      total: Math.max(0, finalTotal), // Ensure total is never negative
    };
  };

  const { subtotal, total } = calculateTotals();

  const onSubmit = (data: QuoteFormData) => {
    const quoteData = {
      ...data,
      subtotal,
      total,
    };

    if (isEditing) {
      updateQuoteMutation.mutate(quoteData);
    } else {
      createQuoteMutation.mutate(quoteData);
    }
  };

  const handleProductSelect = (product: any) => {
    if (activeLineItem !== null) {
      form.setValue(`lineItems.${activeLineItem}.productId`, product.id);
      form.setValue(`lineItems.${activeLineItem}.unitPrice`, product.price || 0);
      // Clear custom product fields when selecting existing product
      form.setValue(`lineItems.${activeLineItem}.customProductName`, undefined);
      form.setValue(`lineItems.${activeLineItem}.customProductDescription`, undefined);
    }
    setShowProductSelector(false);
    setActiveLineItem(null);
  };

  const addNewLineItem = () => {
    appendLineItem({
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      taxRate: 0,
    });
  };

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Quote Header */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="quoteNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quote Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Q-20240101-1001" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="leadId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Related Lead (Optional)</FormLabel>
                    <Select value={field.value?.toString()} onValueChange={(value) => field.onChange(parseInt(value))}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a lead" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">No lead selected</SelectItem>
                        {leads.map((lead) => (
                          <SelectItem key={lead.id} value={lead.id.toString()}>
                            {lead.firstName} {lead.lastName} - {lead.companyName}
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
                name="validUntil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valid Until</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Customer or company name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customerEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Email</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} placeholder="customer@example.com" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customerPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Phone (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="+1 (555) 123-4567" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="customerAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer Address (Optional)</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Customer billing address" />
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
                  <FormLabel>Currency</FormLabel>
                  <Select value={field.value?.toString()} onValueChange={(value) => field.onChange(parseInt(value))}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {currencies.map((currency) => (
                        <SelectItem key={currency.id} value={currency.id.toString()}>
                          {currency.code} - {currency.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Line Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center">
                <Package className="mr-2 h-5 w-5" />
                Line Items
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                onClick={addNewLineItem}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {lineItemFields.map((field, index) => (
                  <Card key={field.id} className="border-2">
                    <CardContent className="pt-6">
                      <div className="flex justify-between items-start mb-4">
                        <h4 className="font-medium">Item #{index + 1}</h4>
                        <div className="flex space-x-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setActiveLineItem(index);
                              setShowProductSelector(true);
                            }}
                          >
                            <Search className="mr-2 h-4 w-4" />
                            Select Product
                          </Button>
                          {lineItemFields.length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeLineItem(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name={`lineItems.${index}.customProductName`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Product/Service Name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Enter product name or select existing" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`lineItems.${index}.quantity`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="1" 
                                  {...field} 
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`lineItems.${index}.unitPrice`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Unit Price</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  step="0.01" 
                                  min="0" 
                                  {...field} 
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`lineItems.${index}.discount`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Discount %</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  max="100" 
                                  {...field} 
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name={`lineItems.${index}.customProductDescription`}
                        render={({ field }) => (
                          <FormItem className="mt-4">
                            <FormLabel>Description (Optional)</FormLabel>
                            <FormControl>
                              <Textarea {...field} placeholder="Detailed description of the product/service" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Line item total preview */}
                      <div className="mt-4 p-3 bg-muted/50 rounded-md">
                        <div className="text-sm text-muted-foreground">
                          Line Total: {formatCurrency(
                            ((watchedLineItems[index]?.quantity || 0) * (watchedLineItems[index]?.unitPrice || 0)) * 
                            (1 - (watchedLineItems[index]?.discount || 0) / 100) *
                            (1 + (watchedLineItems[index]?.taxRate || 0) / 100)
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quote-level adjustments */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Discounts */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg flex items-center">
                  <Percent className="mr-2 h-5 w-5" />
                  Discounts
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendDiscount({ name: '', type: 'percentage', value: 0, applyTo: 'subtotal' })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Discount
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {discountFields.map((field, index) => (
                    <Card key={field.id} className="border">
                      <CardContent className="pt-4">
                        <div className="flex justify-between items-start mb-4">
                          <h5 className="font-medium">Discount #{index + 1}</h5>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeDiscount(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`discounts.${index}.name`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Volume discount" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`discounts.${index}.type`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Type</FormLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="percentage">Percentage</SelectItem>
                                    <SelectItem value="fixed">Fixed Amount</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`discounts.${index}.value`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Value</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    step="0.01"
                                    {...field} 
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`discounts.${index}.applyTo`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Apply To</FormLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="subtotal">Subtotal</SelectItem>
                                    <SelectItem value="total">Total</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {discountFields.length === 0 && (
                    <p className="text-muted-foreground text-center py-4">No discounts added</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Fees */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg flex items-center">
                  <DollarSign className="mr-2 h-5 w-5" />
                  Fees
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendFee({ name: '', type: 'fixed', value: 0, applyTo: 'subtotal' })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Fee
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {feeFields.map((field, index) => (
                    <Card key={field.id} className="border">
                      <CardContent className="pt-4">
                        <div className="flex justify-between items-start mb-4">
                          <h5 className="font-medium">Fee #{index + 1}</h5>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeFee(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`fees.${index}.name`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Processing fee" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`fees.${index}.type`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Type</FormLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="fixed">Fixed Amount</SelectItem>
                                    <SelectItem value="percentage">Percentage</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`fees.${index}.value`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Value</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    step="0.01"
                                    {...field} 
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`fees.${index}.applyTo`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Apply To</FormLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="subtotal">Subtotal</SelectItem>
                                    <SelectItem value="total">Total</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {feeFields.length === 0 && (
                    <p className="text-muted-foreground text-center py-4">No fees added</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quote Totals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="mr-2 h-5 w-5" />
                Quote Totals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between py-2">
                  <span className="font-medium">Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <Separator />
                <div className="flex justify-between py-2 text-lg font-bold">
                  <span>Total:</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Terms and Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="terms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Terms & Conditions</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="Payment terms, delivery conditions, etc."
                      rows={4}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Internal Notes</FormLabel>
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
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/quotes')}
            >
              Cancel
            </Button>
            
            <Button
              type="submit"
              disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
            >
              {createQuoteMutation.isPending || updateQuoteMutation.isPending ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                  {isEditing ? 'Updating...' : 'Creating...'}
                </div>
              ) : (
                <div className="flex items-center">
                  <Save className="mr-2 h-4 w-4" />
                  {isEditing ? 'Update Quote' : 'Create Quote'}
                </div>
              )}
            </Button>
          </div>
        </form>
      </Form>

      {/* Product Selector Dialog */}
      <Dialog open={showProductSelector} onOpenChange={setShowProductSelector}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Select Product</DialogTitle>
          </DialogHeader>
          <ProductSelector onSelect={handleProductSelect} />
        </DialogContent>
      </Dialog>
    </>
  );
}