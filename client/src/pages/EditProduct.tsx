import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import { updateProductSchema, type UpdateProduct, type Product, type ProductType, type Currency } from "@shared/schema";
import { MultiCurrencyPricing, type CurrencyPrice } from "@/components/products/MultiCurrencyPricing";
import { MasterDataValidation } from "@/components/ui/master-data-warning";
import { AppLayout } from "@/components/layout/AppLayout";
import { Link, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { ProductDocumentUpload } from "@/components/products/ProductDocumentUpload";

// Extended schema for form validation - remove pricing fields for multi-currency support
const editProductSchema = updateProductSchema.omit({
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

type EditProductFormData = z.infer<typeof editProductSchema>;

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const productId = parseInt(id || "0");
  const [currencyPrices, setCurrencyPrices] = useState<CurrencyPrice[]>([]);

  // Fetch product data
  const { data: product, isLoading: loadingProduct, error } = useQuery({
    queryKey: ["/api/products", productId],
    queryFn: () => apiRequest(`/api/products/${productId}`),
    enabled: !!productId,
  });

  // Fetch product prices
  const { data: productPrices = [] } = useQuery({
    queryKey: ["/api/products", productId, "prices"],
    queryFn: () => apiRequest(`/api/products/${productId}/prices`),
    enabled: !!productId,
  });

  // Fetch product types and currencies for dropdowns and validation
  const { data: productTypes = [], isLoading: loadingTypes } = useQuery({
    queryKey: ["/api/product-types"],
  });

  const { data: currencies = [], isLoading: loadingCurrencies } = useQuery({
    queryKey: ["/api/currencies"],
  });

  const form = useForm<EditProductFormData>({
    resolver: zodResolver(editProductSchema),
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



  // Update form when product data is loaded
  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name || "",
        sku: product.sku || "",
        description: product.description || "",
        productTypeId: product.productTypeId || undefined,
        category: product.category || "",
        inventory: product.inventory || 0,
        weight: product.weight || undefined,
        status: product.status || "active",
        isActive: product.isActive ?? true,
        isPhysical: product.isPhysical ?? true,
        launchDate: product.launchDate ? new Date(product.launchDate).toISOString().split('T')[0] : undefined,
      });
    }
  }, [product, form]);

  // Initialize currency prices when product prices load
  useEffect(() => {
    if (productPrices && productPrices.length > 0) {
      const formattedPrices = productPrices.map((price: any) => ({
        currencyId: price.currencyId,
        currencyCode: price.currency?.code || price.currencyCode,
        currencySymbol: price.currency?.symbol || price.currencySymbol,
        purchasePrice: price.purchasePrice,
        sellingPrice: price.sellingPrice,
        minSellingPrice: price.minSellingPrice,
        isActive: price.isActive,
      }));
      setCurrencyPrices(formattedPrices);
    }
  }, [productPrices]);

  const updateProductMutation = useMutation({
    mutationFn: async (data: UpdateProduct) => {
      // First update the product
      const updatedProduct = await apiRequest(`/api/products/${productId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });

      // Then update multi-currency prices if any
      if (currencyPrices.length > 0) {
        await apiRequest(`/api/products/${productId}/prices`, {
          method: "POST",
          body: JSON.stringify({ prices: currencyPrices }),
        });
      }

      return updatedProduct;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products", productId] });
      queryClient.invalidateQueries({ queryKey: ["/api/products", productId, "prices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast.success("Product updated successfully!");
      navigate("/products");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update product");
    },
  });

  const onSubmit = async (data: EditProductFormData) => {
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

      // Convert form data to match API expectations - exclude currency pricing fields
      const productData: UpdateProduct = {
        ...data,
        productTypeId: data.productTypeId || null,
        inventory: data.inventory || 0,
        weight: data.weight || null,
        launchDate: data.launchDate ? new Date(data.launchDate) : null,
      };

      // Remove undefined values
      Object.keys(productData).forEach(key => {
        if (productData[key] === undefined) {
          delete productData[key];
        }
      });

      await updateProductMutation.mutateAsync(productData);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  const isPhysical = form.watch("isPhysical");

  if (loadingProduct) {
    return (
      <AppLayout title="Edit Product">
        <div className="py-4 px-4 max-w-4xl">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Loading product...</p>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !product) {
    return (
      <AppLayout title="Edit Product">
        <div className="py-4 px-4 max-w-4xl">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 mb-4">Product not found or failed to load</p>
              <Link to="/products">
                <Button>Back to Products</Button>
              </Link>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Edit Product">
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
            <h1 className="text-2xl md:text-3xl font-bold text-brand-blue">
              Edit Product
            </h1>
            <p className="text-gray-600 text-sm md:text-base">
              Update product information and settings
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
                          <Input placeholder="Product SKU" {...field} />
                        </FormControl>
                        <FormDescription>
                          Unique product identifier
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
                  <DollarSign className="h-5 w-5" />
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
                          <FormLabel>Current Inventory</FormLabel>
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
                      <Select onValueChange={field.onChange} value={field.value}>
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

            {/* Document Management */}
            <ProductDocumentUpload 
              productId={productId}
              productName={product?.name || 'Product'}
              variant="card"
            />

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
                    disabled={updateProductMutation.isPending}
                  >
                    {updateProductMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Update Product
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