import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useReportPermissions } from '@/hooks/useReportPermissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  BarChart3,
  TrendingUp,
  Users,
  Receipt,
  Package,
  Mail,
  Calendar,
  CheckSquare,
  GitBranch,
  DollarSign,
  Heart,
  Eye,
  RefreshCw,
  ArrowLeft,
  Home
} from 'lucide-react';
import type { ReportCategory, Report } from '@shared/schema';
import { LeadSourceAnalysisReport } from '@/components/reports/LeadSourceAnalysisReport';
import { LeadPipelineStatusReport } from '@/components/reports/LeadPipelineStatusReport';
import { LeadPerformanceByRepReport } from '@/components/reports/LeadPerformanceByRepReport';
import { LeadConversionFunnelReport } from '@/components/reports/LeadConversionFunnelReport';
import { QuoteConversionReport } from '@/components/reports/QuoteConversionReport';
import { QuoteValueDistributionReport } from '@/components/reports/QuoteValueDistributionReport';
import { ProductPerformanceReport } from '@/components/reports/ProductPerformanceReport';
import { ProductInventoryStatusReport } from '@/components/reports/ProductInventoryStatusReport';
import { EmailCampaignPerformanceReport } from '@/components/reports/EmailCampaignPerformanceReport';
import { MeetingCompletionReport } from '@/components/reports/MeetingCompletionReport';
import { TaskCompletionAnalysisReport } from '@/components/reports/TaskCompletionAnalysisReport';
import { LeadResponseTimeAnalysisReport } from '@/components/reports/LeadResponseTimeAnalysisReport';
import { LeadQualityScoreReport } from '@/components/reports/LeadQualityScoreReport';
import { MonthlySalesTargetReport } from '@/components/reports/MonthlySalesTargetReport';
import { WinLossRatioAnalysisReport } from '@/components/reports/WinLossRatioAnalysisReport';
import { SalesVelocityByStageReport } from '@/components/reports/SalesVelocityByStageReport';
import { PipelineHealthScoreReport } from '@/components/reports/PipelineHealthScoreReport';
import { RevenueForecastVsActualReport } from '@/components/reports/RevenueForecastVsActualReport';
import { RevenueByLeadSourceReport } from '@/components/reports/RevenueByLeadSourceReport';
import { CustomerAcquisitionCostReport } from '@/components/reports/CustomerAcquisitionCostReport';
import { CustomerLifetimeValueReport } from '@/components/reports/CustomerLifetimeValueReport';
import { LeadListReport } from '@/components/reports/LeadListReport';
import DiscountReports from '@/pages/DiscountReports';

const iconMap: Record<string, any> = {
  Users,
  Receipt,
  Package,
  Mail,
  Calendar,
  CheckSquare,
  TrendingUp,
  GitBranch,
  DollarSign,
  UserHeart: Heart,
  BarChart3
};

export default function Reports() {
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  
  // RBAC permissions for reports
  const { filterAccessibleReports, canAccessReport, isLoading: permissionsLoading } = useReportPermissions();

  // Fetch categories
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/reports/categories'],
  });

  // Fetch reports
  const { data: reports = [], isLoading: reportsLoading, refetch } = useQuery({
    queryKey: ['/api/reports'],
    queryFn: async () => {
      const response = await fetch('/api/reports?public_only=true');
      return response.json();
    }
  });

  // Set default selected category when categories load
  React.useEffect(() => {
    if (categories.length > 0 && selectedCategory === null) {
      setSelectedCategory(categories[0].id);
    }
  }, [categories, selectedCategory]);

  const handleViewReport = (report: Report) => {
    // Double-check permission before viewing
    if (canAccessReport(report.id)) {
      setSelectedReport(report);
    } else {
      // Show access denied message
      alert('You do not have permission to access this report.');
    }
  };

  const handleBackToReports = () => {
    setSelectedReport(null);
  };

  const renderReportComponent = (reportId: number) => {
    switch (reportId) {
      case 1:
        return <LeadSourceAnalysisReport />;
      case 2:
        return <LeadPipelineStatusReport />;
      case 3:
        return <LeadPerformanceByRepReport />;
      case 4:
        return <LeadConversionFunnelReport />;
      case 5:
        return <QuoteConversionReport />;
      case 6:
        return <QuoteValueDistributionReport />;
      case 7:
        return <ProductPerformanceReport />;
      case 8:
        return <ProductInventoryStatusReport />;
      case 9:
        return <EmailCampaignPerformanceReport />;
      case 10:
        return <MeetingCompletionReport />;
      case 11:
        return <TaskCompletionAnalysisReport />;
      case 12:
        return <LeadResponseTimeAnalysisReport />;
      case 13:
        return <LeadQualityScoreReport />;
      case 14:
        return <MonthlySalesTargetReport />;
      case 15:
        return <WinLossRatioAnalysisReport />;
      case 16:
        return <SalesVelocityByStageReport />;
      case 17:
        return <PipelineHealthScoreReport />;
      case 18:
        return <RevenueForecastVsActualReport />;
      case 19:
        return <RevenueByLeadSourceReport />;
      case 20:
        return <CustomerAcquisitionCostReport />;
      case 21:
        return <CustomerLifetimeValueReport />;
      case 22:
        return <DiscountReports />;
      case 23:
        return <LeadListReport />;
      default:
        return <div className="text-center py-12 text-red-500">Report component not found for ID: {reportId}</div>;
    }
  };

  const getSelectedCategoryReports = () => {
    if (!selectedCategory) return [];
    const categoryReports = reports.filter((report: Report) => report.categoryId === selectedCategory);
    // Filter reports based on user's permissions
    return filterAccessibleReports(categoryReports);
  };

  const getSelectedCategoryInfo = () => {
    if (!selectedCategory) return null;
    return categories.find((cat: ReportCategory) => cat.id === selectedCategory);
  };

  // If a report is selected, show the report viewer
  if (selectedReport) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                onClick={() => setSelectedReport(null)}
                className="bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-700 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Reports
              </Button>
              <div>
                <h1 className="text-xl font-semibold">{selectedReport.name}</h1>
                <p className="text-sm text-gray-600">{selectedReport.description}</p>
              </div>
            </div>
            <Link to="/dashboard" className="text-sm text-blue-600 hover:text-blue-800">
              <Home className="h-4 w-4 mr-1 inline" />
              Main Application
            </Link>
          </div>
        </div>
        <div className="p-6">
          {renderReportComponent(selectedReport.id)}
        </div>
      </div>
    );
  }

  const selectedCategoryInfo = getSelectedCategoryInfo();
  const categoryReports = getSelectedCategoryReports();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-[#1f3256] border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-[#2a4c75]">
          <Link 
            to="/dashboard" 
            className="flex items-center text-sm hover:text-gray-200 mb-3 text-[#ffffff] font-bold"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Main Application
          </Link>
          <div className="border-b border-white/20 mb-4"></div>
          <div className="mt-2">
            <h1 className="text-lg font-semibold text-white">Reports Center</h1>
            <p className="text-xs text-gray-300 mt-1">
              Analytics and reporting dashboard
            </p>
          </div>
        </div>

        {/* Categories */}
        <div className="flex-1 overflow-y-auto">
          {categoriesLoading ? (
            <div className="p-4">
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-8 bg-[#2a4c75] rounded animate-pulse" />
                ))}
              </div>
            </div>
          ) : (
            <nav className="p-2 space-y-1">
              {categories.map((category: ReportCategory) => {
                const IconComponent = iconMap[category.icon] || BarChart3;
                const isActive = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={cn(
                      'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                      isActive
                        ? 'bg-[#2a4c75] text-white border-r-2 border-white'
                        : 'text-gray-300 hover:bg-[#2a4c75] hover:text-white'
                    )}
                  >
                    <IconComponent className={cn('h-4 w-4 mr-3', isActive ? 'text-white' : 'text-gray-400')} />
                    {category.name}
                    <Badge 
                      variant={isActive ? 'default' : 'secondary'} 
                      className="ml-auto text-xs"
                    >
                      {reports.filter((r: Report) => r.categoryId === category.id).length}
                    </Badge>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="p-4 border-t border-[#2a4c75]">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="w-full bg-transparent border-white text-white hover:bg-white hover:text-[#1f3256]">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Reports
          </Button>
        </div>
      </div>
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {selectedCategoryInfo && (
          <>
            <div className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                    {React.createElement(iconMap[selectedCategoryInfo.icon] || BarChart3, {
                      className: "h-5 w-5 text-blue-600"
                    })}
                  </div>
                  <div>
                    <h1 className="text-xl font-semibold text-gray-900">{selectedCategoryInfo.name}</h1>
                    <p className="text-sm text-gray-600">{selectedCategoryInfo.description}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6">
              {categoryReports.length > 0 ? (
                <div className="grid gap-6 grid-cols-2">
                  {categoryReports.map((report: Report) => (
                    <Card key={report.id} className="hover:shadow-md transition-all duration-200 group">
                      <CardHeader className="pb-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <CardTitle 
                              className="text-lg group-hover:text-blue-600 transition-colors cursor-pointer"
                              onClick={() => setSelectedReport(report)}
                            >
                              {report.name}
                            </CardTitle>
                            <Badge 
                              variant={report.reportType === 'system' ? 'default' : 'secondary'} 
                              className="mt-2"
                            >
                              {report.reportType}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedReport(report)}
                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                        <CardDescription className="text-sm leading-relaxed">
                          {report.description}
                        </CardDescription>
                      </CardHeader>

                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  {React.createElement(iconMap[selectedCategoryInfo.icon] || BarChart3, {
                    className: "h-16 w-16 text-gray-300 mx-auto mb-4"
                  })}
                  <h3 className="text-lg font-semibold text-gray-500 mb-2">
                    No Reports Available
                  </h3>
                  <p className="text-sm text-gray-500 max-w-md mx-auto">
                    No reports are currently available in this category. Reports may be added soon.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}