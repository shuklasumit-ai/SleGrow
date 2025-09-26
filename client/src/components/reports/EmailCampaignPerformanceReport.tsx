import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Search, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function EmailCampaignPerformanceReport() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 9, searchTerm],
    queryFn: async () => {
      const response = await fetch('/api/reports/9/execute', {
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
        throw new Error('Failed to execute Email Campaign Performance report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Email Campaign Performance'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Template Name', 'Emails Sent', 'Opened', 'Clicked', 'Open Rate', 'Click Rate'],
      ...data.map(row => {
        const openRate = row.emails_sent > 0 ? ((row.opened / row.emails_sent) * 100).toFixed(1) : '0';
        const clickRate = row.emails_sent > 0 ? ((row.clicked / row.emails_sent) * 100).toFixed(1) : '0';
        return [row.template_name, row.emails_sent, row.opened, row.clicked, `${openRate}%`, `${clickRate}%`];
      })
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Email_Campaign_Performance_${new Date().toISOString().split('T')[0]}.csv`);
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
        <div className="text-red-500 mb-2">Failed to load Email Campaign Performance</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalSent = data.reduce((sum, row) => sum + (row.emails_sent || 0), 0);
  const totalOpened = data.reduce((sum, row) => sum + (row.opened || 0), 0);
  const totalClicked = data.reduce((sum, row) => sum + (row.clicked || 0), 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Mail className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{totalSent}</div>
                <div className="text-sm text-gray-600">Total Sent</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{totalOpened}</div>
            <div className="text-sm text-gray-600">Total Opened</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{totalClicked}</div>
            <div className="text-sm text-gray-600">Total Clicked</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-orange-600">
              {totalSent > 0 ? ((totalOpened / totalSent) * 100).toFixed(1) : '0'}%
            </div>
            <div className="text-sm text-gray-600">Avg Open Rate</div>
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
              <Label htmlFor="search">Search Templates</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search email templates..."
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
            <h3 className="text-lg font-semibold">Email Campaign Performance</h3>
            <p className="text-sm text-gray-600">
              {data.length} campaigns • {totalSent} emails sent • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Template Name</TableHead>
                <TableHead className="font-semibold">Emails Sent</TableHead>
                <TableHead className="font-semibold">Opened</TableHead>
                <TableHead className="font-semibold">Clicked</TableHead>
                <TableHead className="font-semibold">Open Rate</TableHead>
                <TableHead className="font-semibold">Click Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No email campaign data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const openRate = row.emails_sent > 0 ? ((row.opened / row.emails_sent) * 100).toFixed(1) : '0';
                  const clickRate = row.emails_sent > 0 ? ((row.clicked / row.emails_sent) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{row.template_name || 'Unknown Template'}</TableCell>
                      <TableCell>{row.emails_sent}</TableCell>
                      <TableCell>{row.opened}</TableCell>
                      <TableCell>{row.clicked}</TableCell>
                      <TableCell>
                        <Badge variant={parseFloat(openRate) > 20 ? 'default' : 'secondary'}>
                          {openRate}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={parseFloat(clickRate) > 5 ? 'default' : 'secondary'}>
                          {clickRate}%
                        </Badge>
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