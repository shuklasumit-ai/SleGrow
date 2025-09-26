import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, DollarSign, X } from "lucide-react";

interface PriceRange {
  min: string;
  max: string;
}

interface ProductFiltersProps {
  priceRange: PriceRange;
  onPriceRangeChange: (priceRange: PriceRange) => void;
  onDateRangeChange?: (dateRange: { start?: string; end?: string }) => void;
}

export function ProductFilters({ 
  priceRange, 
  onPriceRangeChange,
  onDateRangeChange
}: ProductFiltersProps) {
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  const handleDateRangeChange = (field: 'start' | 'end', value: string) => {
    const newDateRange = { ...dateRange, [field]: value };
    setDateRange(newDateRange);
    onDateRangeChange?.(newDateRange);
  };

  const clearFilters = () => {
    onPriceRangeChange({ min: "", max: "" });
    setDateRange({ start: "", end: "" });
    onDateRangeChange?.({ start: "", end: "" });
  };

  const hasActiveFilters = priceRange.min || priceRange.max || dateRange.start || dateRange.end;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Advanced Filters</h3>
        {hasActiveFilters && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={clearFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-3 w-3 mr-1" />
            Clear filters
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Price Range Filter */}
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <Label className="text-sm font-medium">Price Range</Label>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Min"
                  type="number"
                  value={priceRange.min}
                  onChange={(e) => onPriceRangeChange({ ...priceRange, min: e.target.value })}
                  className="h-8 text-sm"
                />
              </div>
              <span className="text-muted-foreground self-center">-</span>
              <div className="flex-1">
                <Input
                  placeholder="Max"
                  type="number"
                  value={priceRange.max}
                  onChange={(e) => onPriceRangeChange({ ...priceRange, max: e.target.value })}
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Date Range Filter */}
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Label className="text-sm font-medium">Created Date</Label>
            </div>
            <div className="space-y-2">
              <Input
                type="date"
                placeholder="Start date"
                value={dateRange.start}
                onChange={(e) => handleDateRangeChange('start', e.target.value)}
                className="h-8 text-sm"
              />
              <Input
                type="date"
                placeholder="End date"
                value={dateRange.end}
                onChange={(e) => handleDateRangeChange('end', e.target.value)}
                className="h-8 text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {/* Quick Date Filters */}
        <Card>
          <CardContent className="p-3">
            <div className="mb-2">
              <Label className="text-sm font-medium">Quick Filters</Label>
            </div>
            <div className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  const today = new Date();
                  const sevenDaysAgo = new Date(today);
                  sevenDaysAgo.setDate(today.getDate() - 7);
                  const newDateRange = {
                    start: sevenDaysAgo.toISOString().split('T')[0],
                    end: today.toISOString().split('T')[0]
                  };
                  setDateRange(newDateRange);
                  onDateRangeChange?.(newDateRange);
                }}
              >
                Last 7 days
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  const today = new Date();
                  const thirtyDaysAgo = new Date(today);
                  thirtyDaysAgo.setDate(today.getDate() - 30);
                  const newDateRange = {
                    start: thirtyDaysAgo.toISOString().split('T')[0],
                    end: today.toISOString().split('T')[0]
                  };
                  setDateRange(newDateRange);
                  onDateRangeChange?.(newDateRange);
                }}
              >
                Last 30 days
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  const today = new Date();
                  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                  const newDateRange = {
                    start: firstOfMonth.toISOString().split('T')[0],
                    end: today.toISOString().split('T')[0]
                  };
                  setDateRange(newDateRange);
                  onDateRangeChange?.(newDateRange);
                }}
              >
                This month
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}