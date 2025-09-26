import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Package, Settings, Database, Grid3x3, DollarSign, Building, ArrowRight, Factory, Activity, Target, ChevronDown } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProductTypesManagement } from "@/components/master-data/ProductTypesManagement";
import { CurrencyManagement } from "@/components/master-data/CurrencyManagement";
import { AccountTypesManagement } from "@/components/master-data/AccountTypesManagement";
import { AccountStagesManagement } from "@/components/master-data/AccountStagesManagement";
import { IndustriesManagement } from "@/components/master-data/IndustriesManagement";
import { ActivityTypesManagement } from "@/components/master-data/ActivityTypesManagement";
import { LeadStagesManagement } from "@/components/master-data/LeadStagesManagement";

export default function MasterDataSetup() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("product-types");

  // Set active tab from URL parameter on component mount
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && ['product-types', 'currencies', 'account-types', 'account-stages', 'industries', 'activity-types', 'lead-stages'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  // Update URL when tab changes
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };

  const masterDataCategories = [
    {
      id: "product-types",
      label: "Product Types",
      icon: Package,
      description: "Manage product categories and classifications",
    },
    {
      id: "currencies",
      label: "Currencies",
      icon: DollarSign,
      description: "Configure supported currencies and symbols",
    },
    {
      id: "account-types",
      label: "Account Types",
      icon: Building,
      description: "Define types of accounts for categorization",
    },
    {
      id: "account-stages",
      label: "Account Stages",
      icon: ArrowRight,
      description: "Configure account lifecycle stages",
    },
    {
      id: "industries",
      label: "Industries",
      icon: Factory,
      description: "Manage industry classifications",
    },
    {
      id: "activity-types",
      label: "Activity Types",
      icon: Activity,
      description: "Define types of activities for tracking",
    },
    {
      id: "lead-stages",
      label: "Lead Stages",
      icon: Target,
      description: "Manage lead lifecycle stages for progression tracking",
    },
    {
      id: "business-units",
      label: "Business Units",
      icon: Grid3x3,
      description: "Configure organizational business units",
      disabled: true,
    },
    {
      id: "territories",
      label: "Territories",
      icon: Database,
      description: "Define sales territories and regions",
      disabled: true,
    },
    {
      id: "system-config",
      label: "System Configuration",
      icon: Settings,
      description: "Global system settings and preferences",
      disabled: true,
    },
  ];

  return (
    <AppLayout title="Master Data Setup">
      <div className="py-4 px-4 w-full max-w-full overflow-hidden">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-brand-blue mb-2">Master Data Setup</h1>
          <p className="text-gray-600 text-sm md:text-base">
            Configure and manage master data that will be used throughout the system. 
            These settings provide flexibility and customization options for your CRM.
          </p>
        </div>

        <Card className="w-full max-w-full overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-5 w-5" />
              Master Data Management
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-4 md:p-6 overflow-hidden">
            {/* Responsive navigation - dropdown on mobile/tablet, vertical tabs on desktop */}
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              <div className="flex flex-col xl:flex-row gap-3 xl:gap-6">
                
                {/* Mobile/Tablet Dropdown Navigation (hidden on xl and above) */}
                <div className="w-full xl:hidden">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="w-full justify-between h-12 px-4"
                      >
                        <div className="flex items-center gap-2">
                          {(() => {
                            const currentCategory = masterDataCategories.find(cat => cat.id === activeTab);
                            const Icon = currentCategory?.icon || Package;
                            return (
                              <>
                                <Icon className="h-4 w-4" />
                                <span className="font-medium">{currentCategory?.label || "Select Category"}</span>
                              </>
                            );
                          })()}
                        </div>
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-full min-w-[var(--radix-dropdown-menu-trigger-width)]">
                      {masterDataCategories.map((category) => {
                        const Icon = category.icon;
                        return (
                          <DropdownMenuItem
                            key={category.id}
                            onClick={() => !category.disabled && handleTabChange(category.id)}
                            disabled={category.disabled}
                            className="flex items-center gap-3 p-3 cursor-pointer"
                          >
                            <Icon className="h-4 w-4 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm">{category.label}</div>
                              <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                                {category.description}
                              </div>
                              {category.disabled && (
                                <div className="text-xs text-orange-600 mt-0.5 font-medium">
                                  Coming Soon
                                </div>
                              )}
                            </div>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Desktop Vertical Tab List (hidden below xl) */}
                <div className="hidden xl:block w-72 flex-shrink-0">
                  <TabsList className="grid w-full h-auto bg-gray-50/80 p-1 grid-cols-1 gap-1">
                    {masterDataCategories.map((category, index) => {
                      const Icon = category.icon;
                      return (
                        <div key={category.id}>
                          <TabsTrigger
                            value={category.id}
                            disabled={category.disabled}
                            className="flex items-start gap-3 p-3 h-auto data-[state=active]:bg-white data-[state=active]:shadow-sm justify-start text-left rounded-md w-full"
                          >
                            <Icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                            <div className="flex-1 min-w-0 text-left">
                              <div className="font-medium text-sm">{category.label}</div>
                              <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                                {category.description}
                              </div>
                              {category.disabled && (
                                <div className="text-xs text-orange-600 mt-1 font-medium">
                                  Coming Soon
                                </div>
                              )}
                            </div>
                          </TabsTrigger>
                          {/* Add separator line between tabs */}
                          {index < masterDataCategories.length - 1 && (
                            <div className="flex justify-center my-1">
                              <div className="w-16 h-px bg-gray-200"></div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </TabsList>
                </div>

                {/* Tab Content - Responsive container with proper overflow */}
                <div className="flex-1 min-w-0 overflow-x-auto">
                  <TabsContent value="product-types" className="m-0 min-w-0">
                    <ProductTypesManagement />
                  </TabsContent>

                  <TabsContent value="currencies" className="m-0 min-w-0">
                    <CurrencyManagement />
                  </TabsContent>

                  <TabsContent value="account-types" className="m-0 min-w-0">
                    <AccountTypesManagement />
                  </TabsContent>

                  <TabsContent value="account-stages" className="m-0 min-w-0">
                    <AccountStagesManagement />
                  </TabsContent>

                  <TabsContent value="industries" className="m-0 min-w-0">
                    <IndustriesManagement />
                  </TabsContent>

                  <TabsContent value="activity-types" className="m-0 min-w-0">
                    <ActivityTypesManagement />
                  </TabsContent>

                  <TabsContent value="lead-stages" className="m-0 min-w-0">
                    <LeadStagesManagement />
                  </TabsContent>
                  
                  <TabsContent value="business-units" className="m-0 min-w-0">
                    <div className="text-center py-8 lg:py-12">
                      <Grid3x3 className="h-10 w-10 lg:h-12 lg:w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Business Units Management</h3>
                      <p className="text-gray-500 text-sm lg:text-base">This feature is coming soon.</p>
                    </div>
                  </TabsContent>

                  <TabsContent value="territories" className="m-0 min-w-0">
                    <div className="text-center py-8 lg:py-12">
                      <Database className="h-10 w-10 lg:h-12 lg:w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Territory Management</h3>
                      <p className="text-gray-500 text-sm lg:text-base">This feature is coming soon.</p>
                    </div>
                  </TabsContent>

                  <TabsContent value="system-config" className="m-0 min-w-0">
                    <div className="text-center py-8 lg:py-12">
                      <Settings className="h-10 w-10 lg:h-12 lg:w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">System Configuration</h3>
                      <p className="text-gray-500 text-sm lg:text-base">This feature is coming soon.</p>
                    </div>
                  </TabsContent>
                </div>
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}