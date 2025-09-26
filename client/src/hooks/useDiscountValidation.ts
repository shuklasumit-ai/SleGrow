import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface DiscountPermissionContext {
  userId: number;
  userRole: string;
  teamId?: number;
  requestedDiscountPercentage: number;
  requestedDiscountAmount?: number;
  orderAmount: number;
  currencyId: number;
  quoteId?: number;
}

interface DiscountValidationResult {
  isValid: boolean;
  maxAllowedPercentage: number;
  maxAllowedAmount?: number;
  requiresApproval: boolean;
  permissionSource: 'role' | 'user' | 'team' | 'none';
  message?: string;
  businessCaseRequired?: boolean;
}

interface UserDiscountSummary {
  permissions: Array<{
    permissionType: string;
    maxDiscountPercentage: string;
    maxDiscountAmount?: number;
    requiresApprovalAbove?: string;
    roleName?: string;
    teamName?: string;
  }>;
  usageStats: {
    totalDiscountsApplied: number;
    totalDiscountAmount: number;
    averageDiscountPercentage: number;
    recentUsage: Array<any>;
  };
}

interface UseDiscountValidationOptions {
  userId?: number;
  userRole?: string;
  teamId?: number;
  currencyId?: number;
  debounceMs?: number;
}

export function useDiscountValidation(options: UseDiscountValidationOptions = {}) {
  const {
    userId,
    userRole,
    teamId,
    currencyId,
    debounceMs = 300
  } = options;

  const [validationCache, setValidationCache] = useState<Map<string, DiscountValidationResult>>(new Map());
  const [isValidating, setIsValidating] = useState(false);

  // Get user's discount summary (permissions + usage stats)
  const { data: userSummary, isLoading: summaryLoading } = useQuery({
    queryKey: ['discount-summary', userId, userRole, teamId],
    queryFn: async (): Promise<UserDiscountSummary> => {
      if (!userId || !userRole) {
        return {
          permissions: [],
          usageStats: {
            totalDiscountsApplied: 0,
            totalDiscountAmount: 0,
            averageDiscountPercentage: 0,
            recentUsage: []
          }
        };
      }

      const params = new URLSearchParams();
      params.append('userRole', userRole);
      if (teamId) params.append('teamId', teamId.toString());

      const response = await apiRequest(`/api/discount-management/summary/user/${userId}?${params}`);
      return response;
    },
    enabled: !!userId && !!userRole,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Get maximum allowed discount percentage for quick access
  const maxAllowedPercentage = userSummary?.permissions.length > 0
    ? Math.max(...userSummary.permissions.map(p => parseFloat(p.maxDiscountPercentage)))
    : 0;

  // Validate discount request
  const validateDiscount = async (
    requestedPercentage: number,
    orderAmount: number,
    requestedAmount?: number
  ): Promise<DiscountValidationResult> => {
    if (!userId || !userRole || !currencyId) {
      return {
        isValid: false,
        maxAllowedPercentage: 0,
        requiresApproval: true,
        permissionSource: 'none',
        message: 'User authentication required for discount validation',
        businessCaseRequired: true
      };
    }

    // Create cache key
    const cacheKey = `${userId}-${requestedPercentage}-${orderAmount}-${requestedAmount || 0}`;
    
    // Check cache first
    if (validationCache.has(cacheKey)) {
      return validationCache.get(cacheKey)!;
    }

    setIsValidating(true);

    try {
      const context: DiscountPermissionContext = {
        userId,
        userRole,
        teamId,
        requestedDiscountPercentage: requestedPercentage,
        requestedDiscountAmount: requestedAmount,
        orderAmount,
        currencyId
      };

      const result: DiscountValidationResult = await apiRequest('/api/discount-management/validate', {
        method: 'POST',
        body: JSON.stringify(context),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Cache the result
      setValidationCache(prev => new Map(prev.set(cacheKey, result)));

      return result;
    } catch (error) {
      console.error('Discount validation error:', error);
      return {
        isValid: false,
        maxAllowedPercentage: 0,
        requiresApproval: true,
        permissionSource: 'none',
        message: 'Error validating discount permissions',
        businessCaseRequired: true
      };
    } finally {
      setIsValidating(false);
    }
  };

  // Real-time discount validation with debouncing
  const [debouncedValidation, setDebouncedValidation] = useState<{
    percentage: number;
    amount: number;
    result?: DiscountValidationResult;
  } | null>(null);

  const validateDiscountDebounced = (
    requestedPercentage: number,
    orderAmount: number,
    requestedAmount?: number
  ) => {
    // Clear existing timeout
    if (debouncedValidation) {
      clearTimeout((debouncedValidation as any).timeoutId);
    }

    const timeoutId = setTimeout(async () => {
      const result = await validateDiscount(requestedPercentage, orderAmount, requestedAmount);
      setDebouncedValidation({ percentage: requestedPercentage, amount: orderAmount, result });
    }, debounceMs);

    setDebouncedValidation({
      percentage: requestedPercentage,
      amount: orderAmount,
      timeoutId
    } as any);
  };

  // Get discount status indicators
  const getDiscountStatus = (requestedPercentage: number) => {
    if (!userSummary?.permissions.length) {
      return {
        status: 'no-permission',
        color: 'red',
        message: 'No discount permissions found'
      };
    }

    if (requestedPercentage <= maxAllowedPercentage) {
      return {
        status: 'allowed',
        color: 'green',
        message: `Within your ${maxAllowedPercentage}% limit`
      };
    }

    return {
      status: 'requires-approval',
      color: 'yellow',
      message: `Exceeds your ${maxAllowedPercentage}% limit - requires approval`
    };
  };

  // Clear cache when user context changes
  useEffect(() => {
    setValidationCache(new Map());
  }, [userId, userRole, teamId, currencyId]);

  return {
    // Data
    userSummary,
    maxAllowedPercentage,
    validationResult: debouncedValidation?.result,
    
    // Loading states
    isLoading: summaryLoading,
    isValidating,
    
    // Functions
    validateDiscount,
    validateDiscountDebounced,
    getDiscountStatus,
    
    // Helpers
    hasDiscountPermissions: !!userSummary?.permissions.length,
    canApplyDiscount: (percentage: number) => percentage <= maxAllowedPercentage,
    requiresApproval: (percentage: number) => percentage > maxAllowedPercentage
  };
}

// Hook for business case creation
export function useDiscountApproval() {
  const createBusinessCase = async (businessCaseData: {
    quoteId?: number;
    requestedDiscountPercentage: number;
    requestedDiscountAmount?: number;
    currentQuoteAmount: number;
    currencyId: number;
    businessJustification: string;
    competitorComparison?: string;
    customerRelationshipValue?: string;
    strategicImportance?: 'high' | 'medium' | 'low';
    expectedCloseDate?: string;
    requestedBy: number;
  }) => {
    try {
      const response = await apiRequest('/api/discount-management/business-cases', {
        method: 'POST',
        body: JSON.stringify(businessCaseData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return response;
    } catch (error) {
      console.error('Error creating business case:', error);
      throw error;
    }
  };

  return {
    createBusinessCase
  };
}