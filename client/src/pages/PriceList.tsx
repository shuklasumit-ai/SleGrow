import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Search, Filter, ChevronDown, DollarSign } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { ProductPrice } from "@shared/schema";
import { AppLayout } from "@/components/layout/AppLayout";

interface ProductWithPrice extends ProductPrice {
  productName: string;
  productSku: string;
  categoryName?: string;
  currencyCode: string;
  currencySymbol: string;
}

export default function PriceList() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCurrency, setSelectedCurrency] = useState<string>("all");
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Fetch products with prices
  const { data: priceList, isLoading: isLoadingPrices } = useQuery<ProductWithPrice[]>({
    queryKey: ['/api/price-list'],
  });

  // Fetch currencies for filter
  const { data: currencies = [] } = useQuery({
    queryKey: ['/api/currencies'],
  });

  // Fetch product types for category filter
  const { data: productTypes = [] } = useQuery({
    queryKey: ['/api/product-types'],
  });

  // Filter the price list based on search and filters
  const filteredPriceList = useMemo(() => {
    if (!priceList) return [];

    return priceList.filter((item) => {
      // Basic search filter
      const matchesSearch = !searchTerm || 
        item.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.productSku.toLowerCase().includes(searchTerm.toLowerCase());

      // Currency filter
      const matchesCurrency = selectedCurrency === "all" || 
        item.currencyCode === selectedCurrency;

      // Category filter
      const matchesCategory = selectedCategory === "all" || 
        item.categoryName === selectedCategory;

      // Price range filter
      const sellingPriceInDecimal = item.sellingPrice;
      const matchesMinPrice = !minPrice || sellingPriceInDecimal >= parseFloat(minPrice);
      const matchesMaxPrice = !maxPrice || sellingPriceInDecimal <= parseFloat(maxPrice);

      return matchesSearch && matchesCurrency && matchesCategory && matchesMinPrice && matchesMaxPrice;
    });
  }, [priceList, searchTerm, selectedCurrency, selectedCategory, minPrice, maxPrice]);

  const handleExportPDF = async () => {
    try {
      const response = await fetch('/api/price-list/export/pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          filters: {
            search: searchTerm,
            currency: selectedCurrency,
            category: selectedCategory,
            minPrice,
            maxPrice,
          }
        }),
      });

      if (!response.ok) throw new Error('Export failed');

      const text = await response.text();
      const blob = new Blob([text], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `price-list-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export Successful",
        description: "Price list has been exported as text file",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export price list",
        variant: "destructive",
      });
    }
  };

  const handleExportExcel = async () => {
    try {
      const response = await fetch('/api/price-list/export/excel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          filters: {
            search: searchTerm,
            currency: selectedCurrency,
            category: selectedCategory,
            minPrice,
            maxPrice,
          }
        }),
      });

      if (!response.ok) throw new Error('Export failed');

      const text = await response.text();
      const blob = new Blob([text], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `price-list-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export Successful",
        description: "Price list has been exported as CSV file",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export price list as CSV",
        variant: "destructive",
      });
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCurrency("all");
    setSelectedCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setIsAdvancedOpen(false);
  };

  if (isLoadingPrices) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-gray-300 rounded"></div>
          <div className="h-4 w-96 bg-gray-300 rounded"></div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <AppLayout title="Price List">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Price List</h1>
            <p className="text-muted-foreground">
              Manage and export your product pricing across different currencies
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleExportPDF} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Text
            </Button>
            <Button onClick={handleExportExcel} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              CSV
            </Button>
          </div>
        </div>

        {/* Compact Filter Section */}
        <Card className="py-4">
          <CardContent>
            {/* Basic Filters in Single Row */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
              <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Currencies</SelectItem>
                  {currencies.map((currency: any) => (
                    <SelectItem key={currency.id} value={currency.code}>
                      {currency.symbol} {currency.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {productTypes.map((type: any) => (
                    <SelectItem key={type.id} value={type.name}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  step="0.01"
                  className="h-10"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  step="0.01"
                  className="h-10"
                />
              </div>
              <Button
                variant="outline"
                onClick={clearFilters}
                className="h-10"
              >
                Clear
              </Button>
            </div>

            {/* Filter Summary - Only show if filters are active */}
            {(searchTerm || selectedCurrency !== "all" || selectedCategory !== "all" || minPrice || maxPrice) && (
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t">
                {searchTerm && <Badge variant="secondary" className="text-xs">Search: {searchTerm}</Badge>}
                {selectedCurrency !== "all" && <Badge variant="secondary" className="text-xs">Currency: {selectedCurrency}</Badge>}
                {selectedCategory !== "all" && <Badge variant="secondary" className="text-xs">Category: {selectedCategory}</Badge>}
                {minPrice && <Badge variant="secondary" className="text-xs">Min: ${minPrice}</Badge>}
                {maxPrice && <Badge variant="secondary" className="text-xs">Max: ${maxPrice}</Badge>}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Price List Table */}
        <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Price List ({filteredPriceList.length} items)
          </CardTitle>
          <CardDescription>
            Current pricing as of {new Date().toLocaleDateString()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredPriceList.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No products found matching your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product Name</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead className="text-right">Purchase Price</TableHead>
                    <TableHead className="text-right">Selling Price</TableHead>
                    <TableHead className="text-right">Min Price</TableHead>
                    <TableHead>Valid From</TableHead>
                    <TableHead>Valid To</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPriceList.map((item) => (
                    <TableRow key={`${item.productId}-${item.currencyId}`}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="font-mono text-sm">{item.productSku}</TableCell>
                      <TableCell>{item.categoryName || 'N/A'}</TableCell>
                      <TableCell>
                        <span className="font-mono">
                          {item.currencySymbol} {item.currencyCode}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {item.purchasePrice ? `${item.currencySymbol}${Number(item.purchasePrice).toFixed(2)}` : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {item.currencySymbol}{Number(item.sellingPrice).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {item.minSellingPrice ? `${item.currencySymbol}${Number(item.minSellingPrice).toFixed(2)}` : 'N/A'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {new Date(item.priceValidFrom).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-sm">
                        {item.priceValidTo ? new Date(item.priceValidTo).toLocaleDateString() : 'No expiry'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={item.isActive ? "default" : "secondary"}>
                          {item.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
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