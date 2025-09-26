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

export function QuoteConversionReport() {
  const [dateRange, setDateRange] = useState<{from?: Date, to?: Date} | undefined>(undefined);

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 5, dateRange],
    queryFn: async () => {
      const response = await fetch('/api/reports/5/execute', {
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
        throw new Error('Failed to execute Quote Conversion Analysis report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Quote Conversion Analysis'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Month', 'Total Quotes', 'Accepted Quotes', 'Average Amount'],
      ...data.map(row => [
        new Date(row.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }), 
        row.total_quotes, 
        row.accepted_quotes, 
        row.avg_amount
      ])
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Quote_Conversion_Analysis_${new Date().toISOString().split('T')[0]}.csv`);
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
        <div className="text-red-500 mb-2">Failed to load Quote Conversion Analysis</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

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
            <h3 className="text-lg font-semibold">Quote Conversion Analysis</h3>
            <p className="text-sm text-gray-600">
              {data.length} months • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Total Quotes</TableHead>
                <TableHead className="font-semibold">Accepted Quotes</TableHead>
                <TableHead className="font-semibold">Conversion Rate</TableHead>
                <TableHead className="font-semibold">Average Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    No quote conversion data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const conversionRate = row.total_quotes > 0 ? ((row.accepted_quotes / row.total_quotes) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">
                        {new Date(row.month).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long' 
                        })}
                      </TableCell>
                      <TableCell>{row.total_quotes}</TableCell>
                      <TableCell>{row.accepted_quotes}</TableCell>
                      <TableCell>
                        <Badge variant={parseFloat(conversionRate) > 25 ? 'default' : 'secondary'}>
                          {conversionRate}%
                        </Badge>
                      </TableCell>
                      <TableCell>{row.avg_amount ? `$${parseFloat(row.avg_amount).toLocaleString()}` : '$0'}</TableCell>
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