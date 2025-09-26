import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Package, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface ProductSelectorProps {
  onSelect: (product: any) => void;
  onCreateNew?: (productData: any) => void;
}

export function ProductSelector({ onSelect, onCreateNew }: ProductSelectorProps) {
  const [search, setSearch] = useState("");

  // Fetch products
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['/api/products', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('q', search);
      
      const response = await fetch(`/api/quotes/products/search?${params}`);
      if (!response.ok) throw new Error('Failed to fetch products');
      return response.json();
    },
    enabled: search.length >= 2 || search === "", // Allow empty search to show all products
    select: (data) => Array.isArray(data) ? data : []
  });

  const filteredProducts = products.filter(product => 
    !search || 
    product.name.toLowerCase().includes(search.toLowerCase()) ||
    product.sku.toLowerCase().includes(search.toLowerCase()) ||
    (product.description && product.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          type="search" 
          placeholder="Search products by name, SKU, or description..." 
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Create New Product Option */}
      {search && (
        <div className="border rounded-md p-4 bg-muted/50">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Create New Product</h4>
              <p className="text-sm text-muted-foreground">
                Create "{search}" as a new product
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                if (onCreateNew) {
                  onCreateNew({ name: search });
                } else {
                  // Fallback: select as custom product
                  onSelect({
                    id: null,
                    name: search,
                    price: 0,
                    isCustom: true
                  });
                }
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create
            </Button>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="border rounded-md max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <div className="text-center">
              <Package className="h-8 w-8 animate-pulse mx-auto mb-2 text-muted-foreground" />
              <p className="text-muted-foreground">Loading products...</p>
            </div>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    {search ? `No products found matching "${search}"` : "No products available"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.map((product) => (
                  <TableRow 
                    key={product.id} 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onSelect(product)}
                  >
                    <TableCell>
                      <div>
                        <div className="font-medium">{product.name}</div>
                        {product.description && (
                          <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                            {product.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.sku}</Badge>
                    </TableCell>
                    <TableCell>
                      {product.category || '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(product.price || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(product);
                        }}
                      >
                        Select
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Quick Tips */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p>• Click on a product row or use the Select button to choose a product</p>
        <p>• Use the search to find specific products quickly</p>
        <p>• Create new products on-the-fly by typing the name and clicking Create</p>
      </div>
    </div>
  );
}