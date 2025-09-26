
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Calendar, TrendingUp, Users, Target, DollarSign } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { DateRangePicker, DateRange } from "@/components/ui/date-range-picker";
import { FunnelChart } from "@/components/charts/FunnelChart";
import { useState } from "react";
import { format } from "date-fns";

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#F97316", "#EF4444"];

// Fallback/empty state data
const EMPTY_CHART_DATA = [{ name: "No Data", value: 0 }];

// Loading skeleton component for charts
const ChartSkeleton = ({ height = "300px" }: { height?: string }) => (
  <div className={`w-full`} style={{ height }}>
    <Skeleton className="w-full h-full" />
  </div>
);

// Empty state component for charts
const EmptyChart = ({ message = "No data available" }: { message?: string }) => (
  <div className="flex items-center justify-center h-full text-muted-foreground">
    <div className="text-center">
      <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-20" />
      <p>{message}</p>
    </div>
  </div>
);

export default function Analytics() {
  // State for date range
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  
  // State for pipeline currency selection
  const [pipelineCurrency, setPipelineCurrency] = useState<string>('USD');

  // Format dates for API
  const formatDateForAPI = (date: Date) => format(date, 'yyyy-MM-dd');
  
  // Build query parameters
  const queryParams = dateRange ? {
    from: formatDateForAPI(dateRange.from),
    to: formatDateForAPI(dateRange.to)
  } : {};
  
  // Build pipeline query parameters with currency
  const pipelineParams = {
    ...queryParams,
    currency: pipelineCurrency
  };

  // Get query client for cache invalidation
  const queryClient = useQueryClient();

  // Effect to invalidate pipeline data when currency changes
  useEffect(() => {
    queryClient.invalidateQueries({ 
      queryKey: ['/api/analytics/pipeline-funnel'] 
    });
    queryClient.removeQueries({
      queryKey: ['/api/analytics/pipeline-funnel']
    });
  }, [pipelineCurrency, queryClient]);

  // Fetch analytics data using React Query with date range
  const { data: overviewData, isLoading: overviewLoading } = useQuery({
    queryKey: ['/api/analytics/overview', queryParams],
    retry: 2,
  });

  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['/api/analytics/sales-performance', queryParams],
    retry: 2,
  });

  const { data: leadsData, isLoading: leadsLoading } = useQuery({
    queryKey: ['/api/analytics/leads', queryParams],
    retry: 2,
  });

  const { data: teamData, isLoading: teamLoading } = useQuery({
    queryKey: ['/api/analytics/team-performance', queryParams],
    retry: 2,
  });

  const { data: productData, isLoading: productLoading } = useQuery({
    queryKey: ['/api/analytics/revenue-by-product', queryParams],
    retry: 2,
  });

  // Custom fetcher for pipeline data to handle parameters properly
  const { data: pipelineData, isLoading: pipelineLoading } = useQuery({
    queryKey: ['/api/analytics/pipeline-funnel', pipelineCurrency, dateRange?.from, dateRange?.to],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateRange?.from) params.append('from', formatDateForAPI(dateRange.from));
      if (dateRange?.to) params.append('to', formatDateForAPI(dateRange.to));
      params.append('currency', pipelineCurrency);
      
      // Debug: console.log('Frontend API call params:', params.toString());
      
      const response = await fetch(`/api/analytics/pipeline-funnel?${params}`);
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    },
    retry: 2,
    staleTime: 0, // Always consider data stale
    cacheTime: 0, // Don't cache the data
  });

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Calculate percentage change (mock for now since we don't have historical data)
  const getPercentageChange = () => ({
    value: Math.floor(Math.random() * 20) - 10, // Random between -10 and 10
    isPositive: Math.random() > 0.5
  });

  return (
    <AppLayout title="Analytics">
      <Tabs defaultValue="overview" className="w-full">
        <div className="flex justify-between items-center mb-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="sales">Sales Performance</TabsTrigger>
            <TabsTrigger value="leads">Lead Analytics</TabsTrigger>
            <TabsTrigger value="team">Team Performance</TabsTrigger>
          </TabsList>
          
          <DateRangePicker 
            date={dateRange}
            onDateChange={setDateRange}
          />
        </div>
        
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Total Revenue
                </CardTitle>
                <CardDescription>Year to date</CardDescription>
              </CardHeader>
              <CardContent>
                {overviewLoading ? (
                  <Skeleton className="h-8 w-32 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {formatCurrency(overviewData?.totalRevenue || 0)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  {overviewData?.totalDeals || 0} deals closed
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Lead Conversion
                </CardTitle>
                <CardDescription>Last 6 months average</CardDescription>
              </CardHeader>
              <CardContent>
                {overviewLoading ? (
                  <Skeleton className="h-8 w-20 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {overviewData?.conversionRate || 0}%
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  {overviewData?.wonLeads || 0} of {overviewData?.totalLeads || 0} leads won
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Average Deal Size
                </CardTitle>
                <CardDescription>Last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                {overviewLoading ? (
                  <Skeleton className="h-8 w-24 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {formatCurrency(overviewData?.avgDealSize || 0)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  Based on accepted quotes
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Sales Performance</CardTitle>
                <CardDescription>Monthly revenue trend</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {salesLoading ? (
                  <ChartSkeleton />
                ) : salesData && salesData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                      <Legend />
                      {/* Dynamically render bars for each user found in data */}
                      {Object.keys(salesData[0] || {}).filter(key => key.startsWith('user_')).map((userKey, index) => (
                        <Bar 
                          key={userKey} 
                          dataKey={userKey} 
                          name={`User ${userKey.replace('user_', '')}`}
                          fill={COLORS[index % COLORS.length]} 
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No sales data available" />
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Leads by Stage</CardTitle>
                <CardDescription>Current lead distribution</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {leadsLoading ? (
                  <ChartSkeleton />
                ) : leadsData?.byStage && leadsData.byStage.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={leadsData.byStage}
                        cx="50%"
                        cy="45%"
                        outerRadius={75}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {leadsData.byStage.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [`${value} leads`, name]} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={50}
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value: string, entry: any) => {
                          const total = leadsData.byStage.reduce((sum: number, item: any) => sum + item.value, 0);
                          const percent = total > 0 ? ((entry.payload.value / total) * 100).toFixed(0) : 0;
                          return `${value} (${percent}%)`;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No lead stage data available" />
                )}
              </CardContent>
            </Card>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Conversion Rate</CardTitle>
                <CardDescription>Lead conversion trends</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {leadsLoading ? (
                  <ChartSkeleton />
                ) : leadsData?.monthlyConversion && leadsData.monthlyConversion.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={leadsData.monthlyConversion}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => `${value}%`} />
                      <Line
                        type="monotone"
                        dataKey="rate"
                        stroke="#F97316"
                        strokeWidth={2}
                        name="Conversion Rate %"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No conversion data available" />
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Revenue by Product</CardTitle>
                <CardDescription>Top performing products</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {productLoading ? (
                  <ChartSkeleton />
                ) : productData && productData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={productData}
                        cx="50%"
                        cy="45%"
                        outerRadius={75}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {productData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={50}
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value: string, entry: any) => {
                          const total = productData.reduce((sum: number, item: any) => sum + item.value, 0);
                          const percent = total > 0 ? ((entry.payload.value / total) * 100).toFixed(0) : 0;
                          return `${value} (${percent}%)`;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No product revenue data available" />
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="sales" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Sales Performance</CardTitle>
              <CardDescription>Revenue trends by sales team</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              {salesLoading ? (
                <ChartSkeleton height="400px" />
              ) : salesData && salesData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Legend />
                    {/* Dynamically render bars for each user found in data */}
                    {Object.keys(salesData[0] || {}).filter(key => key.startsWith('user_')).map((userKey, index) => (
                      <Bar 
                        key={userKey} 
                        dataKey={userKey} 
                        name={`User ${userKey.replace('user_', '')}`}
                        fill={COLORS[index % COLORS.length]} 
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No sales performance data available" />
              )}
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue by Product</CardTitle>
                <CardDescription>Top performing products</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {productLoading ? (
                  <ChartSkeleton />
                ) : productData && productData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={productData}
                        cx="50%"
                        cy="45%"
                        outerRadius={75}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {productData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={50}
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value: string, entry: any) => {
                          const total = productData.reduce((sum: number, item: any) => sum + item.value, 0);
                          const percent = total > 0 ? ((entry.payload.value / total) * 100).toFixed(0) : 0;
                          return `${value} (${percent}%)`;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No product revenue data available" />
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Sales Reps</CardTitle>
                <CardDescription>Based on revenue and conversion rates</CardDescription>
              </CardHeader>
              <CardContent>
                {teamLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center space-x-3">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <div className="flex-1">
                          <Skeleton className="h-4 w-24 mb-1" />
                          <Skeleton className="h-3 w-32" />
                        </div>
                        <div className="text-right">
                          <Skeleton className="h-4 w-12 mb-1" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : teamData?.salesReps && teamData.salesReps.length > 0 ? (
                  <div className="space-y-4">
                    {teamData.salesReps.slice(0, 5).map((rep: any, index: number) => (
                      <div key={index} className="flex items-center">
                        <div className="h-8 w-8 rounded-full bg-brand-blue text-white flex items-center justify-center mr-3">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium">{rep.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatCurrency(rep.revenue)} in revenue
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium">{rep.conversion}%</div>
                          <div className="text-xs text-muted-foreground">
                            conversion rate
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-20" />
                    <p>No sales rep data available</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="leads" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Total Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                {leadsLoading ? (
                  <Skeleton className="h-8 w-16 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {leadsData?.metrics?.totalLeads?.toLocaleString() || 0}
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  Last month's leads
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Won Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                {leadsLoading ? (
                  <Skeleton className="h-8 w-12 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {leadsData?.metrics?.wonLeads || 0}
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  Successfully converted
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Avg. Response Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                {leadsLoading ? (
                  <Skeleton className="h-8 w-20 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {leadsData?.metrics?.avgResponseHours 
                      ? `${Math.round(leadsData.metrics.avgResponseHours)}h`
                      : '0h'
                    }
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  Average response time
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Lost Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                {leadsLoading ? (
                  <Skeleton className="h-8 w-12 mb-2" />
                ) : (
                  <div className="text-2xl font-bold">
                    {leadsData?.metrics?.lostLeads || 0}
                  </div>
                )}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                  Closed as lost
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Leads by Stage</CardTitle>
                <CardDescription>Current lead distribution</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {leadsLoading ? (
                  <ChartSkeleton />
                ) : leadsData?.byStage && leadsData.byStage.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={leadsData.byStage}
                        cx="50%"
                        cy="45%"
                        outerRadius={75}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {leadsData.byStage.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [`${value} leads`, name]} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={50}
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value: string, entry: any) => {
                          const total = leadsData.byStage.reduce((sum: number, item: any) => sum + item.value, 0);
                          const percent = total > 0 ? ((entry.payload.value / total) * 100).toFixed(0) : 0;
                          return `${value} (${percent}%)`;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No lead stage data available" />
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Lead Sources</CardTitle>
                <CardDescription>Where leads come from</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {leadsLoading ? (
                  <ChartSkeleton />
                ) : leadsData?.bySources && leadsData.bySources.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={leadsData.bySources}
                        cx="50%"
                        cy="45%"
                        outerRadius={75}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {leadsData.bySources.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [`${value} leads`, name]} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={50}
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value: string, entry: any) => {
                          const total = leadsData.bySources.reduce((sum: number, item: any) => sum + item.value, 0);
                          const percent = total > 0 ? ((entry.payload.value / total) * 100).toFixed(0) : 0;
                          return `${value} (${percent}%)`;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No lead source data available" />
                )}
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Pipeline Funnel</CardTitle>
              <CardDescription>Leads by stage with deal values and currency conversion</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <FunnelChart
                data={pipelineData?.pipeline || []}
                currencies={pipelineData?.currencies || []}
                selectedCurrency={pipelineCurrency}
                onCurrencyChange={setPipelineCurrency}
                isLoading={pipelineLoading}
              />
              
              {/* Debug info - remove when confirmed working */}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Monthly Conversion Rate</CardTitle>
              <CardDescription>Lead conversion trends over time</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              {leadsLoading ? (
                <ChartSkeleton />
              ) : leadsData?.monthlyConversion && leadsData.monthlyConversion.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={leadsData.monthlyConversion}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Line
                      type="monotone"
                      dataKey="rate"
                      stroke="#F97316"
                      strokeWidth={2}
                      name="Conversion Rate %"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No conversion data available" />
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="team" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {teamLoading ? (
              // Loading skeleton for department cards
              [1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader className="pb-2">
                    <Skeleton className="h-6 w-24" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-32 mb-2" />
                    <Skeleton className="h-4 w-40 mb-3" />
                    <Skeleton className="h-4 w-48" />
                  </CardContent>
                </Card>
              ))
            ) : teamData?.departments && teamData.departments.length > 0 ? (
              teamData.departments.slice(0, 3).map((dept: any, index: number) => (
                <Card key={index}>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {dept.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatCurrency(dept.revenue)}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center mt-1">
                      {dept.members} team members
                    </div>
                    <div className="text-sm text-muted-foreground mt-3">
                      {dept.leads} leads • {dept.conversion}% conversion
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              // Empty state when no departments
              [1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader className="pb-2">
                    <CardTitle>No Team Data</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">$0</div>
                    <div className="text-xs text-muted-foreground flex items-center mt-1">
                      No activity
                    </div>
                    <div className="text-sm text-muted-foreground mt-3">
                      0 leads • 0% conversion
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Team Performance Comparison</CardTitle>
              <CardDescription>Monthly sales performance by team</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              {salesLoading ? (
                <ChartSkeleton height="400px" />
              ) : salesData && salesData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Legend />
                    {/* Dynamically render bars for each user found in data */}
                    {Object.keys(salesData[0] || {}).filter(key => key.startsWith('user_')).map((userKey, index) => (
                      <Bar 
                        key={userKey} 
                        dataKey={userKey} 
                        name={`User ${userKey.replace('user_', '')}`}
                        fill={COLORS[index % COLORS.length]} 
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No sales performance data available" />
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Sales Representatives</CardTitle>
              <CardDescription>Based on leads, conversion, and revenue</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  {teamLoading ? (
                    <div className="space-y-2">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="flex justify-between items-center py-2 border-b">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 w-8" />
                          <Skeleton className="h-4 w-12" />
                          <Skeleton className="h-4 w-16" />
                        </div>
                      ))}
                    </div>
                  ) : teamData?.salesReps && teamData.salesReps.length > 0 ? (
                    <table className="w-full">
                      <thead>
                        <tr className="text-left border-b">
                          <th className="pb-2">Name</th>
                          <th className="pb-2">Leads</th>
                          <th className="pb-2">Conv. %</th>
                          <th className="pb-2 text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teamData.salesReps.slice(0, 10).map((rep: any, index: number) => (
                          <tr key={index} className="border-b">
                            <td className="py-2">{rep.name}</td>
                            <td className="py-2">{rep.leads}</td>
                            <td className="py-2">{rep.conversion}%</td>
                            <td className="py-2 text-right">{formatCurrency(rep.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-20" />
                      <p>No sales representative data available</p>
                    </div>
                  )}
                </div>
                
                <div className="h-[300px]">
                  {teamLoading ? (
                    <ChartSkeleton />
                  ) : teamData?.salesReps && teamData.salesReps.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        layout="vertical" 
                        data={teamData.salesReps.slice(0, 5).sort((a: any, b: any) => b.revenue - a.revenue)}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          scale="band" 
                          width={80}
                        />
                        <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                        <Bar dataKey="revenue" name="Revenue" fill="#F97316" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart message="No performance chart data available" />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
