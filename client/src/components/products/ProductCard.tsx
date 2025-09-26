
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Edit, Trash2 } from "lucide-react";

export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  description: string;
  category: string;
  inventory?: number;
  image?: string;
}

interface ProductCardProps {
  product: Product;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onAddToQuote?: (id: string) => void;
}

export function ProductCard({ product, onEdit, onDelete, onAddToQuote }: ProductCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="p-4 pb-0">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{product.name}</CardTitle>
            <div className="text-muted-foreground mt-1">SKU: {product.sku}</div>
          </div>
          <Badge variant="outline">{product.category}</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <div className="mt-2 line-clamp-2 text-muted-foreground">
          {product.description}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="font-semibold">{product.price.toLocaleString()}</div>
          {product.inventory !== undefined && (
            <div className="text-muted-foreground">
              Stock: {product.inventory}
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 grid grid-cols-3 gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          className="flex-1"
          onClick={() => onEdit?.(product.id)}
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          className="flex-1 text-red-500"
          onClick={() => onDelete?.(product.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        <Button 
          variant="default" 
          size="sm" 
          className="flex-1"
          onClick={() => onAddToQuote?.(product.id)}
        >
          <ShoppingCart className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
