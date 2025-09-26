import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Calendar, DollarSign, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function RevenueForecastVsActualReport() {
  const [dateRange, setDateRange] = useState<{from?: Date, to?: Date} | undefined>(undefined);

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 18, dateRange],
    queryFn: async () => {
      const response = await fetch('/api/reports/18/execute', {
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
        throw new Error('Failed to execute Revenue Forecast vs Actual report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Revenue Forecast vs Actual'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Month', 'Actual Revenue', 'Potential Revenue', 'Achievement Rate'],
      ...data.map(row => {
        const achievementRate = row.potential_revenue > 0 ? 
          ((row.actual_revenue / row.potential_revenue) * 100).toFixed(1) : '0';
        return [
          new Date(row.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }),
          row.actual_revenue,
          row.potential_revenue,
          `${achievementRate}%`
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
    link.setAttribute('download', `Revenue_Forecast_vs_Actual_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getAchievementBadge = (achievementRate: number) => {
    if (achievementRate >= 100) return <Badge variant="default" className="flex items-center"><Target className="h-3 w-3 mr-1" />Target Met</Badge>;
    if (achievementRate >= 80) return <Badge variant="secondary">Good Progress</Badge>;
    if (achievementRate >= 50) return <Badge variant="outline">Needs Improvement</Badge>;
    return <Badge variant="destructive">Below Target</Badge>;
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
        <div className="text-red-500 mb-2">Failed to load Revenue Forecast vs Actual</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalActual = data.reduce((sum, row) => sum + (row.actual_revenue || 0), 0);
  const totalPotential = data.reduce((sum, row) => sum + (row.potential_revenue || 0), 0);
  const overallAchievementRate = totalPotential > 0 ? ((totalActual / totalPotential) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <DollarSign className="h-4 w-4 text-green-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-green-600">${totalActual.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Actual Revenue</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Target className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">${totalPotential.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Potential Revenue</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{overallAchievementRate}%</div>
            <div className="text-sm text-gray-600">Achievement Rate</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Calendar className="h-4 w-4 text-orange-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-orange-600">{data.length}</div>
                <div className="text-sm text-gray-600">Months</div>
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
            <h3 className="text-lg font-semibold">Revenue Forecast vs Actual</h3>
            <p className="text-sm text-gray-600">
              {data.length} months • ${totalActual.toLocaleString()} actual • {overallAchievementRate}% achievement • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Month</TableHead>
                <TableHead className="font-semibold">Actual Revenue</TableHead>
                <TableHead className="font-semibold">Potential Revenue</TableHead>
                <TableHead className="font-semibold">Achievement Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                    No revenue forecast data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const achievementRate = row.potential_revenue > 0 ? 
                    ((row.actual_revenue / row.potential_revenue) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">
                        {new Date(row.month).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long' 
                        })}
                      </TableCell>
                      <TableCell className="text-green-600 font-medium">${(row.actual_revenue || 0).toLocaleString()}</TableCell>
                      <TableCell className="text-blue-600">${(row.potential_revenue || 0).toLocaleString()}</TableCell>
                      <TableCell>
                        {getAchievementBadge(parseFloat(achievementRate))}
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