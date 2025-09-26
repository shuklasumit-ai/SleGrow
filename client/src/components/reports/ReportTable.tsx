import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Settings, FileSpreadsheet, FileText, Filter, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ReportTableProps {
  reportId: number;
}

export function ReportTable({ reportId }: ReportTableProps) {
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [dateRange, setDateRange] = useState<{from?: Date, to?: Date} | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Execute report with current filters
  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', reportId, filters, dateRange, searchTerm],
    queryFn: async () => {
      const response = await fetch(`/api/reports/${reportId}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          filters: {
            ...filters,
            date_range: dateRange,
            search: searchTerm
          }
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute report');
      }
      
      return response.json();
    }
  });

  const data = reportResult?.data || [];
  const report = reportResult?.report || {};
  const columns = data.length > 0 ? Object.keys(data[0]) : [];
  const reportName = report.name || 'Report';
  const filtersConfig = report.filtersConfig || {};
  
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(columns)
  );

  // Update visible columns when data changes  
  React.useEffect(() => {
    if (columns.length > 0) {
      setVisibleColumns(new Set(columns));
    }
  }, [columns]);

  const filteredColumns = useMemo(() => {
    return columns.filter(column => visibleColumns.has(column));
  }, [columns, visibleColumns]);

  const handleFilterChange = (filterKey: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [filterKey]: value === '__all__' ? '' : value
    }));
  };

  const applyFilters = () => {
    refetch();
  };

  const toggleColumn = (column: string) => {
    const newVisible = new Set(visibleColumns);
    if (newVisible.has(column)) {
      if (newVisible.size > 1) { // Keep at least one column visible
        newVisible.delete(column);
      }
    } else {
      newVisible.add(column);
    }
    setVisibleColumns(newVisible);
  };

  const formatCellValue = (value: any): React.ReactNode => {
    if (value === null || value === undefined) {
      return <span className="text-gray-400">-</span>;
    }
    
    if (typeof value === 'boolean') {
      return (
        <Badge variant={value ? 'default' : 'secondary'}>
          {value ? 'Yes' : 'No'}
        </Badge>
      );
    }
    
    if (typeof value === 'number') {
      if (value % 1 !== 0) {
        return value.toLocaleString('en-US', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        });
      }
      return value.toLocaleString('en-US');
    }
    
    if (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}/)) {
      return new Date(value).toLocaleDateString();
    }
    
    return String(value);
  };

  const formatHeaderName = (header: string): string => {
    return header
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  };

  const exportToCSV = () => {
    const appliedFilters = { ...filters, date_range: dateRange, search: searchTerm };
    const filterInfo = Object.entries(appliedFilters)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => `${formatHeaderName(key)}: ${value}`)
      .join(', ');

    const csvContent = [
      // Header section
      ['LeadNexus CRM', '', '', '', '', '', ''],
      [reportName, '', '', '', '', '', ''],
      [`Generated: ${new Date().toLocaleString()}`, '', '', '', '', '', ''],
      [filterInfo || 'No filters applied', '', '', '', '', '', ''],
      ['', '', '', '', '', '', ''], // Empty row
      // Column headers
      filteredColumns.map(formatHeaderName),
      // Data rows
      ...data.map(row => 
        filteredColumns.map(column => {
          const value = row[column];
          if (value === null || value === undefined) return '';
          if (typeof value === 'boolean') return value ? 'Yes' : 'No';
          return String(value);
        })
      )
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToExcel = async () => {
    const appliedFilters = { ...filters, date_range: dateRange, search: searchTerm };
    const filterInfo = Object.entries(appliedFilters)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => `${formatHeaderName(key)}: ${value}`)
      .join('\n');

    const excelData = [
      ['Organization:', 'LeadNexus CRM'],
      ['Report:', reportName],
      ['Generated:', new Date().toLocaleString()],
      ['Filters:', filterInfo || 'No filters applied'],
      [], // Empty row
      filteredColumns.map(formatHeaderName), // Headers
      ...data.map(row => 
        filteredColumns.map(column => {
          const value = row[column];
          if (value === null || value === undefined) return '';
          if (typeof value === 'boolean') return value ? 'Yes' : 'No';
          return value;
        })
      )
    ];

    // Convert to CSV format for Excel compatibility
    const csv = excelData
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-gray-200 animate-pulse rounded w-48"></div>
          <div className="flex gap-2">
            <div className="h-10 bg-gray-200 animate-pulse rounded w-32"></div>
            <div className="h-10 bg-gray-200 animate-pulse rounded w-32"></div>
          </div>
        </div>
        <div className="border rounded-lg">
          <div className="h-10 bg-gray-100 animate-pulse"></div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-50 animate-pulse border-t"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-2">Failed to load report</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Search Filter */}
            <div className="space-y-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search records..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            {/* Date Range Filter */}
            {filtersConfig.date_range && (
              <div className="space-y-2">
                <Label>Date Range</Label>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    value={dateRange?.from ? dateRange.from.toISOString().split('T')[0] : ''}
                    onChange={(e) => setDateRange(prev => ({
                      ...prev,
                      from: e.target.value ? new Date(e.target.value) : undefined
                    }))}
                    className="w-full"
                  />
                  <Input
                    type="date"
                    value={dateRange?.to ? dateRange.to.toISOString().split('T')[0] : ''}
                    onChange={(e) => setDateRange(prev => ({
                      ...prev,
                      to: e.target.value ? new Date(e.target.value) : undefined
                    }))}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {/* Dynamic filters based on report config */}
            {Object.entries(filtersConfig).map(([key, config]: [string, any]) => {
              if (key === 'date_range') return null;
              
              if (config.type === 'select') {
                return (
                  <div key={key} className="space-y-2">
                    <Label>{config.label}</Label>
                    <Select
                      value={filters[key] || ''}
                      onValueChange={(value) => handleFilterChange(key, value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={`Select ${config.label}`} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">All</SelectItem>
                        {config.options?.map((option: string) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );
              }
              
              if (config.type === 'text') {
                return (
                  <div key={key} className="space-y-2">
                    <Label>{config.label}</Label>
                    <Input
                      value={filters[key] || ''}
                      onChange={(e) => handleFilterChange(key, e.target.value)}
                      placeholder={config.label}
                    />
                  </div>
                );
              }
              
              return null;
            })}
          </div>
          
          <div className="flex justify-end">
            <Button onClick={applyFilters} className="w-full md:w-auto">
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold">{reportName}</h3>
            <p className="text-sm text-gray-600">
              {data.length} records • Generated {new Date().toLocaleString()}
            </p>
          </div>
          
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Columns ({visibleColumns.size})
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                {columns.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column}
                    checked={visibleColumns.has(column)}
                    onCheckedChange={() => toggleColumn(column)}
                    disabled={visibleColumns.has(column) && visibleColumns.size === 1}
                  >
                    {formatHeaderName(column)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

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
                <DropdownMenuItem onClick={exportToExcel}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Export as Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                {filteredColumns.map((column) => (
                  <TableHead key={column} className="font-semibold">
                    {formatHeaderName(column)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell 
                    colSpan={filteredColumns.length} 
                    className="text-center py-8 text-gray-500"
                  >
                    No data available for the selected criteria
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, index) => (
                  <TableRow key={index}>
                    {filteredColumns.map((column) => (
                      <TableCell key={column}>
                        {formatCellValue(row[column])}
                      </TableCell>
                    ))}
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