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
  User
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { ProductTypeForm } from "./ProductTypeForm";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import type { ProductType } from "@shared/schema";

export function ProductTypesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingProductType, setEditingProductType] = useState<ProductType | null>(null);
  
  const queryClient = useQueryClient();

  // Fetch product types with search
  const { data: productTypes = [], isLoading, error } = useQuery({
    queryKey: ["/api/product-types", searchTerm],
    queryFn: () => apiRequest(`/api/product-types${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`),
  });

  // Fetch product type statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/product-types/stats"],
  });

  // Delete product type mutation
  const deleteProductTypeMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/product-types/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/product-types"] });
      queryClient.invalidateQueries({ queryKey: ["/api/product-types/stats"] });
      toast.success("Product type deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete product type");
    },
  });

  const handleDelete = async (productType: ProductType) => {
    deleteProductTypeMutation.mutate(productType.id);
  };

  const handleEdit = (productType: ProductType) => {
    setEditingProductType(productType);
  };

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ["/api/product-types"] });
    queryClient.invalidateQueries({ queryKey: ["/api/product-types/stats"] });
  };

  const handleEditSuccess = () => {
    setEditingProductType(null);
    queryClient.invalidateQueries({ queryKey: ["/api/product-types"] });
    queryClient.invalidateQueries({ queryKey: ["/api/product-types/stats"] });
  };

  // Sort product types
  const sortedProductTypes = [...productTypes].sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
  });

  const toggleSort = () => {
    setSortOrder(prev => prev === "desc" ? "asc" : "desc");
  };

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            Failed to load product types. Please try again.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      {/* Header and Stats */}
      <div className="flex flex-col gap-3 sm:gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-brand-blue flex items-center gap-2">
              <Package className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 flex-shrink-0" />
              Product Types
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
              Define and manage product categories that will be used in product creation
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-brand-blue hover:bg-brand-blue/90 w-full sm:w-auto flex-shrink-0">
                <Plus className="h-4 w-4 mr-2" />
                Add Product Type
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Product Type</DialogTitle>
                <DialogDescription>
                  Add a new product type. The code will be generated automatically.
                </DialogDescription>
              </DialogHeader>
              <ProductTypeForm onSuccess={handleCreateSuccess} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Total Product Types</p>
                    <p className="text-xl sm:text-2xl font-bold text-brand-blue">{stats.total}</p>
                  </div>
                  <Package className="h-6 w-6 sm:h-8 sm:w-8 text-brand-blue/60 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Active Types</p>
                    <p className="text-xl sm:text-2xl font-bold text-green-600">{stats.active}</p>
                  </div>
                  <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Inactive Types</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-500">{stats.inactive}</p>
                  </div>
                  <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-gray-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Search and Controls */}
      <Card className="w-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">Manage Product Types</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search product types..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 text-sm"
              />
            </div>
            <div className="flex gap-2 sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSort}
                className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
              >
                {sortOrder === "desc" ? <SortDesc className="h-3 w-3 sm:h-4 sm:w-4" /> : <SortAsc className="h-3 w-3 sm:h-4 sm:w-4" />}
                {sortOrder === "desc" ? "Newest" : "Oldest"}
              </Button>
            </div>
          </div>

          {/* Product Types Table - Full width with proper responsive handling */}
          <div className="w-full overflow-hidden rounded-md border">
            <div className="overflow-x-auto">
              <Table className="w-full min-w-[500px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[25%] min-w-[100px]">Name</TableHead>
                    <TableHead className="w-[15%] min-w-[80px]">Code</TableHead>
                    <TableHead className="w-[35%] min-w-[140px] hidden sm:table-cell">Description</TableHead>
                    <TableHead className="w-[10%] min-w-[70px]">Status</TableHead>
                    <TableHead className="w-[15%] min-w-[80px] hidden lg:table-cell">Created</TableHead>
                    <TableHead className="text-right w-[15%] min-w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      Loading product types...
                    </TableCell>
                  </TableRow>
                ) : sortedProductTypes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-sm">
                      {searchTerm ? "No product types found matching your search." : "No product types found. Create your first product type to get started."}
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedProductTypes.map((productType) => (
                    <TableRow key={productType.id}>
                      <TableCell className="font-medium text-xs sm:text-sm py-2 sm:py-3">
                        <div className="break-words pr-2">{productType.name}</div>
                      </TableCell>
                      <TableCell className="py-2 sm:py-3">
                        <Badge variant="secondary" className="font-mono text-xs px-2 py-0.5">
                          {productType.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm py-2 sm:py-3 hidden sm:table-cell">
                        <div className="break-words pr-2 max-w-[200px]">
                          {productType.description || "—"}
                        </div>
                      </TableCell>
                      <TableCell className="py-2 sm:py-3">
                        <Badge variant={productType.isActive ? "default" : "secondary"} className="text-xs px-2 py-0.5">
                          {productType.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell py-2 sm:py-3">
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3" />
                          <span className="whitespace-nowrap">{new Date(productType.createdAt).toLocaleDateString()}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right py-2 sm:py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(productType)}
                            className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="delete-button h-7 w-7 sm:h-8 sm:w-8 p-0">
                                <Trash2 className="h-3 w-3 delete-icon" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Product Type</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{productType.name}"? 
                                  This action cannot be undone and may affect existing products.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(productType)}
                                  className="bg-red-600 hover:bg-red-700"
                                  disabled={deleteProductTypeMutation.isPending}
                                >
                                  {deleteProductTypeMutation.isPending ? "Deleting..." : "Delete"}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      {editingProductType && (
        <Dialog open={true} onOpenChange={() => setEditingProductType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Product Type</DialogTitle>
              <DialogDescription>
                Update the product type details. The code cannot be changed.
              </DialogDescription>
            </DialogHeader>
            <ProductTypeForm 
              productType={editingProductType}
              onSuccess={handleEditSuccess}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}