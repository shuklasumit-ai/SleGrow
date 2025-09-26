import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Layers } from "lucide-react";
import { SystemPhaseConfiguration } from "@/components/lead-progression/SystemPhaseConfiguration";
import { PhaseManagement } from "@/components/lead-progression/PhaseManagement";
import { AppLayout } from "@/components/layout/AppLayout";

export default function LeadPhaseSettings() {
  const location = useLocation();
  
  // Handle URL parameters for tab navigation
  const getTabFromUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    return tab === 'phase-management' ? 'phases' : (tab === 'system-config' ? 'system-config' : 'system-config');
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  // Update tab when URL changes
  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location]);

  // Listen for navigation events from SystemPhaseConfiguration and handle URL parameter changes
  useEffect(() => {
    const handleNavigateToPhases = () => {
      setActiveTab("phases");
      // Scroll to Custom Phases section after a short delay to ensure tab is rendered
      setTimeout(() => {
        const customPhasesSection = document.getElementById('custom-phases-section');
        if (customPhasesSection) {
          customPhasesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 200);
    };

    // Listen for URL parameter changes (when navigating with tab parameter)
    const handlePopState = () => {
      setActiveTab(getInitialTab());
    };

    window.addEventListener('navigate-to-phases-tab', handleNavigateToPhases);
    window.addEventListener('popstate', handlePopState);
    
    return () => {
      window.removeEventListener('navigate-to-phases-tab', handleNavigateToPhases);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  return (
    <AppLayout title="Lead Phase Settings">
      <div className="container mx-auto py-6 space-y-6">
        {/* Page Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Lead Phase Settings</h1>
          <p className="text-muted-foreground">
            Configure how phases are used system-wide and manage phase definitions for lead progression tracking.
          </p>
        </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="system-config" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            System Config
          </TabsTrigger>
          <TabsTrigger value="phases" className="flex items-center gap-2">
            <Layers className="h-4 w-4" />
            Phase Management
          </TabsTrigger>
        </TabsList>

        {/* System Configuration Tab */}
        <TabsContent value="system-config" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                System Phase Configuration
              </CardTitle>
              <CardDescription>
                Choose how phases are used across the entire system. This setting affects all lead progression workflows.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SystemPhaseConfiguration />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Phase Management Tab */}
        <TabsContent value="phases" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Phase Management
              </CardTitle>
              <CardDescription>
                Create and manage custom phases for lead progression. These phases will be available in lead progression workflows.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PhaseManagement />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      </div>
    </AppLayout>
  );
}