import { Target, TrendingUp, TrendingDown } from "lucide-react";
import { BaseWidgetContainer, BaseWidgetProps } from "./BaseWidget";
import { useQuery } from "@tanstack/react-query";

interface ConversionData {
  value: number;
  trend: number;
}

export function ConversionStatsWidget({ 
  widgetId, 
  config,
  className,
}: BaseWidgetProps) {
  const { data: conversionData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/dashboard/widget/conversion_stats'],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const isPositiveTrend = conversionData?.trend > 0;
  const TrendIcon = isPositiveTrend ? TrendingUp : TrendingDown;

  return (
    <BaseWidgetContainer
      widgetId={widgetId}
      title="Conversion Rate"
      description="Lead to deal conversion"
      isLoading={isLoading}
      error={error?.message}
      onRefresh={refetch}
      className={className}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-full">
              <Target className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {conversionData?.value ? `${conversionData.value.toFixed(1)}%` : '0%'}
              </p>
            </div>
          </div>
        </div>
        
        {conversionData?.trend !== undefined && (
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
              {Math.abs(conversionData.trend).toFixed(1)}%
            </span>
            <span className="text-sm text-muted-foreground">vs last month</span>
          </div>
        )}
      </div>
    </BaseWidgetContainer>
  );
}