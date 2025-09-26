import { Users, TrendingUp, TrendingDown } from "lucide-react";
import { BaseWidgetContainer, BaseWidgetProps } from "./BaseWidget";
import { useQuery } from "@tanstack/react-query";

interface LeadsData {
  value: number;
  trend: number;
}

export function LeadsStatsWidget({ 
  widgetId, 
  config,
  className,
}: BaseWidgetProps) {
  const { data: leadsData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/dashboard/widget/leads_stats'],
    refetchInterval: 2 * 60 * 1000, // Refresh every 2 minutes
  });

  const isPositiveTrend = leadsData?.trend > 0;
  const TrendIcon = isPositiveTrend ? TrendingUp : TrendingDown;

  return (
    <BaseWidgetContainer
      widgetId={widgetId}
      title="Active Leads"
      description="Leads in sales pipeline"
      isLoading={isLoading}
      error={error?.message}
      onRefresh={refetch}
      className={className}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-full">
              <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {leadsData?.value?.toLocaleString() || '0'}
              </p>
            </div>
          </div>
        </div>
        
        {leadsData?.trend !== undefined && (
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
              {Math.abs(leadsData.trend).toFixed(1)}%
            </span>
            <span className="text-sm text-muted-foreground">vs last month</span>
          </div>
        )}
      </div>
    </BaseWidgetContainer>
  );
}