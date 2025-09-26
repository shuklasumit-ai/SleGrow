import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Package, Save } from "lucide-react";
import { EnhancedProductSelection } from "@/components/leads/EnhancedProductSelection";

interface AddProductsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: string;
  companyDetails?: any;
  currentProducts?: any[];
}

export function AddProductsModal({ 
  open, 
  onOpenChange, 
  leadId, 
  companyDetails, 
  currentProducts = [] 
}: AddProductsModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // State for product selection
  const [selectedProducts, setSelectedProducts] = useState<Array<{
    id: number;
    name: string;
    sku: string;
    price: number;
    currency: string;
    currencySymbol: string;
    quantity: number;
    notes: string;
  }>>([]);

  // Get currency data
  const { data: currencies } = useQuery({
    queryKey: ["/api/currencies"],
    queryFn: async () => await apiRequest("/api/currencies"),
  });

  // Get company currency details
  const companyCurrency = currencies?.find((curr: any) => curr.code === companyDetails?.currency) || null;

  // Initialize with current products when modal opens
  useEffect(() => {
    if (open && currentProducts.length > 0) {
      const formattedProducts = currentProducts.map((product: any) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price || 0,
        currency: companyDetails?.currency || 'USD',
        currencySymbol: companyCurrency?.symbol || '$',
        quantity: product.quantity || 1,
        notes: product.notes || ''
      }));
      setSelectedProducts(formattedProducts);
    } else if (open) {
      setSelectedProducts([]);
    }
  }, [open, currentProducts, companyDetails, companyCurrency]);

  // Save products mutation
  const saveProductsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest(`/api/leads/${leadId}`, {
        method: 'PUT',
        body: JSON.stringify({
          associatedProducts: selectedProducts
        }),
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Products Updated",
        description: "Lead products have been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", leadId] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update lead products.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveProductsMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Package className="h-5 w-5 mr-2" />
            Add Products to Lead
          </DialogTitle>
          <DialogDescription>
            Select products to associate with this lead. You can adjust quantities and add notes for each product.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {companyCurrency ? (
            <EnhancedProductSelection
              leadCurrencyId={companyCurrency.id}
              leadCurrencyCode={companyCurrency.code}
              leadCurrencySymbol={companyCurrency.symbol}
              selectedProducts={selectedProducts}
              onProductsChange={setSelectedProducts}
            />
          ) : (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Company currency information is required to display product pricing
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Please ensure the company has a valid currency set before adding products.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={saveProductsMutation.isPending || !companyCurrency}
          >
            {saveProductsMutation.isPending ? (
              <>Saving...</>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Products
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}