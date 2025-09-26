import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "sonner";
import type { Currency, InsertCurrency, UpdateCurrency } from "@shared/schema";

// Predefined currency data with symbols
const COMMON_CURRENCIES = {
  USD: { name: "US Dollar", symbol: "$" },
  EUR: { name: "Euro", symbol: "€" },
  GBP: { name: "British Pound", symbol: "£" },
  JPY: { name: "Japanese Yen", symbol: "¥" },
  CAD: { name: "Canadian Dollar", symbol: "C$" },
  AUD: { name: "Australian Dollar", symbol: "A$" },
  CHF: { name: "Swiss Franc", symbol: "CHF" },
  CNY: { name: "Chinese Yuan", symbol: "¥" },
  INR: { name: "Indian Rupee", symbol: "₹" },
  KRW: { name: "South Korean Won", symbol: "₩" },
  SGD: { name: "Singapore Dollar", symbol: "S$" },
  NZD: { name: "New Zealand Dollar", symbol: "NZ$" },
  HKD: { name: "Hong Kong Dollar", symbol: "HK$" },
  SEK: { name: "Swedish Krona", symbol: "kr" },
  NOK: { name: "Norwegian Krone", symbol: "kr" },
  DKK: { name: "Danish Krone", symbol: "kr" },
  PLN: { name: "Polish Złoty", symbol: "zł" },
  CZK: { name: "Czech Koruna", symbol: "Kč" },
  HUF: { name: "Hungarian Forint", symbol: "Ft" },
  RUB: { name: "Russian Ruble", symbol: "₽" },
  BRL: { name: "Brazilian Real", symbol: "R$" },
  MXN: { name: "Mexican Peso", symbol: "$" },
  ZAR: { name: "South African Rand", symbol: "R" },
  TRY: { name: "Turkish Lira", symbol: "₺" },
  AED: { name: "UAE Dirham", symbol: "د.إ" },
  SAR: { name: "Saudi Riyal", symbol: "﷼" },
  EGP: { name: "Egyptian Pound", symbol: "£" },
  THB: { name: "Thai Baht", symbol: "฿" },
  VND: { name: "Vietnamese Dong", symbol: "₫" },
  IDR: { name: "Indonesian Rupiah", symbol: "Rp" },
  MYR: { name: "Malaysian Ringgit", symbol: "RM" },
  PHP: { name: "Philippine Peso", symbol: "₱" }
};

interface CurrencyFormProps {
  currency?: Currency;
  onSuccess: () => void;
}

export function CurrencyForm({ currency, onSuccess }: CurrencyFormProps) {
  const [formData, setFormData] = useState({
    code: currency?.code || "",
    name: currency?.name || "",
    symbol: currency?.symbol || "",
    isDefault: currency?.isDefault || false,
    decimalPlaces: currency?.decimalPlaces || 2,
  });

  const queryClient = useQueryClient();

  const createCurrencyMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const currencyData: InsertCurrency = {
        ...data,
        isActive: true,
      };
      return apiRequest("/api/currencies", {
        method: "POST",
        body: JSON.stringify(currencyData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/currencies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/currencies/stats"] });
      toast.success("Currency created successfully");
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create currency");
    },
  });

  const updateCurrencyMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const updateData: UpdateCurrency = data;
      return apiRequest(`/api/currencies/${currency!.id}`, {
        method: "PUT",
        body: JSON.stringify(updateData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/currencies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/currencies/stats"] });
      toast.success("Currency updated successfully");
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update currency");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currency) {
      updateCurrencyMutation.mutate(formData);
    } else {
      createCurrencyMutation.mutate(formData);
    }
  };

  const handleCurrencySelect = (currencyCode: string) => {
    const currencyInfo = COMMON_CURRENCIES[currencyCode as keyof typeof COMMON_CURRENCIES];
    if (currencyInfo) {
      setFormData({
        ...formData,
        code: currencyCode,
        name: currencyInfo.name,
        symbol: currencyInfo.symbol,
      });
    }
  };

  const isLoading = createCurrencyMutation.isPending || updateCurrencyMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4">
        <div>
          <Label htmlFor="currencySelect">Quick Select Currency</Label>
          <Select onValueChange={handleCurrencySelect} value={formData.code}>
            <SelectTrigger>
              <SelectValue placeholder="Select a common currency..." />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(COMMON_CURRENCIES).map(([code, info]) => (
                <SelectItem key={code} value={code}>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{code}</Badge>
                    <span>{info.symbol}</span>
                    <span>{info.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="code">Currency Code *</Label>
            <Input
              id="code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              placeholder="USD"
              maxLength={3}
              required
            />
          </div>
          <div>
            <Label htmlFor="symbol">Symbol *</Label>
            <Input
              id="symbol"
              value={formData.symbol}
              onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
              placeholder="$"
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="name">Currency Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="US Dollar"
            required
          />
        </div>

        <div>
          <Label htmlFor="decimalPlaces">Decimal Places</Label>
          <Select
            value={formData.decimalPlaces.toString()}
            onValueChange={(value) => setFormData({ ...formData, decimalPlaces: parseInt(value) })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0 (No decimals)</SelectItem>
              <SelectItem value="2">2 (Standard)</SelectItem>
              <SelectItem value="3">3 (High precision)</SelectItem>
              <SelectItem value="4">4 (Very high precision)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="isDefault">Set as Default Currency</Label>
            <p className="text-sm text-muted-foreground">
              This will become the system default currency
            </p>
          </div>
          <Switch
            id="isDefault"
            checked={formData.isDefault}
            onCheckedChange={(checked) => setFormData({ ...formData, isDefault: checked })}
          />
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : currency ? "Update Currency" : "Create Currency"}
        </Button>
      </div>
    </form>
  );
}