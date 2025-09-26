import { FileText, TrendingUp, TrendingDown } from "lucide-react";
import { BaseWidgetContainer, BaseWidgetProps } from "./BaseWidget";
import { useQuery } from "@tanstack/react-query";

interface QuotesData {
  value: number;
  trend: number;
}

export function QuotesStatsWidget({ 
  widgetId, 
  config,
  className,
}: BaseWidgetProps) {
  const { data: quotesData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/dashboard/widget/quotes_stats'],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const isPositiveTrend = quotesData?.trend > 0;
  const TrendIcon = isPositiveTrend ? TrendingUp : TrendingDown;

  return (
    <BaseWidgetContainer
      widgetId={widgetId}
      title="Quotes Sent"
      description="Proposals delivered to prospects"
      isLoading={isLoading}
      error={error?.message}
      onRefresh={refetch}
      className={className}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-full">
              <FileText className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {quotesData?.value?.toLocaleString() || '0'}
              </p>
            </div>
          </div>
        </div>
        
        {quotesData?.trend !== undefined && (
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
              {Math.abs(quotesData.trend).toFixed(1)}%
            </span>
            <span className="text-sm text-muted-foreground">vs last month</span>
          </div>
        )}
      </div>
    </BaseWidgetContainer>
  );
}