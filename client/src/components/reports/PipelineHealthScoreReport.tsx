import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Calendar, TrendingUp, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function PipelineHealthScoreReport() {
  const [dateRange, setDateRange] = useState<{from?: Date, to?: Date} | undefined>(undefined);

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 17, dateRange],
    queryFn: async () => {
      const response = await fetch('/api/reports/17/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          filters: { date_range: dateRange }
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute Pipeline Health Score report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Pipeline Health Score'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Week', 'New Leads', 'Qualified Leads', 'Closed Won', 'Health Score'],
      ...data.map(row => {
        const healthScore = row.new_leads > 0 ? 
          Math.round(((row.qualified_leads * 0.4) + (row.closed_won * 0.6)) / row.new_leads * 100) : 0;
        return [
          new Date(row.week).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
          row.new_leads,
          row.qualified_leads,
          row.closed_won,
          `${healthScore}%`
        ];
      })
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Pipeline_Health_Score_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getHealthScoreBadge = (score: number) => {
    if (score >= 80) return <Badge variant="default" className="flex items-center"><TrendingUp className="h-3 w-3 mr-1" />Excellent</Badge>;
    if (score >= 60) return <Badge variant="secondary">Good</Badge>;
    if (score >= 40) return <Badge variant="outline">Fair</Badge>;
    return <Badge variant="destructive">Poor</Badge>;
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
        <div className="text-red-500 mb-2">Failed to load Pipeline Health Score</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalNewLeads = data.reduce((sum, row) => sum + parseInt(String(row.new_leads || 0), 10), 0);
  const totalQualified = data.reduce((sum, row) => sum + parseInt(String(row.qualified_leads || 0), 10), 0);
  const totalClosed = data.reduce((sum, row) => sum + parseInt(String(row.closed_won || 0), 10), 0);
  const overallHealthScore = totalNewLeads > 0 ? 
    Math.round(((totalQualified * 0.4) + (totalClosed * 0.6)) / totalNewLeads * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{totalNewLeads}</div>
                <div className="text-sm text-gray-600">New Leads</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{totalQualified}</div>
            <div className="text-sm text-gray-600">Qualified</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{totalClosed}</div>
            <div className="text-sm text-gray-600">Closed Won</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <TrendingUp className="h-4 w-4 text-orange-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-orange-600">{overallHealthScore}%</div>
                <div className="text-sm text-gray-600">Health Score</div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date Range - From</Label>
              <Input
                type="date"
                value={dateRange?.from ? dateRange.from.toISOString().split('T')[0] : ''}
                onChange={(e) => setDateRange(prev => ({
                  ...prev,
                  from: e.target.value ? new Date(e.target.value) : undefined
                }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Date Range - To</Label>
              <Input
                type="date"
                value={dateRange?.to ? dateRange.to.toISOString().split('T')[0] : ''}
                onChange={(e) => setDateRange(prev => ({
                  ...prev,
                  to: e.target.value ? new Date(e.target.value) : undefined
                }))}
              />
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
            <h3 className="text-lg font-semibold">Pipeline Health Score</h3>
            <p className="text-sm text-gray-600">
              {data.length} weeks analyzed • {totalNewLeads} total new leads • {overallHealthScore}% overall health score • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Week</TableHead>
                <TableHead className="font-semibold">New Leads</TableHead>
                <TableHead className="font-semibold">Qualified</TableHead>
                <TableHead className="font-semibold">Closed Won</TableHead>
                <TableHead className="font-semibold">Health Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    No pipeline health data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const healthScore = row.new_leads > 0 ? 
                    Math.round(((row.qualified_leads * 0.4) + (row.closed_won * 0.6)) / row.new_leads * 100) : 0;
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">
                        {new Date(row.week).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </TableCell>
                      <TableCell>{parseInt(String(row.new_leads || 0), 10)}</TableCell>
                      <TableCell>{parseInt(String(row.qualified_leads || 0), 10)}</TableCell>
                      <TableCell>{parseInt(String(row.closed_won || 0), 10)}</TableCell>
                      <TableCell>
                        {getHealthScoreBadge(healthScore)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}