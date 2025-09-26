import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import { insertProductTypeSchema, updateProductTypeSchema } from "@shared/schema";
import type { ProductType, InsertProductType, UpdateProductType } from "@shared/schema";

interface ProductTypeFormProps {
  productType?: ProductType;
  onSuccess: () => void;
}

export function ProductTypeForm({ productType, onSuccess }: ProductTypeFormProps) {
  const isEditing = !!productType;
  
  const form = useForm<InsertProductType | UpdateProductType>({
    resolver: zodResolver(isEditing ? updateProductTypeSchema : insertProductTypeSchema),
    defaultValues: {
      name: productType?.name || "",
      description: productType?.description || "",
      isActive: productType?.isActive ?? true,
      createdBy: productType?.createdBy || undefined,
    },
  });

  // Create product type mutation
  const createMutation = useMutation({
    mutationFn: (data: InsertProductType) => apiRequest("/api/product-types", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      toast.success("Product type created successfully");
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create product type");
    },
  });

  // Update product type mutation
  const updateMutation = useMutation({
    mutationFn: (data: UpdateProductType) => 
      apiRequest(`/api/product-types/${productType!.id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      toast.success("Product type updated successfully");
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update product type");
    },
  });

  const onSubmit = async (data: InsertProductType | UpdateProductType) => {
    if (isEditing) {
      updateMutation.mutate(data as UpdateProductType);
    } else {
      createMutation.mutate(data as InsertProductType);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Product Type Name</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="e.g., Software License, Hardware, Service" 
                    {...field} 
                    disabled={isPending}
                  />
                </FormControl>
                <FormDescription>
                  A descriptive name for this product type
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Optional description of this product type..."
                    className="resize-none"
                    rows={3}
                    {...field}
                    disabled={isPending}
                  />
                </FormControl>
                <FormDescription>
                  Additional details about this product type (optional)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Active Status</FormLabel>
                  <FormDescription>
                    When active, this product type will be available for use in product creation
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isPending}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          {isEditing && productType && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-gray-600">Product Code</Label>
                  <div className="font-mono font-medium">{productType.code}</div>
                </div>
                <div>
                  <Label className="text-gray-600">Created</Label>
                  <div>{new Date(productType.createdAt).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Button
            type="submit"
            disabled={isPending}
            className="bg-brand-blue hover:bg-brand-blue/90"
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditing ? "Update Product Type" : "Create Product Type"}
          </Button>
        </div>
      </form>
    </Form>
  );
}