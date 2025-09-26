import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function QuoteValueDistributionReport() {
  const [dateRange, setDateRange] = useState<{from?: Date, to?: Date} | undefined>(undefined);

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 6, dateRange],
    queryFn: async () => {
      const response = await fetch('/api/reports/6/execute', {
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
        throw new Error('Failed to execute Quote Value Distribution report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Quote Value Distribution'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Value Range', 'Quote Count'],
      ...data.map(row => [row.value_range, row.quote_count])
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Quote_Value_Distribution_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getValueRangeBadgeVariant = (range: string) => {
    if (range.includes('Over $10K')) return 'default';
    if (range.includes('$5K-$10K')) return 'secondary';
    return 'outline';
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
        <div className="text-red-500 mb-2">Failed to load Quote Value Distribution</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalQuotes = data.reduce((sum, row) => sum + (row.quote_count || 0), 0);

  return (
    <div className="space-y-6">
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
            <h3 className="text-lg font-semibold">Quote Value Distribution</h3>
            <p className="text-sm text-gray-600">
              {data.length} value ranges • {totalQuotes} total quotes • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Value Range</TableHead>
                <TableHead className="font-semibold">Quote Count</TableHead>
                <TableHead className="font-semibold">Percentage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-8 text-gray-500">
                    No quote value distribution data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const percentage = totalQuotes > 0 ? ((row.quote_count / totalQuotes) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={index}>
                      <TableCell>
                        <Badge variant={getValueRangeBadgeVariant(row.value_range)}>
                          {row.value_range}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{row.quote_count}</TableCell>
                      <TableCell>{percentage}%</TableCell>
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