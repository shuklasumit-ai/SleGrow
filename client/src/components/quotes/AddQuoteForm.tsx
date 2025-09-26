
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { X, PlusCircle } from "lucide-react";

interface AddQuoteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface QuoteItem {
  id: string;
  product: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export function AddQuoteForm({ open, onOpenChange }: AddQuoteFormProps) {
  const [formData, setFormData] = useState({
    leadName: "",
    accountName: "",
    title: "",
    expirationDate: "",
    status: "draft",
    notes: "",
  });
  
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([
    { id: "1", product: "", quantity: 1, unitPrice: 0, totalPrice: 0 }
  ]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleItemChange = (id: string, field: string, value: string | number) => {
    setQuoteItems((items) =>
      items.map((item) => {
        if (item.id === id) {
          const updatedItem = { ...item, [field]: value };
          // Recalculate total price if quantity or unitPrice changes
          if (field === "quantity" || field === "unitPrice") {
            updatedItem.totalPrice = Number(updatedItem.quantity) * Number(updatedItem.unitPrice);
          }
          return updatedItem;
        }
        return item;
      })
    );
  };

  const addQuoteItem = () => {
    const newId = (quoteItems.length + 1).toString();
    setQuoteItems([
      ...quoteItems,
      { id: newId, product: "", quantity: 1, unitPrice: 0, totalPrice: 0 }
    ]);
  };

  const removeQuoteItem = (id: string) => {
    if (quoteItems.length === 1) {
      return; // Keep at least one item
    }
    setQuoteItems(quoteItems.filter(item => item.id !== id));
  };

  const calculateTotal = () => {
    return quoteItems.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  const handleSubmit = () => {
    // Form validation
    if (!formData.leadName || !formData.title) {
      toast({
        title: "Missing required fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Validate quote items
    const invalidItems = quoteItems.some(item => !item.product);
    if (invalidItems) {
      toast({
        title: "Invalid quote items",
        description: "Please select a product for each line item",
        variant: "destructive",
      });
      return;
    }

    // Simulate form submission
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onOpenChange(false);
      toast({
        title: "Quote created successfully",
        description: `Quote "${formData.title}" has been created`,
      });
      setFormData({
        leadName: "",
        accountName: "",
        title: "",
        expirationDate: "",
        status: "draft",
        notes: "",
      });
      setQuoteItems([{ id: "1", product: "", quantity: 1, unitPrice: 0, totalPrice: 0 }]);
    }, 1000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Quote</DialogTitle>
          <DialogDescription>
            Create a new quote for a lead or account. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <label htmlFor="leadName" className="text-sm font-medium">
                Lead Name *
              </label>
              <Input
                id="leadName"
                name="leadName"
                placeholder="John Doe"
                value={formData.leadName}
                onChange={handleInputChange}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="accountName" className="text-sm font-medium">
                Account
              </label>
              <Input
                id="accountName"
                name="accountName"
                placeholder="Acme Corp"
                value={formData.accountName}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <label htmlFor="title" className="text-sm font-medium">
                Quote Title *
              </label>
              <Input
                id="title"
                name="title"
                placeholder="Enterprise Package - Q2 2023"
                value={formData.title}
                onChange={handleInputChange}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="status" className="text-sm font-medium">
                Status
              </label>
              <Select 
                value={formData.status} 
                onValueChange={(value) => handleSelectChange("status", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <label htmlFor="expirationDate" className="text-sm font-medium">
              Expiration Date
            </label>
            <Input
              id="expirationDate"
              name="expirationDate"
              type="date"
              value={formData.expirationDate}
              onChange={handleInputChange}
            />
          </div>

          <div className="border rounded-md p-4">
            <div className="font-medium mb-4">Quote Items</div>
            
            <div className="grid grid-cols-12 gap-2 mb-2 text-sm font-medium">
              <div className="col-span-5">Product</div>
              <div className="col-span-2">Quantity</div>
              <div className="col-span-2">Unit Price</div>
              <div className="col-span-2">Total</div>
              <div className="col-span-1"></div>
            </div>
            
            {quoteItems.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 mb-2 items-center">
                <div className="col-span-5">
                  <Input
                    placeholder="Select product"
                    value={item.product}
                    onChange={(e) => handleItemChange(item.id, "product", e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(item.id, "quantity", Number(e.target.value))}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(item.id, "unitPrice", Number(e.target.value))}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    value={item.totalPrice.toFixed(2)}
                    readOnly
                    disabled
                  />
                </div>
                <div className="col-span-1 flex justify-center">
                  <Button 
                    type="button"
                    variant="ghost" 
                    size="icon"
                    onClick={() => removeQuoteItem(item.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            
            <div className="flex justify-between items-center mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex items-center"
                onClick={addQuoteItem}
              >
                <PlusCircle className="h-4 w-4 mr-1" />
                Add Item
              </Button>
              
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Total</div>
                <div className="font-medium">${calculateTotal().toFixed(2)}</div>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <label htmlFor="notes" className="text-sm font-medium">
              Notes
            </label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Additional notes about this quote"
              className="min-h-[100px]"
              value={formData.notes}
              onChange={handleInputChange}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create Quote"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
