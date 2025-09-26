import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Package, Plus, AlertTriangle, ExternalLink, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

interface SelectedProduct {
  id: number;
  name: string;
  sku: string;
  price: number;
  currency: string;
  currencySymbol: string;
  quantity: number;
  notes: string;
}

interface ProductWithPricing {
  id: number;
  name: string;
  sku: string;
  category?: string;
  description?: string;
  hasPricingInCurrency: boolean;
  price?: number;
  currencySymbol?: string;
}

interface EnhancedProductSelectionProps {
  leadCurrencyId: number;
  leadCurrencyCode: string;
  leadCurrencySymbol: string;
  selectedProducts: SelectedProduct[];
  onProductsChange: (products: SelectedProduct[]) => void;
}

export function EnhancedProductSelection({
  leadCurrencyId,
  leadCurrencyCode,
  leadCurrencySymbol,
  selectedProducts,
  onProductsChange
}: EnhancedProductSelectionProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch products with pricing information for the specific currency
  const { data: productsWithPricing, isLoading } = useQuery({
    queryKey: ["/api/products/with-pricing", leadCurrencyId],
    queryFn: async () => {
      const response = await fetch(`/api/products/with-pricing?currencyId=${leadCurrencyId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
  });

  // Filter products based on search term
  const filteredProducts = productsWithPricing?.filter((product: ProductWithPricing) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Handle product selection
  const handleProductSelect = (product: ProductWithPricing) => {
    if (!product.hasPricingInCurrency) {
      toast({
        title: "Pricing Not Available",
        description: `Product "${product.name}" doesn't have pricing in ${leadCurrencyCode}. Please add pricing first.`,
        variant: "destructive",
      });
      return;
    }

    const existingProduct = selectedProducts.find(p => p.id === product.id);
    if (existingProduct) {
      // Increase quantity if already selected
      onProductsChange(
        selectedProducts.map(p =>
          p.id === product.id
            ? { ...p, quantity: p.quantity + 1 }
            : p
        )
      );
    } else {
      // Add new product
      const newProduct: SelectedProduct = {
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price || 0,
        currency: leadCurrencyCode,
        currencySymbol: leadCurrencySymbol,
        quantity: 1,
        notes: ''
      };
      onProductsChange([...selectedProducts, newProduct]);
    }

    toast({
      title: "Product Added",
      description: `${product.name} has been added to the lead.`,
    });
  };

  // Handle product removal
  const handleProductRemove = (productId: number) => {
    onProductsChange(selectedProducts.filter(p => p.id !== productId));
    toast({
      title: "Product Removed",
      description: "Product has been removed from the lead.",
    });
  };

  // Helper function to handle quantity changes
  const handleQuantityChange = (productId: number, newQuantity: number) => {
    const updatedProducts = selectedProducts.map(p =>
      p.id === productId
        ? { ...p, quantity: Math.max(1, newQuantity) }
        : p
    );
    onProductsChange(updatedProducts);
  };

  // Helper function to handle notes changes
  const handleNotesChange = (productId: number, newNotes: string) => {
    const updatedProducts = selectedProducts.map(p =>
      p.id === productId
        ? { ...p, notes: newNotes }
        : p
    );
    onProductsChange(updatedProducts);
  };

  // Calculate total value
  const totalValue = selectedProducts.reduce((total, product) => 
    total + (Number(product.price || 0) * Number(product.quantity || 1)), 0
  );

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products by name, SKU, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Currency Info */}
        <Alert>
          <Package className="h-4 w-4" />
          <AlertDescription>
            Showing products with pricing in <strong>{leadCurrencyCode} ({leadCurrencySymbol})</strong>. 
            Products without pricing in this currency will show an option to add pricing.
          </AlertDescription>
        </Alert>
      </div>

      {/* Products Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">
            Available Products ({filteredProducts.length})
          </h3>
          {selectedProducts.length > 0 && (
            <Badge variant="secondary" className="px-3 py-1">
              {selectedProducts.length} selected • {leadCurrencySymbol}{Number(totalValue).toFixed(2)}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
            {filteredProducts.map((product: ProductWithPricing) => {
              const isSelected = selectedProducts.some(p => p.id === product.id);
              const selectedQuantity = selectedProducts.find(p => p.id === product.id)?.quantity || 0;

              return (
                <Card 
                  key={product.id} 
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    isSelected ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                  }`}
                  onClick={() => handleProductSelect(product)}
                >
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      {/* Product Name and Status */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium truncate">{product.name}</h4>
                          <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                        </div>
                        {isSelected && (
                          <Badge variant="default" className="ml-2">
                            {selectedQuantity}
                          </Badge>
                        )}
                      </div>

                      {/* Category */}
                      {product.category && (
                        <Badge variant="outline" className="text-xs">
                          {product.category}
                        </Badge>
                      )}

                      {/* Pricing Information */}
                      <div className="flex items-center justify-between">
                        {product.hasPricingInCurrency ? (
                          <div className="font-medium text-primary">
                            {product.currencySymbol}{Number(product.price || 0).toFixed(2)}
                          </div>
                        ) : (
                          <div className="flex items-center text-amber-600">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            <span className="text-xs">No {leadCurrencyCode} pricing</span>
                          </div>
                        )}

                        {!product.hasPricingInCurrency && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              // Navigate to product pricing
                              window.open(`/products/${product.id}/edit`, '_blank');
                            }}
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Add Pricing
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {!isLoading && filteredProducts.length === 0 && (
          <div className="text-center py-8">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {searchTerm ? 'No products found matching your search.' : 'No products available.'}
            </p>
          </div>
        )}
      </div>

      {/* Selected Products Summary */}
      {selectedProducts.length > 0 && (
        <div className="space-y-4">
          <Separator />
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium flex items-center">
              <ShoppingCart className="h-5 w-5 mr-2" />
              Selected Products ({selectedProducts.length})
            </h3>
            <div className="text-lg font-semibold text-primary">
              Total: {leadCurrencySymbol}{Number(totalValue).toFixed(2)}
            </div>
          </div>

          <div className="space-y-3">
            {selectedProducts.map((product) => (
              <Card key={product.id} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{product.name}</span>
                      <Badge variant="outline" className="text-xs">{product.sku}</Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleProductRemove(product.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      Remove
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Quantity Controls */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Quantity</label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleQuantityChange(product.id, Math.max(1, (product.quantity || 1) - 1))}
                          disabled={(product.quantity || 1) <= 1}
                          className="h-8 w-8 p-0"
                        >
                          -
                        </Button>
                        <Input
                          type="number"
                          value={product.quantity || 1}
                          onChange={(e) => handleQuantityChange(product.id, Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-16 text-center"
                          min="1"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleQuantityChange(product.id, (product.quantity || 1) + 1)}
                          className="h-8 w-8 p-0"
                        >
                          +
                        </Button>
                      </div>
                    </div>
                    
                    {/* Unit Price */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Unit Price</label>
                      <div className="text-sm font-medium text-green-600">
                        {product.currencySymbol || '$'}{Number(product.price || 0).toFixed(2)}
                      </div>
                    </div>
                    
                    {/* Total */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Total</label>
                      <div className="text-lg font-semibold text-primary">
                        {product.currencySymbol || '$'}{(Number(product.price || 0) * Number(product.quantity || 1)).toFixed(2)}
                      </div>
                    </div>
                  </div>
                  
                  {/* Notes */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">Notes (optional)</label>
                    <Input
                      placeholder="Add notes for this product..."
                      value={product.notes || ''}
                      onChange={(e) => handleNotesChange(product.id, e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}