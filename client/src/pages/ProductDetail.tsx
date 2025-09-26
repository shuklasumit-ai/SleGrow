import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  Edit3, 
  Package, 
  DollarSign, 
  Calendar,
  Tag,
  Warehouse,
  AlertCircle,
  Loader2
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProductDocuments } from "@/components/products/ProductDocuments";
import type { Product, ProductType, Currency, CurrencyPrice } from "@shared/schema";

export default function ProductDetail() {
  const { id } = useParams();

  // Fetch product data
  const { data: product, isLoading: loadingProduct, error } = useQuery({
    queryKey: ["/api/products", id],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) throw new Error('Failed to fetch product');
      return response.json();
    }
  });

  // Fetch product prices
  const { data: productPrices = [] } = useQuery({
    queryKey: ["/api/products", id, "prices"],
    queryFn: async () => {
      const response = await fetch(`/api/products/${id}/prices`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!product
  });

  if (loadingProduct) {
    return (
      <AppLayout title="Product Details">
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
      <AppLayout title="Product Details">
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
    <AppLayout title={`Product: ${product.name}`}>
      <div className="py-4 px-4 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link to="/products">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Products
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-brand-blue">
                {product.name}
              </h1>
              <p className="text-gray-600 text-sm md:text-base">
                Product Details and Information
              </p>
            </div>
          </div>
          <Link to={`/products/${product.id}/edit`}>
            <Button>
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Product
            </Button>
          </Link>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium text-sm text-gray-500 mb-1">Product Name</h3>
                  <p className="text-base">{product.name}</p>
                </div>
                <div>
                  <h3 className="font-medium text-sm text-gray-500 mb-1">SKU</h3>
                  <p className="text-base font-mono">{product.sku || 'Not set'}</p>
                </div>
                <div>
                  <h3 className="font-medium text-sm text-gray-500 mb-1">Status</h3>
                  <Badge variant={product.isActive ? "default" : "secondary"}>
                    {product.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div>
                  <h3 className="font-medium text-sm text-gray-500 mb-1">Product Type</h3>
                  <p className="text-base">{product.productTypeId || 'Not categorized'}</p>
                </div>
                {product.category && (
                  <div>
                    <h3 className="font-medium text-sm text-gray-500 mb-1">Category</h3>
                    <Badge variant="outline">
                      <Tag className="h-3 w-3 mr-1" />
                      {product.category}
                    </Badge>
                  </div>
                )}
                <div>
                  <h3 className="font-medium text-sm text-gray-500 mb-1">Product Type</h3>
                  <Badge variant="outline">
                    {product.isPhysical ? "Physical Product" : "Digital/Service"}
                  </Badge>
                </div>
              </div>
              
              {product.description && (
                <>
                  <Separator />
                  <div>
                    <h3 className="font-medium text-sm text-gray-500 mb-2">Description</h3>
                    <p className="text-base text-gray-700 leading-relaxed">{product.description}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Multi-Currency Pricing */}
          {productPrices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Multi-Currency Pricing
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {productPrices.map((price: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-lg">{price.currencySymbol} {price.currencyCode}</span>
                          <Badge variant={price.isActive ? "default" : "secondary"}>
                            {price.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Selling Price:</span>
                          <p className="font-medium text-green-600">
                            {price.currencySymbol}{price.sellingPrice}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500">Purchase Price:</span>
                          <p className="font-medium">
                            {price.currencySymbol}{price.purchasePrice || '0.00'}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500">Min Selling Price:</span>
                          <p className="font-medium text-orange-600">
                            {price.currencySymbol}{price.minSellingPrice || '0.00'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Inventory & Physical Details */}
          {product.isPhysical && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Warehouse className="h-5 w-5" />
                  Inventory & Physical Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-medium text-sm text-gray-500 mb-1">Current Inventory</h3>
                    <p className="text-base font-medium">
                      {product.inventory || 0} units
                    </p>
                  </div>
                  {product.weight && (
                    <div>
                      <h3 className="font-medium text-sm text-gray-500 mb-1">Weight</h3>
                      <p className="text-base">{product.weight} kg</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Launch Information */}
          {product.launchDate && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Launch Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <h3 className="font-medium text-sm text-gray-500 mb-1">Launch Date</h3>
                  <p className="text-base">
                    {new Date(product.launchDate).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Product Documents */}
          <ProductDocuments 
            productId={parseInt(id!)}
            productName={product.name}
          />
        </div>
      </div>
    </AppLayout>
  );
}