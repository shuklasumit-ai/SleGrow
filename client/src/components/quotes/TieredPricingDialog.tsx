import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, CheckCircle } from "lucide-react";

interface PricingTier {
  minQuantity: number;
  maxQuantity: number;
  unitPrice: number;
}

interface TieredPricingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lineItem: {
    productName: string;
    productSku: string;
    quantity: number;
    unitPrice: number;
    pricingTiers?: PricingTier[];
  } | null;
  currencySymbol: string;
  onApplyTier: (tierIndex: number, newPrice: number) => void;
}

export function TieredPricingDialog({
  open,
  onOpenChange,
  lineItem,
  currencySymbol,
  onApplyTier
}: TieredPricingDialogProps) {
  const [selectedTier, setSelectedTier] = useState<number | null>(null);

  if (!lineItem) return null;

  const getApplicableTier = (quantity: number): number | null => {
    if (!lineItem.pricingTiers) return null;
    
    for (let i = 0; i < lineItem.pricingTiers.length; i++) {
      const tier = lineItem.pricingTiers[i];
      if (quantity >= tier.minQuantity && (tier.maxQuantity === 0 || quantity <= tier.maxQuantity)) {
        return i;
      }
    }
    return null;
  };

  const currentApplicableTier = getApplicableTier(lineItem.quantity);

  const handleApplyTier = (tierIndex: number) => {
    if (!lineItem.pricingTiers) return;
    const tier = lineItem.pricingTiers[tierIndex];
    onApplyTier(tierIndex, tier.unitPrice);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Tiered Pricing - {lineItem.productName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Product Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-medium">{lineItem.productName}</h3>
                <p className="text-sm text-muted-foreground">{lineItem.productSku}</p>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Current Quantity</div>
                <div className="text-lg font-semibold">{lineItem.quantity}</div>
              </div>
            </div>
          </div>

          {/* Current Pricing */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-muted-foreground">Current Unit Price</div>
                <div className="text-lg font-semibold">{currencySymbol}{lineItem.unitPrice.toFixed(2)}</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Line Total</div>
                <div className="text-lg font-semibold">{currencySymbol}{(lineItem.quantity * lineItem.unitPrice).toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* Pricing Tiers */}
          <div>
            <h3 className="font-medium mb-4">Available Pricing Tiers</h3>
            {lineItem.pricingTiers && lineItem.pricingTiers.length > 0 ? (
              <div className="space-y-3">
                {lineItem.pricingTiers.map((tier, index) => {
                  const isApplicable = currentApplicableTier === index;
                  const isCurrentlySelected = selectedTier === index;
                  const wouldQualify = lineItem.quantity >= tier.minQuantity && (tier.maxQuantity === 0 || lineItem.quantity <= tier.maxQuantity);
                  
                  return (
                    <div
                      key={index}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        isApplicable 
                          ? 'border-green-500 bg-green-50' 
                          : wouldQualify 
                            ? 'border-blue-500 bg-blue-50 hover:bg-blue-100' 
                            : 'border-gray-200 bg-gray-50'
                      }`}
                      onClick={() => wouldQualify ? setSelectedTier(index) : null}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              Tier {index + 1}: {tier.minQuantity}
                              {tier.maxQuantity > 0 ? ` - ${tier.maxQuantity}` : '+'} units
                            </span>
                            {isApplicable && (
                              <Badge variant="default" className="bg-green-600">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Current
                              </Badge>
                            )}
                            {wouldQualify && !isApplicable && (
                              <Badge variant="outline">Available</Badge>
                            )}
                            {!wouldQualify && (
                              <Badge variant="secondary">Not Applicable</Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            Unit Price: {currencySymbol}{tier.unitPrice.toFixed(2)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Total if applied</div>
                          <div className="font-semibold">
                            {currencySymbol}{(lineItem.quantity * tier.unitPrice).toFixed(2)}
                          </div>
                          {lineItem.unitPrice !== tier.unitPrice && (
                            <div className={`text-xs ${tier.unitPrice < lineItem.unitPrice ? 'text-green-600' : 'text-red-600'}`}>
                              {tier.unitPrice < lineItem.unitPrice ? 'Save' : 'More'}: {currencySymbol}{Math.abs((lineItem.quantity * lineItem.unitPrice) - (lineItem.quantity * tier.unitPrice)).toFixed(2)}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {wouldQualify && !isApplicable && (
                        <div className="mt-3 pt-3 border-t">
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApplyTier(index);
                            }}
                            className="w-full"
                          >
                            Apply This Tier Pricing
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No tiered pricing configured for this product</p>
                <p className="text-sm">Set up pricing tiers in the Products section</p>
              </div>
            )}
          </div>

          {/* Volume Pricing Suggestion */}
          {lineItem.pricingTiers && lineItem.pricingTiers.length > 0 && (
            <div className="bg-yellow-50 p-4 rounded-lg">
              <h4 className="font-medium text-yellow-800 mb-2">Volume Pricing Benefits</h4>
              <div className="text-sm text-yellow-700 space-y-1">
                {lineItem.pricingTiers.map((tier, index) => {
                  if (tier.minQuantity > lineItem.quantity) {
                    const savings = (lineItem.quantity * lineItem.unitPrice) - (lineItem.quantity * tier.unitPrice);
                    if (savings > 0) {
                      return (
                        <p key={index}>
                          • Order {tier.minQuantity}+ units to save {currencySymbol}{savings.toFixed(2)} per {lineItem.quantity} units
                        </p>
                      );
                    }
                  }
                  return null;
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}