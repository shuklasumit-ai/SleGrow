import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, LineChart, PieChart } from "@/components/ui/charts";

// Import all widget components
import { RevenueStatsWidget } from "./widgets/RevenueStatsWidget";
import { LeadsStatsWidget } from "./widgets/LeadsStatsWidget";
import { QuotesStatsWidget } from "./widgets/QuotesStatsWidget";
import { ConversionStatsWidget } from "./widgets/ConversionStatsWidget";
import { RecentActivitiesWidget } from "./widgets/RecentActivitiesWidget";
import { LeadsPipelineWidget } from "./widgets/LeadsPipelineWidget";

// Widget component mapping
const WidgetComponents = {
  'RevenueStatsWidget': RevenueStatsWidget,
  'LeadsStatsWidget': LeadsStatsWidget,
  'QuotesStatsWidget': QuotesStatsWidget,
  'ConversionStatsWidget': ConversionStatsWidget,
  'RecentActivitiesWidget': RecentActivitiesWidget,
  'LeadsPipelineWidget': LeadsPipelineWidget,
};

interface DashboardWidget {
  id: number;
  name: string;
  title: string;
  description: string;
  category: string;
  componentName: string;
  queryType: string;
  isActive: boolean;
}

interface UserPreference {
  widgetId: number;
  isVisible: boolean;
  position: number;
  config: Record<string, any>;
}

export default function DynamicDashboard() {
  const [period, setPeriod] = useState("weekly");
  const userId = 1; // TODO: Get from auth context

  // Fetch available widgets
  const { data: widgets = [] } = useQuery({
    queryKey: ['/api/dashboard/widgets'],
  });

  // Fetch user preferences
  const { data: preferences = [], isLoading: preferencesLoading } = useQuery({
    queryKey: ['/api/dashboard/preferences', userId],
  });

  // Fetch chart data
  const { data: chartData } = useQuery({
    queryKey: ['/api/dashboard/charts'],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Organize widgets by category and user preferences
  const getVisibleWidgets = (category: string) => {
    return widgets
      .filter((widget: DashboardWidget) => widget.category === category)
      .map((widget: DashboardWidget) => {
        const userPref = preferences.find((p: UserPreference) => p.widgetId === widget.id);
        return {
          ...widget,
          isVisible: userPref?.isVisible ?? true,
          position: userPref?.position ?? 0,
          config: userPref?.config ?? {},
        };
      })
      .filter((widget: any) => widget.isVisible)
      .sort((a: any, b: any) => a.position - b.position);
  };

  const statsWidgets = getVisibleWidgets('stats');
  const chartWidgets = getVisibleWidgets('charts');
  const pipelineWidgets = getVisibleWidgets('pipeline');
  const activityWidgets = getVisibleWidgets('activities');

  const renderWidget = (widget: any) => {
    const WidgetComponent = WidgetComponents[widget.componentName as keyof typeof WidgetComponents];
    
    if (!WidgetComponent) {
      console.warn(`Widget component ${widget.componentName} not found`);
      return null;
    }

    return (
      <WidgetComponent
        key={widget.id}
        widgetId={widget.name}
        config={widget.config}
        className={widget.category === 'stats' ? '' : 'h-full'}
      />
    );
  };

  if (preferencesLoading) {
    return (
      <AppLayout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        {/* Stats Overview */}
        {statsWidgets.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {statsWidgets.map(renderWidget)}
          </div>
        )}

        {/* Charts Section */}
        <Tabs defaultValue="revenue" className="space-y-4">
          <TabsList>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="leads">Leads</TabsTrigger>
            <TabsTrigger value="conversion">Conversion</TabsTrigger>
          </TabsList>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="lg:col-span-5">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Revenue Overview</CardTitle>
                  <div className="flex items-center space-x-2">
                    <select
                      className="text-sm border rounded p-1 bg-background"
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                    >
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <TabsContent value="revenue" className="h-[300px]">
                  <LineChart />
                </TabsContent>
                <TabsContent value="leads" className="h-[300px]">
                  <BarChart />
                </TabsContent>
                <TabsContent value="conversion" className="h-[300px]">
                  <LineChart />
                </TabsContent>
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Lead Sources</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <PieChart />
                </div>
              </CardContent>
            </Card>
          </div>
        </Tabs>

        {/* Pipeline and Activities */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Pipeline Widget */}
          {pipelineWidgets.map((widget) => (
            <div key={widget.id} className="lg:col-span-2">
              {renderWidget(widget)}
            </div>
          ))}
          
          {/* Activities Widget */}
          {activityWidgets.map(renderWidget)}
        </div>
      </div>
    </AppLayout>
  );
}