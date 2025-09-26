import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  Calculator, 
  Plus, 
  Minus, 
  Percent, 
  DollarSign 
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface LineItem {
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
}

interface Discount {
  name: string;
  type: 'fixed' | 'percentage';
  value: number;
  applyTo: 'subtotal' | 'total';
}

interface Tax {
  name: string;
  rate: number;
  applyTo: 'subtotal' | 'total';
}

interface Fee {
  name: string;
  type: 'fixed' | 'percentage';
  value: number;
  applyTo: 'subtotal' | 'total';
}

interface QuoteCalculatorProps {
  lineItems: LineItem[];
  discounts: Discount[];
  taxes: Tax[];
  fees: Fee[];
  onCalculate?: (totals: { subtotal: number; total: number }) => void;
}

export function QuoteCalculator({ 
  lineItems, 
  discounts, 
  taxes, 
  fees, 
  onCalculate 
}: QuoteCalculatorProps) {
  const [calculatorVisible, setCalculatorVisible] = useState(false);

  // Calculate line item totals
  const lineItemTotals = lineItems.map(item => {
    const gross = item.quantity * item.unitPrice;
    const discountAmount = gross * (item.discount / 100);
    const afterDiscount = gross - discountAmount;
    const taxAmount = afterDiscount * (item.taxRate / 100);
    return {
      gross,
      discountAmount,
      afterDiscount,
      taxAmount,
      total: afterDiscount + taxAmount
    };
  });

  const subtotal = lineItemTotals.reduce((sum, item) => sum + item.total, 0);

  // Apply quote-level discounts to subtotal
  let totalAfterDiscounts = subtotal;
  const subtotalDiscounts = discounts.filter(d => d.applyTo === 'subtotal');
  subtotalDiscounts.forEach(discount => {
    const discountAmount = discount.type === 'percentage' 
      ? totalAfterDiscounts * (discount.value / 100)
      : discount.value;
    totalAfterDiscounts -= discountAmount;
  });

  // Apply quote-level taxes to subtotal
  let totalAfterTaxes = totalAfterDiscounts;
  const subtotalTaxes = taxes.filter(t => t.applyTo === 'subtotal');
  subtotalTaxes.forEach(tax => {
    const taxAmount = totalAfterTaxes * (tax.rate / 100);
    totalAfterTaxes += taxAmount;
  });

  // Apply quote-level fees to subtotal
  let totalAfterFees = totalAfterTaxes;
  const subtotalFees = fees.filter(f => f.applyTo === 'subtotal');
  subtotalFees.forEach(fee => {
    const feeAmount = fee.type === 'percentage' 
      ? totalAfterFees * (fee.value / 100)
      : fee.value;
    totalAfterFees += feeAmount;
  });

  // Apply adjustments that apply to the final total
  let finalTotal = totalAfterFees;
  
  // Total-level discounts
  const totalDiscounts = discounts.filter(d => d.applyTo === 'total');
  totalDiscounts.forEach(discount => {
    const discountAmount = discount.type === 'percentage' 
      ? finalTotal * (discount.value / 100)
      : discount.value;
    finalTotal -= discountAmount;
  });

  // Total-level taxes
  const totalTaxes = taxes.filter(t => t.applyTo === 'total');
  totalTaxes.forEach(tax => {
    const taxAmount = finalTotal * (tax.rate / 100);
    finalTotal += taxAmount;
  });

  // Total-level fees
  const totalFees = fees.filter(f => f.applyTo === 'total');
  totalFees.forEach(fee => {
    const feeAmount = fee.type === 'percentage' 
      ? finalTotal * (fee.value / 100)
      : fee.value;
    finalTotal += feeAmount;
  });

  // Ensure total is never negative
  finalTotal = Math.max(0, finalTotal);

  // Notify parent of calculation results
  if (onCalculate) {
    onCalculate({ subtotal, total: finalTotal });
  }

  return (
    <Card>
      <CardHeader className="cursor-pointer" onClick={() => setCalculatorVisible(!calculatorVisible)}>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Calculator className="mr-2 h-5 w-5" />
            Quote Calculator
          </div>
          <Button variant="ghost" size="sm">
            {calculatorVisible ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </Button>
        </CardTitle>
      </CardHeader>
      
      {calculatorVisible && (
        <CardContent className="space-y-4">
          {/* Line Items Breakdown */}
          <div>
            <h4 className="font-medium mb-3">Line Items Breakdown</h4>
            <div className="space-y-2">
              {lineItemTotals.map((item, index) => (
                <div key={index} className="text-sm space-y-1 p-3 bg-muted/30 rounded-md">
                  <div className="flex justify-between">
                    <span>Item #{index + 1} Gross:</span>
                    <span>{formatCurrency(item.gross)}</span>
                  </div>
                  {item.discountAmount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount ({lineItems[index].discount}%):</span>
                      <span>-{formatCurrency(item.discountAmount)}</span>
                    </div>
                  )}
                  {item.taxAmount > 0 && (
                    <div className="flex justify-between text-blue-600">
                      <span>Tax ({lineItems[index].taxRate}%):</span>
                      <span>+{formatCurrency(item.taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-medium border-t pt-1">
                    <span>Item Total:</span>
                    <span>{formatCurrency(item.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Quote Level Adjustments */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-medium">Subtotal (Line Items):</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>

            {/* Quote-level discounts */}
            {subtotalDiscounts.length > 0 && (
              <div className="space-y-1">
                <Label className="text-sm font-medium">Discounts Applied to Subtotal:</Label>
                {subtotalDiscounts.map((discount, index) => {
                  const discountAmount = discount.type === 'percentage' 
                    ? subtotal * (discount.value / 100)
                    : discount.value;
                  return (
                    <div key={index} className="flex justify-between text-sm text-red-600">
                      <span>{discount.name} ({discount.type === 'percentage' ? `${discount.value}%` : formatCurrency(discount.value)}):</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quote-level taxes */}
            {subtotalTaxes.length > 0 && (
              <div className="space-y-1">
                <Label className="text-sm font-medium">Taxes Applied to Subtotal:</Label>
                {subtotalTaxes.map((tax, index) => {
                  const taxAmount = totalAfterDiscounts * (tax.rate / 100);
                  return (
                    <div key={index} className="flex justify-between text-sm text-blue-600">
                      <span>{tax.name} ({tax.rate}%):</span>
                      <span>+{formatCurrency(taxAmount)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quote-level fees */}
            {subtotalFees.length > 0 && (
              <div className="space-y-1">
                <Label className="text-sm font-medium">Fees Applied to Subtotal:</Label>
                {subtotalFees.map((fee, index) => {
                  const feeAmount = fee.type === 'percentage' 
                    ? totalAfterTaxes * (fee.value / 100)
                    : fee.value;
                  return (
                    <div key={index} className="flex justify-between text-sm text-green-600">
                      <span>{fee.name} ({fee.type === 'percentage' ? `${fee.value}%` : formatCurrency(fee.value)}):</span>
                      <span>+{formatCurrency(feeAmount)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total-level adjustments */}
            {(totalDiscounts.length > 0 || totalTaxes.length > 0 || totalFees.length > 0) && (
              <>
                <Separator />
                <div className="flex justify-between items-center">
                  <span className="font-medium">Subtotal After Adjustments:</span>
                  <span className="font-medium">{formatCurrency(totalAfterFees)}</span>
                </div>

                {totalDiscounts.map((discount, index) => {
                  const discountAmount = discount.type === 'percentage' 
                    ? totalAfterFees * (discount.value / 100)
                    : discount.value;
                  return (
                    <div key={index} className="flex justify-between text-sm text-red-600">
                      <span>{discount.name} on Total ({discount.type === 'percentage' ? `${discount.value}%` : formatCurrency(discount.value)}):</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                  );
                })}

                {totalTaxes.map((tax, index) => {
                  const taxAmount = finalTotal * (tax.rate / 100);
                  return (
                    <div key={index} className="flex justify-between text-sm text-blue-600">
                      <span>{tax.name} on Total ({tax.rate}%):</span>
                      <span>+{formatCurrency(taxAmount)}</span>
                    </div>
                  );
                })}

                {totalFees.map((fee, index) => {
                  const feeAmount = fee.type === 'percentage' 
                    ? finalTotal * (fee.value / 100)
                    : fee.value;
                  return (
                    <div key={index} className="flex justify-between text-sm text-green-600">
                      <span>{fee.name} on Total ({fee.type === 'percentage' ? `${fee.value}%` : formatCurrency(fee.value)}):</span>
                      <span>+{formatCurrency(feeAmount)}</span>
                    </div>
                  );
                })}
              </>
            )}

            <Separator />

            {/* Final Total */}
            <div className="flex justify-between items-center text-lg font-bold">
              <span>Final Total:</span>
              <span className="text-primary">{formatCurrency(finalTotal)}</span>
            </div>
          </div>

          {/* Calculation Summary */}
          <div className="text-xs text-muted-foreground p-3 bg-muted/20 rounded-md">
            <p className="font-medium mb-1">Calculation Order:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Line items calculated with individual discounts and taxes</li>
              <li>Quote-level discounts applied to subtotal</li>
              <li>Quote-level taxes applied to subtotal</li>
              <li>Quote-level fees applied to subtotal</li>
              <li>Total-level adjustments applied to final amount</li>
            </ol>
          </div>
        </CardContent>
      )}
    </Card>
  );
}