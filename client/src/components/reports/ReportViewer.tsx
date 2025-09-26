import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  X, 
  Download, 
  Calendar, 
  Filter,
  BarChart3,
  PieChart,
  LineChart,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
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
  PieChart as RechartsPieChart,
  Cell,
  LineChart as RechartsLineChart,
  Line,
  Area,
  AreaChart
} from "recharts";

interface Report {
  id: number;
  name: string;
  description: string;
  categoryId: number;
  reportType: string;
  queryConfig: any;
  chartConfig: any;
  filtersConfig: any;
  isPublic: boolean;
  isActive: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

interface ReportViewerProps {
  report: Report | null;
  isOpen: boolean;
  onClose: () => void;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d'];

export function ReportViewer({ report, isOpen, onClose }: ReportViewerProps) {
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [activeTab, setActiveTab] = useState("chart");

  // Execute report query with filters
  const { data: reportData, isLoading, error, refetch } = useQuery({
    queryKey: [`/api/reports/${report?.id}/execute`, filters],
    enabled: !!report && isOpen,
    queryFn: async () => {
      const response = await fetch(`/api/reports/${report.id}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ filters }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute report');
      }
      
      return response.json();
    }
  });

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleApplyFilters = () => {
    refetch();
  };

  const handleExportReport = () => {
    // TODO: Implement report export functionality
    console.log("Export report:", report, reportData);
  };

  const handleScheduleReport = () => {
    // TODO: Implement report scheduling modal
    console.log("Schedule report:", report);
  };

  const renderChart = () => {
    if (!reportData?.data || reportData.data.length === 0) {
      return (
        <div className="flex items-center justify-center h-64 text-gray-500">
          No data available for the selected filters
        </div>
      );
    }

    const chartType = report?.chartConfig?.type || 'bar';
    const data = reportData.data;

    switch (chartType) {
      case 'bar':
      case 'column':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={report?.chartConfig?.xAxis || 'name'} />
              <YAxis />
              <Tooltip />
              <Legend />
              {report?.chartConfig?.series ? 
                report.chartConfig.series.map((series: any, index: number) => (
                  <Bar 
                    key={series.name} 
                    dataKey={series.field} 
                    fill={COLORS[index % COLORS.length]} 
                    name={series.name}
                  />
                )) :
                <Bar 
                  dataKey={report?.chartConfig?.yAxis || 'value'} 
                  fill={report?.chartConfig?.color || COLORS[0]} 
                />
              }
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
      case 'doughnut':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <RechartsPieChart>
              <Tooltip />
              <Legend />
              <pie
                data={data}
                cx="50%"
                cy="50%"
                outerRadius={120}
                fill="#8884d8"
                dataKey={report?.chartConfig?.valueField || 'value'}
                nameKey={report?.chartConfig?.categoryField || 'name'}
                label
              >
                {data.map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </pie>
            </RechartsPieChart>
          </ResponsiveContainer>
        );

      case 'line':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <RechartsLineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={report?.chartConfig?.xAxis || 'name'} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey={report?.chartConfig?.yAxis || 'value'} 
                stroke={report?.chartConfig?.color || COLORS[0]}
                strokeWidth={2}
              />
            </RechartsLineChart>
          </ResponsiveContainer>
        );

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={report?.chartConfig?.xAxis || 'name'} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area 
                type="monotone" 
                dataKey={report?.chartConfig?.yAxis || 'value'} 
                stroke={report?.chartConfig?.color || COLORS[0]}
                fill={report?.chartConfig?.color || COLORS[0]}
                fillOpacity={0.6}
              />
            </AreaChart>
          </ResponsiveContainer>
        );

      default:
        return (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-200">
              <thead>
                <tr className="bg-gray-50">
                  {Object.keys(data[0] || {}).map((key) => (
                    <th key={key} className="border border-gray-200 px-4 py-2 text-left font-medium">
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row: any, index: number) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    {Object.values(row).map((value: any, cellIndex) => (
                      <td key={cellIndex} className="border border-gray-200 px-4 py-2">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
    }
  };

  const renderFilters = () => {
    if (!report?.filtersConfig) return null;

    const filtersConfig = report.filtersConfig;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Filters</h3>
          <Button onClick={handleApplyFilters} size="sm">
            Apply Filters
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(filtersConfig).map(([key, config]: [string, any]) => {
            switch (config.type) {
              case 'select':
                return (
                  <div key={key}>
                    <Label htmlFor={key}>{config.label}</Label>
                    <Select value={filters[key] || ''} onValueChange={(value) => handleFilterChange(key, value)}>
                      <SelectTrigger>
                        <SelectValue placeholder={`Select ${config.label}`} />
                      </SelectTrigger>
                      <SelectContent>
                        {config.options?.map((option: string) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );

              case 'daterange':
                return (
                  <div key={key}>
                    <Label>{config.label}</Label>
                    <DatePickerWithRange
                      date={filters[key]}
                      onDateChange={(date) => handleFilterChange(key, date)}
                    />
                  </div>
                );

              case 'text':
                return (
                  <div key={key}>
                    <Label htmlFor={key}>{config.label}</Label>
                    <Input
                      id={key}
                      value={filters[key] || ''}
                      onChange={(e) => handleFilterChange(key, e.target.value)}
                      placeholder={`Enter ${config.label}`}
                    />
                  </div>
                );

              default:
                return null;
            }
          })}
        </div>
      </div>
    );
  };

  if (!report) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl">{report.name}</DialogTitle>
              <DialogDescription className="mt-1">
                {report.description}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={report.reportType === 'system' ? 'default' : 'secondary'}>
                {report.reportType === 'system' ? 'System Generated' : 'Custom'}
              </Badge>
              <Button variant="outline" size="sm" onClick={handleExportReport}>
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm" onClick={handleScheduleReport}>
                <Calendar className="h-4 w-4 mr-1" />
                Schedule
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Filters */}
          {report.filtersConfig && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Report Filters
                </CardTitle>
              </CardHeader>
              <CardContent>
                {renderFilters()}
              </CardContent>
            </Card>
          )}

          {/* Report Content */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Report Results</CardTitle>
                {reportData?.data && (
                  <Badge variant="outline">
                    {reportData.data.length} records
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-64 text-red-600">
                  Error loading report data
                </div>
              ) : (
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList>
                    <TabsTrigger value="chart" className="gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Chart
                    </TabsTrigger>
                    <TabsTrigger value="table" className="gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Data
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="chart" className="mt-4">
                    {renderChart()}
                  </TabsContent>
                  
                  <TabsContent value="table" className="mt-4">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-gray-200">
                        <thead>
                          <tr className="bg-gray-50">
                            {reportData?.data && reportData.data.length > 0 && 
                              Object.keys(reportData.data[0]).map((key) => (
                                <th key={key} className="border border-gray-200 px-4 py-2 text-left font-medium">
                                  {key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                                </th>
                              ))
                            }
                          </tr>
                        </thead>
                        <tbody>
                          {reportData?.data?.map((row: any, index: number) => (
                            <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                              {Object.values(row).map((value: any, cellIndex) => (
                                <td key={cellIndex} className="border border-gray-200 px-4 py-2">
                                  {typeof value === 'number' && value % 1 !== 0 
                                    ? Number(value).toFixed(2)
                                    : String(value)
                                  }
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}