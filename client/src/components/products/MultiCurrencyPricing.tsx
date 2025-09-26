import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, X, DollarSign, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { Currency } from "@shared/schema";

export interface CurrencyPrice {
  currencyId: number;
  currencyCode: string;
  currencySymbol: string;
  purchasePrice: number | null;
  sellingPrice: number;
  minSellingPrice: number | null;
  isActive: boolean;
}

interface MultiCurrencyPricingProps {
  prices: CurrencyPrice[];
  onChange: (prices: CurrencyPrice[]) => void;
  className?: string;
}

export function MultiCurrencyPricing({ prices, onChange, className }: MultiCurrencyPricingProps) {
  const [showAddCurrency, setShowAddCurrency] = useState(false);

  // Fetch available currencies
  const { data: currencies = [], isLoading: currenciesLoading } = useQuery({
    queryKey: ["/api/currencies"],
  });

  // Get currencies not yet added
  const availableCurrencies = currencies.filter(
    (currency: Currency) => !prices.some(price => price.currencyId === currency.id)
  );

  const addCurrency = (currencyId: number) => {
    const currency = currencies.find((c: Currency) => c.id === currencyId);
    if (!currency) return;

    const newPrice: CurrencyPrice = {
      currencyId: currency.id,
      currencyCode: currency.code,
      currencySymbol: currency.symbol,
      purchasePrice: null,
      sellingPrice: 0,
      minSellingPrice: null,
      isActive: true,
    };

    onChange([...prices, newPrice]);
    setShowAddCurrency(false);
  };

  const updatePrice = (currencyId: number, field: keyof CurrencyPrice, value: any) => {
    const updatedPrices = prices.map(price => 
      price.currencyId === currencyId ? { ...price, [field]: value } : price
    );
    onChange(updatedPrices);
  };

  const removePrice = (currencyId: number) => {
    const updatedPrices = prices.filter(price => price.currencyId !== currencyId);
    onChange(updatedPrices);
  };

  if (currenciesLoading) {
    return <div className="animate-pulse">Loading currencies...</div>;
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Multi-Currency Pricing
          </CardTitle>
          {availableCurrencies.length > 0 && (
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={() => setShowAddCurrency(!showAddCurrency)}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Currency
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Set specific prices for each currency instead of relying on conversion rates
        </p>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Add Currency Dropdown */}
        {showAddCurrency && (
          <Card className="border-dashed">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Select onValueChange={(value) => addCurrency(parseInt(value))}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select currency to add" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCurrencies.map((currency: Currency) => (
                      <SelectItem key={currency.id} value={currency.id.toString()}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">{currency.code}</span>
                          <span>{currency.name}</span>
                          <span className="text-muted-foreground">({currency.symbol})</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddCurrency(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Currency Price Cards */}
        {prices.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No currency pricing configured</p>
            <p className="text-xs">Add currencies to set specific prices for each market</p>
          </div>
        ) : (
          <div className="space-y-3">
            {prices.map((price) => (
              <Card key={price.currencyId} className="relative">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className="font-mono">
                        {price.currencyCode}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {price.currencySymbol}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={price.isActive}
                          onCheckedChange={(checked) => 
                            updatePrice(price.currencyId, 'isActive', checked)
                          }
                        />
                        <Label className="text-xs">Active</Label>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removePrice(price.currencyId)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">
                        Purchase Price ({price.currencySymbol})
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={price.purchasePrice || ""}
                        onChange={(e) => 
                          updatePrice(
                            price.currencyId, 
                            'purchasePrice', 
                            e.target.value ? parseFloat(e.target.value) : null
                          )
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">
                        Selling Price ({price.currencySymbol}) *
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={price.sellingPrice}
                        onChange={(e) => 
                          updatePrice(
                            price.currencyId, 
                            'sellingPrice', 
                            parseFloat(e.target.value) || 0
                          )
                        }
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">
                        Min Selling Price ({price.currencySymbol})
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={price.minSellingPrice || ""}
                        onChange={(e) => 
                          updatePrice(
                            price.currencyId, 
                            'minSellingPrice', 
                            e.target.value ? parseFloat(e.target.value) : null
                          )
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {prices.length > 0 && availableCurrencies.length === 0 && (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-sm">All available currencies have been added</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}