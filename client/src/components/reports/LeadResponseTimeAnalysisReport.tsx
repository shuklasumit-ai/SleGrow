import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Search, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function LeadResponseTimeAnalysisReport() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 12, searchTerm],
    queryFn: async () => {
      const response = await fetch('/api/reports/12/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          filters: { search: searchTerm }
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute Lead Response Time Analysis report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Lead Response Time Analysis'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Rep Name', 'Average Response Hours', 'Lead Count'],
      ...data.map(row => [row.rep_name, row.avg_response_hours, row.lead_count])
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Lead_Response_Time_Analysis_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getResponseTimeBadge = (hours: number) => {
    if (hours <= 1) return <Badge variant="default">Excellent (&lt;1h)</Badge>;
    if (hours <= 4) return <Badge variant="secondary">Good (&lt;4h)</Badge>;
    if (hours <= 24) return <Badge variant="outline">Average (&lt;24h)</Badge>;
    return <Badge variant="destructive">Poor (&gt;24h)</Badge>;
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
        <div className="text-red-500 mb-2">Failed to load Lead Response Time Analysis</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const avgResponseTime = data.length > 0 ? 
    (data.reduce((sum, row) => sum + (row.avg_response_hours || 0), 0) / data.length).toFixed(1) : 
    '0';
  const totalLeads = data.reduce((sum, row) => sum + (row.lead_count || 0), 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Clock className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{avgResponseTime}h</div>
                <div className="text-sm text-gray-600">Avg Response Time</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{totalLeads}</div>
            <div className="text-sm text-gray-600">Total Leads</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{data.length}</div>
            <div className="text-sm text-gray-600">Sales Reps</div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search Reps</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search sales reps..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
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
            <h3 className="text-lg font-semibold">Lead Response Time Analysis</h3>
            <p className="text-sm text-gray-600">
              {data.length} reps • {totalLeads} leads • {avgResponseTime}h avg response time • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Rep Name</TableHead>
                <TableHead className="font-semibold">Avg Response Time</TableHead>
                <TableHead className="font-semibold">Lead Count</TableHead>
                <TableHead className="font-semibold">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                    No response time data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{row.rep_name || 'Unknown Rep'}</TableCell>
                    <TableCell>{row.avg_response_hours}h</TableCell>
                    <TableCell>{row.lead_count}</TableCell>
                    <TableCell>
                      {getResponseTimeBadge(row.avg_response_hours)}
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