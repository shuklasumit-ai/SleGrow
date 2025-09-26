import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Package,
  Filter,
  SortAsc,
  SortDesc,
  Calendar,
  User,
  DollarSign,
  Boxes,
  AlertCircle,
  Eye
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import type { Product, ProductType } from "@shared/schema";
import { AppLayout } from "@/components/layout/AppLayout";
import { Link } from "react-router-dom";
import { ProductFilters } from "@/components/products/ProductFilters";
import { formatCurrency } from "@/lib/utils";

export default function Products() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedProductType, setSelectedProductType] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<{ min: string; max: string }>({ min: "", max: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedProductForPrices, setSelectedProductForPrices] = useState<number | null>(null);
  
  const queryClient = useQueryClient();

  // Build query parameters for API call
  const buildFilters = () => {
    const params = new URLSearchParams();
    if (searchTerm) params.set("search", searchTerm);
    if (selectedStatus !== "all") params.set("status", selectedStatus);
    if (selectedProductType !== "all") params.set("productTypeId", selectedProductType);
    if (priceRange.min) params.set("minPrice", priceRange.min);
    if (priceRange.max) params.set("maxPrice", priceRange.max);
    return params.toString();
  };

  // Fetch products with filters
  const { data: products = [], isLoading, error } = useQuery({
    queryKey: ["/api/products", searchTerm, selectedStatus, selectedProductType, priceRange],
    queryFn: () => {
      const queryString = buildFilters();
      return apiRequest(`/api/products${queryString ? `?${queryString}` : ""}`);
    },
  });

  // Fetch product types for filter dropdown
  const { data: productTypes = [] } = useQuery({
    queryKey: ["/api/product-types"],
  });

  // Fetch currencies for currency formatting
  const { data: currencies = [] } = useQuery({
    queryKey: ["/api/currencies"],
  });

  // Fetch prices for selected product
  const { data: productPrices = [] } = useQuery({
    queryKey: ["/api/products", selectedProductForPrices, "prices"],
    queryFn: () => selectedProductForPrices ? apiRequest(`/api/products/${selectedProductForPrices}/prices`) : [],
    enabled: !!selectedProductForPrices,
  });

  // Fetch product statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/products/stats"],
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/products/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast.success("Product deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete product");
    },
  });

  const handleDelete = async (product: Product) => {
    deleteProductMutation.mutate(product.id);
  };

  // Sort products
  const sortedProducts = [...products].sort((a, b) => {
    let aValue = a[sortField];
    let bValue = b[sortField];

    // Handle null/undefined values
    if (aValue == null) aValue = "";
    if (bValue == null) bValue = "";

    // Convert to strings for comparison
    aValue = String(aValue);
    bValue = String(bValue);

    if (sortOrder === "asc") {
      return aValue.localeCompare(bValue);
    } else {
      return bValue.localeCompare(aValue);
    }
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "inactive": return "bg-gray-100 text-gray-800";
      case "discontinued": return "bg-red-100 text-red-800";
      case "out_of_stock": return "bg-yellow-100 text-yellow-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  const getInventoryStatus = (inventory: number, isPhysical: boolean) => {
    if (!isPhysical) return null;
    if (inventory === 0) return { label: "Out of Stock", color: "text-red-600" };
    if (inventory <= 10) return { label: "Low Stock", color: "text-yellow-600" };
    return { label: "In Stock", color: "text-green-600" };
  };

  return (
    <AppLayout title="Products">
      <div className="container mx-auto py-4 px-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-brand-blue mb-2">
              Product Management
            </h1>
            <p className="text-gray-600 text-sm md:text-base">
              Manage your product catalog with comprehensive pricing and inventory controls
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              Filters
            </Button>
            
            <Link to="/products/create">
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-blue-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Total Products</p>
                    <p className="text-lg font-semibold">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Boxes className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Active</p>
                    <p className="text-lg font-semibold">{stats.active}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Low Stock</p>
                    <p className="text-lg font-semibold">{stats.lowStock}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Out of Stock</p>
                    <p className="text-lg font-semibold">{stats.outOfStock}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search and Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search products by name, SKU, or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex gap-2">
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="discontinued">Discontinued</SelectItem>
                    <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={selectedProductType} onValueChange={setSelectedProductType}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Product Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {productTypes.map((type: ProductType) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Additional Filters */}
            {showFilters && (
              <div className="pt-4 border-t">
                <ProductFilters 
                  priceRange={priceRange}
                  onPriceRangeChange={setPriceRange}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Products Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Products ({sortedProducts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue mx-auto"></div>
                <p className="mt-2 text-sm text-muted-foreground">Loading products...</p>
              </div>
            ) : error ? (
              <div className="p-8 text-center">
                <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
                <p className="text-red-600">Failed to load products</p>
              </div>
            ) : sortedProducts.length === 0 ? (
              <div className="p-8 text-center">
                <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || selectedStatus !== "all" || selectedProductType !== "all" 
                    ? "Try adjusting your filters to see more results."
                    : "Get started by adding your first product."}
                </p>
                <Link to="/products/create">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead 
                        className="cursor-pointer hover:bg-gray-50 font-bold"
                        onClick={() => {
                          if (sortField === "name") {
                            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                          } else {
                            setSortField("name");
                            setSortOrder("asc");
                          }
                        }}
                      >
                        <div className="flex items-center gap-1">
                          Product
                          {sortField === "name" && (
                            sortOrder === "asc" ? <SortAsc className="h-3 w-3" /> : <SortDesc className="h-3 w-3" />
                          )}
                        </div>
                      </TableHead>
                      <TableHead className="font-bold">SKU</TableHead>
                      <TableHead className="font-bold">Type</TableHead>
                      <TableHead className="font-bold">Price</TableHead>
                      <TableHead className="font-bold">Inventory</TableHead>
                      <TableHead className="font-bold">Status</TableHead>
                      <TableHead 
                        className="cursor-pointer hover:bg-gray-50 font-bold"
                        onClick={() => {
                          if (sortField === "createdAt") {
                            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                          } else {
                            setSortField("createdAt");
                            setSortOrder("desc");
                          }
                        }}
                      >
                        <div className="flex items-center gap-1">
                          Created
                          {sortField === "createdAt" && (
                            sortOrder === "asc" ? <SortAsc className="h-3 w-3" /> : <SortDesc className="h-3 w-3" />
                          )}
                        </div>
                      </TableHead>
                      <TableHead className="font-bold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedProducts.map((product: Product) => {
                      const inventoryStatus = getInventoryStatus(product.inventory || 0, product.isPhysical);
                      
                      return (
                        <TableRow key={product.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{product.name}</div>
                              {product.description && (
                                <div className="text-sm text-muted-foreground line-clamp-1">
                                  {product.description}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          
                          <TableCell className="font-mono text-sm">
                            {product.sku}
                          </TableCell>
                          
                          <TableCell>
                            {product.productTypeName ? (
                              <Badge variant="outline">
                                {product.productTypeName}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-brand-blue hover:text-brand-blue/80"
                                  onClick={() => setSelectedProductForPrices(product.id)}
                                >
                                  See Price List
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle className="flex items-center gap-2">
                                    <DollarSign className="h-5 w-5" />
                                    Pricing for {product.name}
                                  </DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                  {productPrices.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                      <DollarSign className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                      <h3 className="text-lg font-medium text-gray-900 mb-2">No prices configured</h3>
                                      <p className="text-gray-500 mb-4">
                                        Add pricing information for this product to see it here.
                                      </p>
                                      <Link to={`/products/${product.id}/edit`}>
                                        <Button>
                                          <Plus className="h-4 w-4 mr-2" />
                                          Add Prices
                                        </Button>
                                      </Link>
                                    </div>
                                  ) : (
                                    <div className="grid gap-4">
                                      {productPrices.map((price: any) => {
                                        const currency = currencies.find((c: any) => c.id === price.currencyId);
                                        return (
                                          <div key={price.id} className="border rounded-lg p-4">
                                            <div className="flex items-center justify-between mb-3">
                                              <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="font-mono">
                                                  {currency?.code || 'Unknown'}
                                                </Badge>
                                                <span className="text-sm text-muted-foreground">
                                                  {currency?.name || 'Unknown Currency'}
                                                </span>
                                              </div>
                                              <Badge variant={price.isActive ? "default" : "secondary"}>
                                                {price.isActive ? "Active" : "Inactive"}
                                              </Badge>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                              {price.purchasePrice && (
                                                <div>
                                                  <div className="text-xs text-muted-foreground mb-1">Purchase Price</div>
                                                  <div className="font-medium">
                                                    {currency?.symbol || ''}{parseFloat(price.purchasePrice).toFixed(2)}
                                                  </div>
                                                </div>
                                              )}
                                              
                                              <div>
                                                <div className="text-xs text-muted-foreground mb-1">Selling Price</div>
                                                <div className="font-semibold text-lg">
                                                  {currency?.symbol || ''}{parseFloat(price.sellingPrice).toFixed(2)}
                                                </div>
                                              </div>
                                              
                                              {price.minSellingPrice && (
                                                <div>
                                                  <div className="text-xs text-muted-foreground mb-1">Min Selling Price</div>
                                                  <div className="font-medium">
                                                    {currency?.symbol || ''}{parseFloat(price.minSellingPrice).toFixed(2)}
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                            
                                            <div className="mt-3 pt-3 border-t grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                                              <div>
                                                <span>Valid From: </span>
                                                {new Date(price.priceValidFrom).toLocaleDateString()}
                                              </div>
                                              {price.priceValidTo && (
                                                <div>
                                                  <span>Valid To: </span>
                                                  {new Date(price.priceValidTo).toLocaleDateString()}
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                          
                          <TableCell>
                            {product.isPhysical ? (
                              <div className="space-y-1">
                                <div className="font-medium">{product.inventory || 0}</div>
                                {inventoryStatus && (
                                  <div className={`text-xs ${inventoryStatus.color}`}>
                                    {inventoryStatus.label}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <Badge variant="outline">Service</Badge>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            <Badge className={getStatusColor(product.status)}>
                              {product.status?.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(product.createdAt).toLocaleDateString()}
                          </TableCell>
                          
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Link to={`/products/${product.id}`}>
                                <Button variant="ghost" size="sm">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </Link>
                              
                              <Link to={`/products/${product.id}/edit`}>
                                <Button variant="ghost" size="sm">
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                              </Link>
                              
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Product</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{product.name}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(product)}
                                      className="bg-red-600 hover:bg-red-700"
                                      disabled={deleteProductMutation.isPending}
                                    >
                                      {deleteProductMutation.isPending ? "Deleting..." : "Delete"}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}