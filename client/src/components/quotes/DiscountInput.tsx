import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, Clock, FileText, X, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDiscountValidation, useDiscountApproval } from '@/hooks/useDiscountValidation';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface DiscountInputProps {
  value: number;
  onChange: (value: number) => void;
  userId?: number;
  userRole?: string;
  teamId?: number;
  currencyId?: number;
  orderAmount: number;
  lineTotal: number;
  className?: string;
  disabled?: boolean;
}

export function DiscountInput({
  value,
  onChange,
  userId,
  userRole,
  teamId,
  currencyId,
  orderAmount,
  lineTotal,
  className,
  disabled = false
}: DiscountInputProps) {
  const [showBusinessCase, setShowBusinessCase] = useState(false);
  const [businessCaseData, setBusinessCaseData] = useState({
    businessJustification: '',
    competitorComparison: '',
    customerRelationshipValue: '',
    strategicImportance: 'medium' as 'high' | 'medium' | 'low',
    expectedCloseDate: ''
  });

  const {
    maxAllowedPercentage,
    validationResult,
    isValidating,
    validateDiscountDebounced,
    getDiscountStatus,
    hasDiscountPermissions,
    canApplyDiscount,
    requiresApproval
  } = useDiscountValidation({
    userId,
    userRole,
    teamId,
    currencyId
  });

  const { createBusinessCase } = useDiscountApproval();

  // Validate discount when value changes
  useEffect(() => {
    if (value > 0 && orderAmount > 0 && userId && currencyId) {
      const discountAmount = (lineTotal * value) / 100;
      validateDiscountDebounced(value, orderAmount, discountAmount);
    }
  }, [value, orderAmount, lineTotal, userId, currencyId]); // Removed validateDiscountDebounced from dependencies

  const discountStatus = getDiscountStatus(value);
  const isExceedsLimit = value > maxAllowedPercentage;
  const needsApproval = requiresApproval(value);

  // Handle discount input change
  const handleDiscountChange = (newValue: number) => {
    const clampedValue = Math.max(0, Math.min(100, newValue));
    onChange(clampedValue);
  };

  // Handle business case submission
  const handleBusinessCaseSubmit = async () => {
    if (!userId || !currencyId) return;

    try {
      const discountAmount = (lineTotal * value) / 100;
      
      await createBusinessCase({
        requestedDiscountPercentage: value,
        requestedDiscountAmount: discountAmount,
        currentQuoteAmount: orderAmount,
        currencyId,
        businessJustification: businessCaseData.businessJustification,
        competitorComparison: businessCaseData.competitorComparison,
        customerRelationshipValue: businessCaseData.customerRelationshipValue,
        strategicImportance: businessCaseData.strategicImportance,
        expectedCloseDate: businessCaseData.expectedCloseDate || undefined,
        requestedBy: userId
      });

      setShowBusinessCase(false);
      setBusinessCaseData({
        businessJustification: '',
        competitorComparison: '',
        customerRelationshipValue: '',
        strategicImportance: 'medium',
        expectedCloseDate: ''
      });

      // TODO: Show success toast and update quote status
    } catch (error) {
      console.error('Error creating business case:', error);
      // TODO: Show error toast
    }
  };

  // Get status icon
  const getStatusIcon = () => {
    if (isValidating) {
      return <Clock className="h-4 w-4 text-blue-500 animate-spin" />;
    }

    if (!hasDiscountPermissions) {
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    }

    if (value === 0) {
      return null;
    }

    if (canApplyDiscount(value)) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }

    return <AlertCircle className="h-4 w-4 text-yellow-500" />;
  };

  // Get input styling based on validation status
  const getInputClassName = () => {
    if (!hasDiscountPermissions) {
      return "border-red-300 bg-red-50";
    }

    if (value === 0) {
      return "";
    }

    if (canApplyDiscount(value)) {
      return "border-green-300 bg-green-50";
    }

    if (needsApproval) {
      return "border-yellow-300 bg-yellow-50";
    }

    return "border-red-300 bg-red-50";
  };

  return (
    <TooltipProvider>
      <div className="space-y-2">
        <div className="relative">
          <Input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={value}
            onChange={(e) => handleDiscountChange(parseFloat(e.target.value) || 0)}
            className={cn(getInputClassName(), className)}
            disabled={disabled || !hasDiscountPermissions}
            placeholder="0.00"
          />
          
          {/* Status icon */}
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
            {getStatusIcon()}
          </div>
        </div>

        {/* Status message and actions */}
        <div className="space-y-2">
          {/* Permission status */}
          {!hasDiscountPermissions && (
            <div className="text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              No discount permissions found
            </div>
          )}

          {/* Validation feedback */}
          {hasDiscountPermissions && value > 0 && (
            <div className="flex items-center justify-between">
              <div className={cn(
                "text-xs flex items-center gap-1",
                discountStatus.color === 'green' && "text-green-600",
                discountStatus.color === 'yellow' && "text-yellow-600",
                discountStatus.color === 'red' && "text-red-600"
              )}>
                {discountStatus.message}
              </div>

              {/* Business case button for exceeding limits */}
              {needsApproval && (
                <Dialog open={showBusinessCase} onOpenChange={setShowBusinessCase}>
                  <DialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-6 text-xs"
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      Request Approval
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
                    <DialogHeader className="flex-shrink-0 border-b pb-4">
                      <DialogTitle className="flex items-center gap-2 text-xl">
                        <FileText className="h-5 w-5 text-blue-600" />
                        Discount Approval Request
                      </DialogTitle>
                      <DialogDescription className="text-sm text-muted-foreground mt-2">
                        You're requesting a <span className="font-semibold text-orange-600">{value}%</span> discount which exceeds your <span className="font-semibold text-green-600">{maxAllowedPercentage}%</span> limit. 
                        Please provide comprehensive business justification for management approval.
                      </DialogDescription>
                    </DialogHeader>
                    
                    {/* Professional Summary Card */}
                    <div className="flex-shrink-0 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-100">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{value}%</div>
                          <div className="text-xs text-muted-foreground">Requested Discount</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{maxAllowedPercentage}%</div>
                          <div className="text-xs text-muted-foreground">Your Current Limit</div>
                        </div>
                      </div>
                      <div className="text-center mt-3 pt-3 border-t border-blue-200">
                        <div className="text-sm font-medium text-orange-600">
                          Requires Management Approval (+{(value - maxAllowedPercentage).toFixed(1)}% above limit)
                        </div>
                      </div>
                    </div>

                    {/* Scrollable Form Content */}
                    <div className="flex-1 overflow-y-auto space-y-6 px-1">
                      <div className="space-y-2">
                        <Label htmlFor="justification" className="text-sm font-semibold flex items-center gap-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          Business Justification *
                        </Label>
                        <div className="text-xs text-muted-foreground mb-2">
                          Provide detailed reasoning why this discount is critical for deal closure
                        </div>
                        <Textarea
                          id="justification"
                          value={businessCaseData.businessJustification}
                          onChange={(e) => setBusinessCaseData(prev => ({
                            ...prev,
                            businessJustification: e.target.value
                          }))}
                          placeholder="• Why is this discount essential for closing the deal?&#10;• What business value does this customer represent?&#10;• Are there competitive pressures requiring this discount?&#10;• What are the risks if this discount is not approved?"
                          className="min-h-[120px] resize-none"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="competitor" className="text-sm font-semibold flex items-center gap-2">
                          <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                          Competitive Analysis
                        </Label>
                        <div className="text-xs text-muted-foreground mb-2">
                          Compare pricing with competitors and market conditions
                        </div>
                        <Textarea
                          id="competitor"
                          value={businessCaseData.competitorComparison}
                          onChange={(e) => setBusinessCaseData(prev => ({
                            ...prev,
                            competitorComparison: e.target.value
                          }))}
                          placeholder="• Which competitors are they considering?&#10;• What are their pricing offers?&#10;• How does our solution compare in value?&#10;• What differentiators justify our pricing?"
                          className="min-h-[100px] resize-none"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="relationship" className="text-sm font-semibold flex items-center gap-2">
                          <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                          Strategic Customer Value
                        </Label>
                        <div className="text-xs text-muted-foreground mb-2">
                          Assess long-term relationship value and strategic importance
                        </div>
                        <Textarea
                          id="relationship"
                          value={businessCaseData.customerRelationshipValue}
                          onChange={(e) => setBusinessCaseData(prev => ({
                            ...prev,
                            customerRelationshipValue: e.target.value
                          }))}
                          placeholder="• What is the long-term revenue potential?&#10;• Are there upselling/cross-selling opportunities?&#10;• Is this a strategic account or market entry?&#10;• What is the customer's growth trajectory?"
                          className="min-h-[100px] resize-none"
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="strategic" className="text-sm font-semibold flex items-center gap-2">
                            <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                            Strategic Priority
                          </Label>
                          <select
                            id="strategic"
                            value={businessCaseData.strategicImportance}
                            onChange={(e) => setBusinessCaseData(prev => ({
                              ...prev,
                              strategicImportance: e.target.value as 'high' | 'medium' | 'low'
                            }))}
                            className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                          >
                            <option value="high">🔴 High Priority - Strategic Account</option>
                            <option value="medium">🟡 Medium Priority - Important Customer</option>
                            <option value="low">🟢 Low Priority - Standard Customer</option>
                          </select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="closeDate" className="text-sm font-semibold flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                            Expected Close Date
                          </Label>
                          <div className="text-xs text-muted-foreground mb-1">
                            When do you expect to close this deal?
                          </div>
                          <Input
                            id="closeDate"
                            type="date"
                            value={businessCaseData.expectedCloseDate}
                            onChange={(e) => setBusinessCaseData(prev => ({
                              ...prev,
                              expectedCloseDate: e.target.value
                            }))}
                            className="text-sm"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <DialogFooter className="flex-shrink-0 border-t pt-4 gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowBusinessCase(false)}
                        className="flex items-center gap-2"
                      >
                        <X className="h-4 w-4" />
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={handleBusinessCaseSubmit}
                        disabled={!businessCaseData.businessJustification.trim()}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center gap-2"
                      >
                        <Send className="h-4 w-4" />
                        Submit for Management Review
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}

          {/* Quick info */}
          {hasDiscountPermissions && value === 0 && (
            <div className="text-xs text-muted-foreground">
              Maximum allowed: {maxAllowedPercentage}%
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}