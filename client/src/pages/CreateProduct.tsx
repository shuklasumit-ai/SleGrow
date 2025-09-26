import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ArrowLeft, 
  Save, 
  Package, 
  DollarSign, 
  Warehouse,
  Calendar,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import { insertProductSchema, type InsertProduct, type ProductType, type Currency } from "@shared/schema";
import { MultiCurrencyPricing, type CurrencyPrice } from "@/components/products/MultiCurrencyPricing";
import { MasterDataValidation } from "@/components/ui/master-data-warning";
import { AppLayout } from "@/components/layout/AppLayout";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { FileText, Upload } from "lucide-react";

// Extended schema for form validation with better UX
const createProductSchema = insertProductSchema.omit({
  currencyId: true,
  sellingPrice: true,
  purchasePrice: true,
  minSellingPrice: true,
  priceValidFrom: true,
  priceValidTo: true,
}).extend({
  inventory: z.coerce.number().min(0, "Inventory cannot be negative").optional(),
  weight: z.coerce.number().positive().optional(),
});

type CreateProductFormData = z.infer<typeof createProductSchema>;

export default function CreateProduct() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currencyPrices, setCurrencyPrices] = useState<CurrencyPrice[]>([]);

  // Fetch product types and currencies for dropdowns
  const { data: productTypes = [], isLoading: loadingTypes } = useQuery({
    queryKey: ["/api/product-types"],
  });

  const { data: currencies = [], isLoading: loadingCurrencies } = useQuery({
    queryKey: ["/api/currencies"],
  });

  const form = useForm<CreateProductFormData>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: "",
      sku: "",
      description: "",
      productTypeId: undefined,
      category: "",
      inventory: 0,
      weight: undefined,
      status: "active",
      isActive: true,
      isPhysical: true,
      launchDate: undefined,
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async (data: InsertProduct) => {
      // First create the product
      const product = await apiRequest("/api/products", {
        method: "POST",
        body: JSON.stringify(data),
      });

      // Then create multi-currency prices if any
      if (currencyPrices.length > 0) {
        await apiRequest(`/api/products/${product.id}/prices`, {
          method: "POST",
          body: JSON.stringify({ prices: currencyPrices }),
        });
      }

      return product;
    },
    onSuccess: (product) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast.success("Product created successfully!");
      navigate("/products");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create product");
    },
  });

  const onSubmit = async (data: CreateProductFormData) => {
    try {
      // Validate that at least one currency pricing is configured
      if (currencyPrices.length === 0) {
        toast.error("Please configure pricing for at least one currency");
        return;
      }

      // Validate that all active currency prices have valid selling prices
      const invalidPrices = currencyPrices.filter(price => 
        price.isActive && (!price.sellingPrice || price.sellingPrice <= 0)
      );
      
      if (invalidPrices.length > 0) {
        toast.error("All active currencies must have a valid selling price greater than 0");
        return;
      }

      // Convert form data to match API expectations
      const productData: InsertProduct = {
        ...data,
        productTypeId: data.productTypeId || null,
        inventory: data.inventory || 0,
        weight: data.weight || null,
        launchDate: data.launchDate ? new Date(data.launchDate) : null,
        // Add default currency and price for backward compatibility
        currencyId: currencyPrices[0]?.currencyId || 1,
        sellingPrice: currencyPrices[0]?.sellingPrice || 0,
        purchasePrice: currencyPrices[0]?.purchasePrice || null,
        minSellingPrice: currencyPrices[0]?.minSellingPrice || null,
      };

      await createProductMutation.mutateAsync(productData);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  const isPhysical = form.watch("isPhysical");

  return (
    <AppLayout title="Create Product">
      <div className="py-4 px-4 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Link to="/products">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Products
            </Button>
          </Link>
          <div>
            <h1 className="font-bold text-brand-blue">
              Create New Product
            </h1>
            <p className="text-gray-600 text-xs">
              Add a new product to your catalog with detailed information
            </p>
          </div>
        </div>

        <MasterDataValidation
          dependencies={[
            {
              data: productTypes,
              name: "Product Types",
              createPath: "/master-data-setup?tab=product-types",
              createButtonText: "Create Product Type"
            },
            {
              data: currencies,
              name: "Currencies", 
              createPath: "/master-data-setup?tab=currencies",
              createButtonText: "Create Currency"
            }
          ]}
        >
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter product name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="sku"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>SKU</FormLabel>
                        <FormControl>
                          <Input placeholder="Leave blank to auto-generate" {...field} />
                        </FormControl>
                        <FormDescription>
                          Unique product identifier. If left blank, one will be generated automatically.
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
                          placeholder="Describe your product..."
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="productTypeId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Type</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select product type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {loadingTypes ? (
                              <SelectItem value="loading" disabled>Loading...</SelectItem>
                            ) : (
                              productTypes.map((type: ProductType) => (
                                <SelectItem key={type.id} value={type.id.toString()}>
                                  {type.name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl>
                          <Input placeholder="Additional category tag" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Multi-Currency Pricing */}
            <MultiCurrencyPricing 
              prices={currencyPrices}
              onChange={setCurrencyPrices}
            />

            {/* Launch Date */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Product Launch
                </CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="launchDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Launch Date</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormDescription>
                        When this product becomes available
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Product Type & Inventory */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Warehouse className="h-5 w-5" />
                  Product Type & Inventory
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="isPhysical"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Physical Product</FormLabel>
                        <FormDescription>
                          Toggle off for digital products or services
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

                {isPhysical && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="inventory"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Initial Inventory</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0"
                              placeholder="0" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (grams)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0"
                              placeholder="0" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-green-500" />
                              Active
                            </div>
                          </SelectItem>
                          <SelectItem value="inactive">
                            <div className="flex items-center gap-2">
                              <AlertCircle className="h-4 w-4 text-gray-500" />
                              Inactive
                            </div>
                          </SelectItem>
                          <SelectItem value="discontinued">
                            <div className="flex items-center gap-2">
                              <AlertCircle className="h-4 w-4 text-red-500" />
                              Discontinued
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Document Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Document Attachment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Upload className="h-5 w-5 text-blue-600 mt-1" />
                    <div>
                      <h4 className="font-medium text-blue-900 mb-1">Add Documents After Creation</h4>
                      <p className="text-sm text-blue-700 mb-3">
                        Once your product is created, you'll be able to attach standard documents and specification templates to it.
                      </p>
                      <ul className="text-xs text-blue-600 space-y-1">
                        <li>• Standard documents (PDFs, Word docs, spreadsheets)</li>
                        <li>• Product specification templates from the proposal system</li>
                        <li>• Cloud storage integration with organized categorization</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row gap-4 justify-end">
                  <Link to="/products">
                    <Button type="button" variant="outline" className="w-full sm:w-auto">
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    className="w-full sm:w-auto"
                    disabled={createProductMutation.isPending}
                  >
                    {createProductMutation.isPending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Creating...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Create Product
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
            </form>
          </Form>
        </MasterDataValidation>
      </div>
    </AppLayout>
  );
}