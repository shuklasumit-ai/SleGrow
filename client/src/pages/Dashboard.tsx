import { lazy, Suspense, useState } from "react";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdvancedFind } from "@/components/common/AdvancedFind";
import { 
  TrendingUp, 
  Plus, 
  MessageSquare, 
  Search,
  BarChart3,
  Users,
  DollarSign,
  Target,
  Zap
} from "lucide-react";
import { useAppSelector } from "../hooks/redux-hooks";

// Lazy load the main dashboard
const LazyDashboard = lazy(() => import("@/components/dashboard/LazyDashboard"));

// Full page loading skeleton
function DashboardSkeleton() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-72" />
          </div>
        </div>

        {/* Stats cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-24 mb-2" />
                <Skeleton className="h-3 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [showAdvancedFind, setShowAdvancedFind] = useState(false);
  const { userInfo } = useAppSelector((state: any) => state.auth);
  const userName = userInfo?.firstName || "User";
  const currentTime = new Date().getHours();
  const greeting = currentTime < 12 ? "Good morning" : currentTime < 18 ? "Good afternoon" : "Good evening";

  const handleCreateLead = () => {
    setLocation('/leads/new');
  };

  const handleViewInbox = () => {
    setLocation('/email-inbox');
  };

  const handleGlobalSearch = () => {
    setShowAdvancedFind(true);
  };

  const handleAdvancedFindClose = () => {
    setShowAdvancedFind(false);
  };

  const handleAdvancedFindSearch = (entityType: string, groups: any[]) => {
    // Close the dialog and navigate to the appropriate results page
    setShowAdvancedFind(false);
    // The AdvancedFind component handles the search and navigation internally
  };

  const handleViewReports = () => {
    setLocation('/reports');
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Enterprise Hero Section */}
        <div className="relative overflow-hidden rounded-3xl gradient-hero text-white">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative px-8 py-12 md:py-16">
            <div className="max-w-4xl">
              <div className="flex items-center gap-2 mb-4">
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  <Zap className="h-3 w-3 mr-1" />
                  Live Dashboard
                </Badge>
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  Real-time Data
                </Badge>
              </div>
              
              <h1 className="hero-title text-white mb-4">
                {greeting}, {userName}!
              </h1>
              
              <p className="hero-subtitle text-white/90 mb-8 max-w-2xl">
                Welcome back to your LeadNexus CRM. Your business intelligence at a glance – track performance, manage leads, and drive growth.
              </p>
              
              {/* Quick Action Bar */}
              <div className="flex flex-wrap gap-4">
                <Button onClick={handleCreateLead} className="bg-white text-gray-900 hover:bg-gray-100" data-testid="button-create-lead">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Lead
                </Button>
                <Button onClick={handleViewInbox} className="bg-white text-gray-900 hover:bg-gray-100" data-testid="button-view-inbox">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  View Inbox
                </Button>
                <Button onClick={handleGlobalSearch} className="bg-white text-gray-900 hover:bg-gray-100" data-testid="button-search">
                  <Search className="h-4 w-4 mr-2" />
                  Global Search
                </Button>
              </div>
            </div>
            
            {/* Hero Stats Overlay */}
            <div className="absolute top-8 right-8 hidden lg:block">
              <div className="bg-white/95 backdrop-blur-md border-2 border-blue-200 rounded-xl shadow-2xl p-6 text-gray-900 w-72">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Today's Overview</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Active Leads</span>
                    <span className="font-semibold text-gray-900">247</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Revenue MTD</span>
                    <span className="font-semibold text-gray-900">$125.8K</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Conversion</span>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="h-3 w-3 text-blue-500" />
                      <span className="font-semibold text-gray-900">24.5%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics Section Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="section-title">Business Analytics</h2>
            <p className="text-muted-foreground text-sm">
              Key performance indicators and insights for your business growth
            </p>
          </div>
          <Button onClick={handleViewReports} variant="outline" size="sm" data-testid="button-view-reports">
            <BarChart3 className="h-4 w-4 mr-2" />
            View Reports
          </Button>
        </div>

        {/* Main Dashboard Content */}
        <Suspense fallback={<div className="space-y-6">
          {/* Stats cards skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="animate-pulse elevated-card">
                <CardHeader className="pb-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-24 mb-2" />
                  <Skeleton className="h-3 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          
          {/* Charts skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(2)].map((_, i) => (
              <Card key={i} className="animate-pulse elevated-card">
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-64 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>}>
          <div className="space-y-8">
            <LazyDashboard />
          </div>
        </Suspense>
      </div>
      
      {/* Advanced Find Dialog */}
      <AdvancedFind 
        isOpen={showAdvancedFind} 
        onClose={handleAdvancedFindClose}
        onSearch={handleAdvancedFindSearch}
      />
    </AppLayout>
  );
}
