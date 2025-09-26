import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReportTable } from './ReportTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { RefreshCw, Filter, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Report } from '@shared/schema';

interface ReportWindowProps {
  reportId: number;
  reportName: string;
}

export function ReportWindow({ reportId, reportName }: ReportWindowProps) {
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [appliedFilters, setAppliedFilters] = useState<Record<string, any>>({});

  // Fetch report details
  const { data: report } = useQuery({
    queryKey: ['/api/reports', reportId],
    enabled: !!reportId,
  });

  // Execute report with current filters
  const { 
    data: reportData, 
    isLoading, 
    refetch,
    error 
  } = useQuery({
    queryKey: ['/api/reports', reportId, 'execute', appliedFilters],
    queryFn: async () => {
      const response = await fetch(`/api/reports/${reportId}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filters: appliedFilters }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute report');
      }
      
      return response.json();
    },
    enabled: !!reportId,
  });

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const applyFilters = () => {
    setAppliedFilters({ ...filters });
  };

  const clearFilters = () => {
    setFilters({});
    setAppliedFilters({});
  };

  const getAvailableColumns = (): string[] => {
    if (!reportData || !reportData.data || reportData.data.length === 0) {
      return [];
    }
    return Object.keys(reportData.data[0]);
  };

  const renderFilterControls = () => {
    if (!report?.filtersConfig) return null;

    const filterConfig = report.filtersConfig as any;

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(filterConfig).map(([key, config]: [string, any]) => {
              if (config.type === 'text') {
                return (
                  <div key={key} className="space-y-2">
                    <Label>{config.label}</Label>
                    <Input
                      value={filters[key] || ''}
                      onChange={(e) => handleFilterChange(key, e.target.value)}
                      placeholder={config.placeholder}
                    />
                  </div>
                );
              }

              if (config.type === 'select') {
                return (
                  <div key={key} className="space-y-2">
                    <Label>{config.label}</Label>
                    <Select
                      value={filters[key] || ''}
                      onValueChange={(value) => handleFilterChange(key, value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={config.placeholder} />
                      </SelectTrigger>
                      <SelectContent>
                        {config.options?.map((option: any) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );
              }

              if (config.type === 'daterange') {
                return (
                  <div key={key} className="space-y-2">
                    <Label>{config.label}</Label>
                    <DateRangePicker
                      value={filters[key]}
                      onChange={(value) => handleFilterChange(key, value)}
                    />
                  </div>
                );
              }

              return null;
            })}
          </div>

          <div className="flex gap-2">
            <Button onClick={applyFilters} size="sm">
              Apply Filters
            </Button>
            <Button onClick={clearFilters} variant="outline" size="sm">
              <X className="h-4 w-4 mr-2" />
              Clear All
            </Button>
            <Button onClick={() => refetch()} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-red-600 mb-2">Error Loading Report</h1>
            <p className="text-muted-foreground mb-4">
              Unable to load the report data. Please try again.
            </p>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold">{reportName}</h1>
          <p className="text-muted-foreground">{report?.description}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {renderFilterControls()}

        <Separator />

        <ReportTable
          data={reportData?.data || []}
          columns={getAvailableColumns()}
          reportName={reportName}
          appliedFilters={appliedFilters}
          loading={isLoading}
        />
      </div>
    </div>
  );
}

// Function to open report in new window
export const openReportWindow = (reportId: number, reportName: string) => {
  const windowFeatures = 'width=1400,height=800,scrollbars=yes,resizable=yes,status=yes,location=yes,toolbar=yes,menubar=yes';
  const reportWindow = window.open('', '_blank', windowFeatures);
  
  if (reportWindow) {
    reportWindow.document.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${reportName} - LeadNexus CRM</title>
        <link rel="stylesheet" href="/src/index.css">
        <style>
          body {
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          }
          #report-root {
            width: 100%;
            height: 100vh;
          }
        </style>
      </head>
      <body>
        <div id="report-root">
          <div style="display: flex; align-items: center; justify-content: center; height: 100vh;">
            <div style="text-align: center;">
              <div style="width: 40px; height: 40px; border: 4px solid #f3f3f3; border-top: 4px solid #3498db; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px;"></div>
              <p>Loading report...</p>
            </div>
          </div>
        </div>
        <style>
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
        <script type="module">
          import { createRoot } from 'react-dom/client';
          import { createElement } from 'react';
          import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
          import { ReportWindow } from '/src/components/reports/ReportWindow.tsx';

          const queryClient = new QueryClient();
          const root = createRoot(document.getElementById('report-root'));
          
          root.render(
            createElement(QueryClientProvider, { client: queryClient },
              createElement(ReportWindow, { 
                reportId: ${reportId}, 
                reportName: "${reportName}" 
              })
            )
          );
        </script>
      </body>
      </html>
    `);
    reportWindow.document.close();
  }
};