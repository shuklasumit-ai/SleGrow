import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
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
import { Save, Send } from "lucide-react";

// Simple quote form schema
const simpleQuoteSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  leadId: z.number().min(1, "Please select a lead"), // leadId is required per schema
  grandTotal: z.number().min(0, "Total must be positive"),
  validUntil: z.string().optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
  status: z.string().default("draft"),
  currencyId: z.number().min(1, "Currency is required"),
});

type SimpleQuoteFormData = z.infer<typeof simpleQuoteSchema>;

interface SimpleQuoteFormProps {
  initialData?: Partial<SimpleQuoteFormData>;
  isEditing?: boolean;
  quoteId?: number;
}

export function SimpleQuoteForm({ initialData, isEditing = false, quoteId }: SimpleQuoteFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Generate quote number for new quotes
  const generateQuoteNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const time = String(date.getTime()).slice(-4);
    return `Q-${year}${month}${day}-${time}`;
  };

  const form = useForm<SimpleQuoteFormData>({
    resolver: zodResolver(simpleQuoteSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      leadId: initialData?.leadId || 0,
      grandTotal: initialData?.grandTotal || 0,
      validUntil: '',
      paymentTerms: initialData?.paymentTerms || 'Net 30',
      notes: initialData?.notes || '',
      status: initialData?.status || 'draft',
      currencyId: initialData?.currencyId || 1, // Default to first currency
    },
  });

  // Fetch leads for selection
  const { data: leads = [] } = useQuery({
    queryKey: ['/api/leads'],
    select: (data) => Array.isArray(data) ? data : []
  });

  // Fetch currencies for selection
  const { data: currencies = [] } = useQuery({
    queryKey: ['/api/currencies'],
    select: (data) => Array.isArray(data) ? data : []
  });

  // Create quote mutation
  const createQuoteMutation = useMutation({
    mutationFn: async (data: SimpleQuoteFormData) => {
      const payload = {
        ...data,
        createdBy: 1, // In real app, get from auth context
        grandTotal: Number(data.grandTotal),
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
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      toast.success('Quote created successfully');
      navigate('/quotes');
    },
    onError: (error) => {
      console.error('Create quote error:', error);
      toast.error('Failed to create quote');
    },
  });

  // Update quote mutation
  const updateQuoteMutation = useMutation({
    mutationFn: async (data: SimpleQuoteFormData) => {
      const payload = {
        ...data,
        grandTotal: Number(data.grandTotal),
      };
      
      const response = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to update quote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      toast.success('Quote updated successfully');
      navigate('/quotes');
    },
    onError: (error) => {
      console.error('Update quote error:', error);
      toast.error('Failed to update quote');
    },
  });

  const onSubmit = (data: SimpleQuoteFormData) => {
    if (isEditing) {
      updateQuoteMutation.mutate(data);
    } else {
      createQuoteMutation.mutate(data);
    }
  };

  const isPending = createQuoteMutation.isPending || updateQuoteMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Quote Header */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a lead" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {leads.map((lead: any) => (
                      <SelectItem key={lead.id} value={lead.id.toString()}>
                        {lead.name || `Lead #${lead.id}`}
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
            name="currencyId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Currency</FormLabel>
                <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {currencies.map((currency: any) => (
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

        {/* Quote Details */}
        <Card>
          <CardHeader>
            <CardTitle>Quote Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="grandTotal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Amount</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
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
                      <Input {...field} type="date" />
                    </FormControl>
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
                    <Textarea {...field} placeholder="Detailed description of products/services" />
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

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Internal Notes</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Internal notes (not visible to customer)" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>



        {/* Actions */}
        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => navigate('/quotes')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            <Save className="mr-2 h-4 w-4" />
            {isPending ? 'Saving...' : isEditing ? 'Update Quote' : 'Create Quote'}
          </Button>
        </div>
      </form>
    </Form>
  );
}