import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  Download,
  Calendar,
  DollarSign,
  Percent,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Users,
  FileText,
  Target
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { formatDistanceToNow, format, subDays, subMonths } from 'date-fns';

interface DiscountUsageStats {
  totalRequestsLast30Days: number;
  totalApprovedAmount: number;
  averageDiscountPercentage: number;
  approvalRate: number;
  topRequesters: Array<{
    userId: number;
    userName: string;
    requestCount: number;
    totalDiscountAmount: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    requests: number;
    approved: number;
    totalAmount: number;
  }>;
  complianceMetrics: {
    withinPolicy: number;
    requiresApproval: number;
    escalated: number;
  };
}

interface ApprovalRateAnalytics {
  byRole: Array<{
    role: string;
    totalRequests: number;
    approvedCount: number;
    rejectedCount: number;
    pendingCount: number;
    averageApprovalTime: number;
  }>;
  byAmount: Array<{
    range: string;
    totalRequests: number;
    approvalRate: number;
    averageTime: number;
  }>;
  overdueApprovals: Array<{
    id: number;
    requestedByName: string;
    requestedDiscountPercentage: string;
    daysPending: number;
    businessJustification: string;
  }>;
}

export default function DiscountReports() {
  const [dateRange, setDateRange] = useState('30d');
  const [selectedMetric, setSelectedMetric] = useState('usage');

  // Fetch discount usage statistics
  const { data: usageStats, isLoading: usageLoading } = useQuery({
    queryKey: ['discount-usage-stats', dateRange],
    queryFn: () => apiRequest(`/api/discount-management/reports/usage-stats?range=${dateRange}`)
  });

  // Fetch approval rate analytics
  const { data: approvalAnalytics, isLoading: approvalLoading } = useQuery({
    queryKey: ['approval-rate-analytics', dateRange],
    queryFn: () => apiRequest(`/api/discount-management/reports/approval-analytics?range=${dateRange}`)
  });

  // Fetch compliance monitoring data
  const { data: complianceData, isLoading: complianceLoading } = useQuery({
    queryKey: ['compliance-monitoring', dateRange],
    queryFn: () => apiRequest(`/api/discount-management/reports/compliance-monitoring?range=${dateRange}`)
  });

  const handleExportReport = (reportType: string) => {
    // Export functionality - would generate CSV/Excel file
    console.log(`Exporting ${reportType} report for ${dateRange}`);
  };

  const getRangePeriod = () => {
    switch (dateRange) {
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      case '90d': return 'Last 90 Days';
      case '1y': return 'Last Year';
      default: return 'Last 30 Days';
    }
  };

  const formatApprovalRate = (rate: number) => {
    return `${(rate * 100).toFixed(1)}%`;
  };

  const formatApprovalTime = (hours: number) => {
    if (hours < 24) return `${hours.toFixed(1)}h`;
    return `${(hours / 24).toFixed(1)}d`;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Discount Reports & Analytics</h1>
            <p className="text-gray-600 mt-2">
              Comprehensive insights into discount usage and approval patterns
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="90d">Last 90 Days</SelectItem>
                <SelectItem value="1y">Last Year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => handleExportReport('comprehensive')}>
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total Requests</p>
                <p className="text-2xl font-bold">{usageStats?.totalRequestsLast30Days || 0}</p>
                <p className="text-xs text-muted-foreground">{getRangePeriod()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total Approved Value</p>
                <p className="text-2xl font-bold">{formatCurrency(usageStats?.totalApprovedAmount || 0)}</p>
                <p className="text-xs text-muted-foreground">{getRangePeriod()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-muted-foreground">Avg Discount</p>
                <p className="text-2xl font-bold">{usageStats?.averageDiscountPercentage?.toFixed(1) || 0}%</p>
                <p className="text-xs text-muted-foreground">{getRangePeriod()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="text-sm text-muted-foreground">Approval Rate</p>
                <p className="text-2xl font-bold">{formatApprovalRate(usageStats?.approvalRate || 0)}</p>
                <p className="text-xs text-muted-foreground">{getRangePeriod()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="usage-trends" className="space-y-6">
        <TabsList>
          <TabsTrigger value="usage-trends" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Usage Trends
          </TabsTrigger>
          <TabsTrigger value="approval-analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Approval Analytics
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Compliance Monitoring
          </TabsTrigger>
          <TabsTrigger value="overdue" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Overdue Approvals
          </TabsTrigger>
        </TabsList>

        {/* Usage Trends Tab */}
        <TabsContent value="usage-trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Requesters */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Top Requesters
                </CardTitle>
              </CardHeader>
              <CardContent>
                {usageLoading ? (
                  <div className="text-center py-4">Loading...</div>
                ) : usageStats?.topRequesters?.length ? (
                  <div className="space-y-3">
                    {usageStats.topRequesters.slice(0, 5).map((requester, index) => (
                      <div key={requester.userId} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-sm font-medium">
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium">{requester.userName}</div>
                            <div className="text-sm text-muted-foreground">
                              {requester.requestCount} requests
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(requester.totalDiscountAmount)}</div>
                          <div className="text-sm text-muted-foreground">total value</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No usage data available for the selected period
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Monthly Trends */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Monthly Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                {usageLoading ? (
                  <div className="text-center py-4">Loading...</div>
                ) : usageStats?.monthlyTrends?.length ? (
                  <div className="space-y-3">
                    {usageStats.monthlyTrends.map((trend, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="font-medium">{trend.month}</div>
                          <div className="text-sm text-muted-foreground">
                            {trend.requests} requests • {trend.approved} approved
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(trend.totalAmount)}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatApprovalRate(trend.approved / trend.requests)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No trend data available for the selected period
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Approval Analytics Tab */}
        <TabsContent value="approval-analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Approval Performance by Role
              </CardTitle>
            </CardHeader>
            <CardContent>
              {approvalLoading ? (
                <div className="text-center py-4">Loading...</div>
              ) : approvalAnalytics?.byRole?.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Total Requests</TableHead>
                      <TableHead>Approved</TableHead>
                      <TableHead>Rejected</TableHead>
                      <TableHead>Pending</TableHead>
                      <TableHead>Avg Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvalAnalytics.byRole.map((role, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{role.role}</TableCell>
                        <TableCell>{role.totalRequests}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            {role.approvedCount}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-red-600 border-red-600">
                            {role.rejectedCount}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                            {role.pendingCount}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatApprovalTime(role.averageApprovalTime)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No approval analytics available for the selected period
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance Monitoring Tab */}
        <TabsContent value="compliance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <div className="text-2xl font-bold">{usageStats?.complianceMetrics?.withinPolicy || 0}</div>
                <div className="text-sm text-muted-foreground">Within Policy</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <Clock className="h-12 w-12 text-yellow-500 mx-auto mb-3" />
                <div className="text-2xl font-bold">{usageStats?.complianceMetrics?.requiresApproval || 0}</div>
                <div className="text-sm text-muted-foreground">Requires Approval</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-3" />
                <div className="text-2xl font-bold">{usageStats?.complianceMetrics?.escalated || 0}</div>
                <div className="text-sm text-muted-foreground">Escalated</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Overdue Approvals Tab */}
        <TabsContent value="overdue" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Overdue Approvals
              </CardTitle>
            </CardHeader>
            <CardContent>
              {approvalLoading ? (
                <div className="text-center py-4">Loading...</div>
              ) : approvalAnalytics?.overdueApprovals?.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Days Pending</TableHead>
                      <TableHead>Business Justification</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvalAnalytics.overdueApprovals.map((approval) => (
                      <TableRow key={approval.id}>
                        <TableCell className="font-medium">{approval.requestedByName}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-orange-600">
                            {approval.requestedDiscountPercentage}%
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="destructive">{approval.daysPending} days</Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {approval.businessJustification}
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            Escalate
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No overdue approvals</p>
                  <p className="text-sm">All approvals are being processed within expected timeframes.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}