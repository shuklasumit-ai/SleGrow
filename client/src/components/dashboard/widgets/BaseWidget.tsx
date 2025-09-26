import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface BaseWidgetProps {
  widgetId: string;
  title: string;
  description?: string;
  config?: Record<string, any>;
  isEditable?: boolean;
  onConfigChange?: (config: Record<string, any>) => void;
  onRefresh?: () => void;
  className?: string;
}

export interface WidgetData<T = any> {
  isLoading: boolean;
  data: T;
  error?: string;
  lastUpdated?: Date;
}

interface BaseWidgetContainerProps extends BaseWidgetProps {
  children: ReactNode;
  isLoading?: boolean;
  error?: string;
  lastUpdated?: Date;
  onRetry?: () => void;
}

export function BaseWidgetContainer({
  widgetId,
  title,
  description,
  children,
  isLoading = false,
  error,
  lastUpdated,
  onRefresh,
  onRetry,
  className,
}: BaseWidgetContainerProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="font-medium text-base">{title}</CardTitle>
            {description && (
              <p className="text-sm text-muted-foreground mt-1">{description}</p>
            )}
          </div>
          <div className="flex items-center space-x-2">
            {lastUpdated && (
              <span className="text-xs text-muted-foreground">
                Updated {formatRelativeTime(lastUpdated)}
              </span>
            )}
            {onRefresh && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRefresh}
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-8 w-8 text-destructive mb-2" />
            <p className="text-sm text-destructive mb-4">{error}</p>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                Try Again
              </Button>
            )}
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}

// Utility function to format relative time
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) {
    return 'just now';
  } else if (diffMins < 60) {
    return `${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else if (diffDays === 1) {
    return 'yesterday';
  } else {
    return `${diffDays}d ago`;
  }
}

// Hook for widget data fetching
export function useWidgetData<T>(
  widgetName: string,
  userId?: number,
  refreshInterval?: number
): WidgetData<T> & { refetch: () => void } {
  // This will be implemented with React Query
  // For now, return a basic structure
  return {
    isLoading: false,
    data: null as T,
    error: undefined,
    lastUpdated: new Date(),
    refetch: () => {},
  };
}