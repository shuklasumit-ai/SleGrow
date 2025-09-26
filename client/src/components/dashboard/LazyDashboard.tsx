import { lazy, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Lazy load dashboard widgets
const RevenueStatsWidget = lazy(() => import('./widgets/RevenueStatsWidget').then(module => ({
  default: module.RevenueStatsWidget
})));

const LeadsStatsWidget = lazy(() => import('./widgets/LeadsStatsWidget').then(module => ({
  default: module.LeadsStatsWidget
})));

const QuotesStatsWidget = lazy(() => import('./widgets/QuotesStatsWidget').then(module => ({
  default: module.QuotesStatsWidget
})));

const ConversionStatsWidget = lazy(() => import('./widgets/ConversionStatsWidget').then(module => ({
  default: module.ConversionStatsWidget
})));

const LeadsPipelineWidget = lazy(() => import('./widgets/LeadsPipelineWidget').then(module => ({
  default: module.LeadsPipelineWidget
})));

const RecentActivitiesWidget = lazy(() => import('./widgets/RecentActivitiesWidget').then(module => ({
  default: module.RecentActivitiesWidget
})));

// Lazy load chart components
const DashboardCharts = lazy(() => import('./DashboardCharts'));

// Widget loading skeleton
function WidgetSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-48" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-24 mb-2" />
        <Skeleton className="h-3 w-16" />
      </CardContent>
    </Card>
  );
}

// Chart loading skeleton
function ChartSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-4 w-32" />
      </CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-64 w-full" />
      </CardContent>
    </Card>
  );
}

export default function LazyDashboard() {
  return (
    <div className="space-y-6">
      {/* Stats Cards Row - Load immediately as they're above the fold */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Suspense fallback={<WidgetSkeleton />}>
          <RevenueStatsWidget widgetId="1" title="Revenue Stats" config={{}} />
        </Suspense>
        
        <Suspense fallback={<WidgetSkeleton />}>
          <LeadsStatsWidget widgetId="2" title="Leads Stats" config={{}} />
        </Suspense>
        
        <Suspense fallback={<WidgetSkeleton />}>
          <QuotesStatsWidget widgetId="3" title="Quotes Stats" config={{}} />
        </Suspense>
        
        <Suspense fallback={<WidgetSkeleton />}>
          <ConversionStatsWidget widgetId="4" title="Conversion Stats" config={{}} />
        </Suspense>
      </div>

      {/* Charts Row - Lazy load as user scrolls down */}
      <Suspense fallback={<ChartSkeleton />}>
        <DashboardCharts />
      </Suspense>

      {/* Bottom Row - Pipeline and Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Suspense fallback={<WidgetSkeleton />}>
          <LeadsPipelineWidget widgetId="6" title="Leads Pipeline" config={{}} />
        </Suspense>
        
        <Suspense fallback={<WidgetSkeleton />}>
          <RecentActivitiesWidget widgetId="5" title="Recent Activities" config={{}} />
        </Suspense>
      </div>
    </div>
  );
}