import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Search, Users, DollarSign } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function CustomerAcquisitionCostReport() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 20, searchTerm],
    queryFn: async () => {
      const response = await fetch('/api/reports/20/execute', {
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
        throw new Error('Failed to execute Customer Acquisition Cost Analysis report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Customer Acquisition Cost Analysis'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Source', 'Leads Generated', 'Customers Acquired', 'Conversion Rate', 'Cost Per Customer'],
      ...data.map(row => {
        const conversionRate = row.leads_generated > 0 ? 
          ((row.customers_acquired / row.leads_generated) * 100).toFixed(1) : '0';
        return [row.source, row.leads_generated, row.customers_acquired, `${conversionRate}%`, row.cost_per_customer];
      })
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Customer_Acquisition_Cost_Analysis_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getEfficiencyBadge = (conversionRate: number) => {
    if (conversionRate >= 30) return <Badge variant="default">Highly Efficient</Badge>;
    if (conversionRate >= 20) return <Badge variant="secondary">Efficient</Badge>;
    if (conversionRate >= 10) return <Badge variant="outline">Average</Badge>;
    return <Badge variant="destructive">Needs Improvement</Badge>;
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
        <div className="text-red-500 mb-2">Failed to load Customer Acquisition Cost Analysis</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalLeads = data.reduce((sum, row) => sum + (row.leads_generated || 0), 0);
  const totalCustomers = data.reduce((sum, row) => sum + (row.customers_acquired || 0), 0);
  const overallConversionRate = totalLeads > 0 ? ((totalCustomers / totalLeads) * 100).toFixed(1) : '0';
  const avgCACRatio = data.length > 0 ? 
    (data.reduce((sum, row) => sum + (row.cost_per_customer || 0), 0) / data.length).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{totalLeads}</div>
                <div className="text-sm text-gray-600">Leads Generated</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{totalCustomers}</div>
            <div className="text-sm text-gray-600">Customers Acquired</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{overallConversionRate}%</div>
            <div className="text-sm text-gray-600">Conversion Rate</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <DollarSign className="h-4 w-4 text-orange-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-orange-600">{avgCACRatio}</div>
                <div className="text-sm text-gray-600">Avg CAC Ratio</div>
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
              <Label htmlFor="search">Search Sources</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search lead sources..."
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
            <h3 className="text-lg font-semibold">Customer Acquisition Cost Analysis</h3>
            <p className="text-sm text-gray-600">
              {data.length} sources • {totalLeads} leads • {totalCustomers} customers • {overallConversionRate}% conversion • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Source</TableHead>
                <TableHead className="font-semibold">Leads Generated</TableHead>
                <TableHead className="font-semibold">Customers Acquired</TableHead>
                <TableHead className="font-semibold">Conversion Rate</TableHead>
                <TableHead className="font-semibold">Efficiency</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    No customer acquisition data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const conversionRate = row.leads_generated > 0 ? 
                    ((row.customers_acquired / row.leads_generated) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{row.source || 'Unknown Source'}</TableCell>
                      <TableCell>{row.leads_generated}</TableCell>
                      <TableCell className="text-green-600 font-medium">{row.customers_acquired}</TableCell>
                      <TableCell>{conversionRate}%</TableCell>
                      <TableCell>
                        {getEfficiencyBadge(parseFloat(conversionRate))}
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