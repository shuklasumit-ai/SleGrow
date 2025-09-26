import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, Filter, Search, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function MeetingCompletionReport() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 10, searchTerm],
    queryFn: async () => {
      const response = await fetch('/api/reports/10/execute', {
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
        throw new Error('Failed to execute Meeting Completion Rate report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  
  const exportToCSV = () => {
    const csvContent = [
      ['LeadNexus CRM - Meeting Completion Rate'],
      [`Generated: ${new Date().toLocaleString()}`],
      [''],
      ['Rep Name', 'Total Tasks', 'Completed Tasks', 'Completion Rate'],
      ...data.map(row => {
        const completionRate = row.total_tasks > 0 ? ((row.completed_tasks / row.total_tasks) * 100).toFixed(1) : '0';
        return [row.rep_name, row.total_tasks, row.completed_tasks, `${completionRate}%`];
      })
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Meeting_Completion_Rate_${new Date().toISOString().split('T')[0]}.csv`);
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
        <div className="text-red-500 mb-2">Failed to load Meeting Completion Rate</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalTasks = data.reduce((sum, row) => sum + (row.total_tasks || 0), 0);
  const totalCompleted = data.reduce((sum, row) => sum + (row.completed_tasks || 0), 0);
  const overallCompletionRate = totalTasks > 0 ? ((totalCompleted / totalTasks) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Calendar className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{totalTasks}</div>
                <div className="text-sm text-gray-600">Total Tasks</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{totalCompleted}</div>
            <div className="text-sm text-gray-600">Completed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{overallCompletionRate}%</div>
            <div className="text-sm text-gray-600">Completion Rate</div>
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
                  placeholder="Search team members..."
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
            <h3 className="text-lg font-semibold">Meeting Completion Rate</h3>
            <p className="text-sm text-gray-600">
              {data.length} team members • {totalTasks} total tasks • Generated {new Date().toLocaleString()}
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
                <TableHead className="font-semibold">Total Tasks</TableHead>
                <TableHead className="font-semibold">Completed Tasks</TableHead>
                <TableHead className="font-semibold">Completion Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                    No task completion data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => {
                  const completionRate = row.total_tasks > 0 ? ((row.completed_tasks / row.total_tasks) * 100).toFixed(1) : '0';
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{row.rep_name || 'Unknown Rep'}</TableCell>
                      <TableCell>{row.total_tasks}</TableCell>
                      <TableCell>{row.completed_tasks}</TableCell>
                      <TableCell>
                        <Badge variant={parseFloat(completionRate) > 75 ? 'default' : parseFloat(completionRate) > 50 ? 'secondary' : 'outline'}>
                          {completionRate}%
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