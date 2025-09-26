import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Users, CheckSquare, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function TaskCompletionAnalysisReport() {
  const [dateRange, setDateRange] = useState<{start?: string, end?: string}>({});
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 11, dateRange, statusFilter],
    queryFn: async () => {
      const response = await fetch('/api/reports/11/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          filters: { 
            date_range: dateRange.start || dateRange.end ? dateRange : undefined,
            status: statusFilter 
          }
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute Task Completion Analysis report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Sales Person Task Completion Analysis'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Sales Person', 'Total Leads', 'Total Tasks', 'Completed Tasks', 'Pending Tasks', 'Overdue Tasks', 'Completion Rate (%)', 'Avg Completion Days'],
      ...data.map(row => [
        row.sales_person,
        row.total_leads,
        row.total_followup_tasks,
        row.completed_tasks,
        row.pending_tasks,
        row.overdue_tasks,
        row.completion_rate,
        row.avg_completion_days ? parseFloat(row.avg_completion_days).toFixed(1) : 'N/A'
      ])
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Task_Completion_Analysis_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 animate-pulse rounded"></div>
        <div className="h-64 bg-gray-100 animate-pulse rounded"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-2">Failed to load Task Completion Analysis</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalLeads = data.reduce((sum, row) => sum + (row.total_leads || 0), 0);
  const totalTasks = data.reduce((sum, row) => sum + (row.total_followup_tasks || 0), 0);
  const totalCompleted = data.reduce((sum, row) => sum + (row.completed_tasks || 0), 0);
  const totalOverdue = data.reduce((sum, row) => sum + (row.overdue_tasks || 0), 0);
  const avgCompletionRate = data.length > 0 ? (data.reduce((sum, row) => sum + (row.completion_rate || 0), 0) / data.length).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{data.length}</div>
                <div className="text-sm text-gray-600">Sales People</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-indigo-600">{totalLeads}</div>
            <div className="text-sm text-gray-600">Total Leads</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{totalTasks}</div>
            <div className="text-sm text-gray-600">Total Tasks</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <CheckSquare className="h-4 w-4 text-green-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-green-600">{totalCompleted}</div>
                <div className="text-sm text-gray-600">Completed</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-red-600">{totalOverdue}</div>
                <div className="text-sm text-gray-600">Overdue</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Date Range - From</Label>
              <Input
                type="date"
                value={dateRange?.start || ''}
                onChange={(e) => setDateRange(prev => ({
                  ...prev,
                  start: e.target.value
                }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Date Range - To</Label>
              <Input
                type="date"
                value={dateRange?.end || ''}
                onChange={(e) => setDateRange(prev => ({
                  ...prev,
                  end: e.target.value
                }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Task Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tasks</SelectItem>
                  <SelectItem value="completed">Completed Only</SelectItem>
                  <SelectItem value="pending">Pending Only</SelectItem>
                  <SelectItem value="overdue">Overdue Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => refetch()} className="w-full md:w-auto">
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold">Sales Person Task Completion Analysis</h3>
            <p className="text-sm text-gray-600">
              {data.length} sales people • {totalLeads} total leads • {totalTasks} total tasks • {avgCompletionRate}% average completion • Generated {new Date().toLocaleString()}
            </p>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={exportToCSV}>
                <FileText className="h-4 w-4 mr-2" />
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Sales Person</TableHead>
                <TableHead className="font-semibold">Total Leads</TableHead>
                <TableHead className="font-semibold">Total Tasks</TableHead>
                <TableHead className="font-semibold">Completed</TableHead>
                <TableHead className="font-semibold">Pending</TableHead>
                <TableHead className="font-semibold">Overdue</TableHead>
                <TableHead className="font-semibold">Completion Rate</TableHead>
                <TableHead className="font-semibold">Avg Days</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    No sales person task completion data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{row.sales_person}</TableCell>
                    <TableCell>{row.total_leads}</TableCell>
                    <TableCell>{row.total_followup_tasks}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <CheckSquare className="h-4 w-4 text-green-600 mr-1" />
                        {row.completed_tasks}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 text-blue-600 mr-1" />
                        {row.pending_tasks}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <AlertTriangle className="h-4 w-4 text-red-600 mr-1" />
                        {row.overdue_tasks}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        (row.completion_rate || 0) >= 80 ? 'default' : 
                        (row.completion_rate || 0) >= 60 ? 'secondary' : 
                        'outline'
                      }>
                        {row.completion_rate || 0}%
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {row.avg_completion_days ? 
                        parseFloat(row.avg_completion_days).toFixed(1) + ' days' : 
                        'N/A'
                      }
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}