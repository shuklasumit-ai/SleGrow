import { DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { BaseWidgetContainer, BaseWidgetProps } from "./BaseWidget";
import { useQuery } from "@tanstack/react-query";

interface RevenueData {
  value: number;
  currency: string | null;
  trend: number;
  currencySymbol?: string;
}

export function RevenueStatsWidget({ 
  widgetId, 
  config,
  className,
}: BaseWidgetProps) {
  const { data: revenueData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/dashboard/widget/revenue_stats'],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const formatCurrencyValue = (value: number, data: RevenueData) => {
    // CURRENCY SANCTITY: Show proper symbols when available, plain numbers when not
    if (data.currencySymbol) {
      return `${data.currencySymbol}${value.toLocaleString()}`;
    } else if (data.currency) {
      return `${value.toLocaleString()} ${data.currency}`;
    } else {
      return value.toLocaleString(); // Plain number when no currency data
    }
  };

  const isPositiveTrend = revenueData?.trend > 0;
  const TrendIcon = isPositiveTrend ? TrendingUp : TrendingDown;

  return (
    <BaseWidgetContainer
      widgetId={widgetId}
      title="Total Revenue"
      description="Revenue from closed deals"
      isLoading={isLoading}
      error={error?.message}
      onRefresh={refetch}
      className={className}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-full">
              <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {revenueData ? formatCurrencyValue(revenueData.value, revenueData) : '0'}
              </p>
            </div>
          </div>
        </div>
        
        {revenueData?.trend !== undefined && (
          <div className="flex items-center space-x-1">
            <TrendIcon 
              className={`h-4 w-4 ${
                isPositiveTrend 
                  ? 'text-green-600 dark:text-green-400' 
                  : 'text-red-600 dark:text-red-400'
              }`} 
            />
            <span 
              className={`text-sm font-medium ${
                isPositiveTrend 
                  ? 'text-green-600 dark:text-green-400' 
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {Math.abs(revenueData.trend).toFixed(1)}%
            </span>
            <span className="text-sm text-muted-foreground">vs last month</span>
          </div>
        )}
      </div>
    </BaseWidgetContainer>
  );
}