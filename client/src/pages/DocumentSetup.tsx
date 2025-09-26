import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Cloud, 
  FolderTree, 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  RefreshCw,
  Plus,
  ExternalLink,
  Shield,
  Folder,
  Zap
} from "lucide-react";
import { CloudStorageConfiguration } from "./components/CloudStorageConfiguration";
import { DocumentTaxonomyManagement } from "./components/DocumentTaxonomyManagement";
import { UploadSettingsConfiguration } from "@/components/documents/UploadSettingsConfiguration";

export default function DocumentSetup() {
  const [activeTab, setActiveTab] = useState("providers");
  const [storageConfigs, setStorageConfigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStorageConfigurations();
  }, []);

  const fetchStorageConfigurations = async () => {
    try {
      const response = await fetch('/api/document-management/cloud-storage-configurations');
      if (response.ok) {
        const data = await response.json();
        setStorageConfigs(data);
      }
    } catch (error) {
      console.error('Error fetching storage configurations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getConnectionStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Connected</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      case 'testing':
        return <Badge className="bg-yellow-100 text-yellow-800"><RefreshCw className="h-3 w-3 mr-1 animate-spin" />Testing</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800"><AlertTriangle className="h-3 w-3 mr-1" />Not Tested</Badge>;
    }
  };

  return (
    <AppLayout title="Document Setup">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Document Setup</h1>
            <p className="text-muted-foreground">
              Configure cloud storage providers, organize your document taxonomy, and manage upload settings
            </p>
          </div>
        </div>

        {/* Setup Status Alert */}
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription>
            Complete cloud storage setup and document taxonomy configuration to enable full document management capabilities.
            <Button variant="link" className="p-0 h-auto font-normal ml-1">
              <ExternalLink className="h-3 w-3 mr-1" />
              View Setup Guide
            </Button>
          </AlertDescription>
        </Alert>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Cloud className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Storage Providers</p>
                  <p className="text-2xl font-bold">{storageConfigs.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Connected</p>
                  <p className="text-2xl font-bold">
                    {storageConfigs.filter(config => config.connectionStatus === 'connected').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <FolderTree className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Taxonomy Setup</p>
                  <p className="text-2xl font-bold">Ready</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Setup Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="providers">Cloud Storage Providers</TabsTrigger>
            <TabsTrigger value="taxonomy">Document Taxonomy</TabsTrigger>
            <TabsTrigger value="upload-settings">Upload Settings</TabsTrigger>
          </TabsList>

          {/* Cloud Storage Providers Tab */}
          <TabsContent value="providers" className="space-y-6">
            {loading ? (
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-center">
                    <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                    <span>Loading storage configurations...</span>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Provider Status Overview */}
                <div className="grid gap-4 md:grid-cols-3">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Providers</CardTitle>
                      <Cloud className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{storageConfigs.length}</div>
                      <p className="text-xs text-muted-foreground">
                        Cloud storage providers configured
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Active Connections</CardTitle>
                      <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {storageConfigs.filter(config => config.connectionStatus === 'connected').length}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Successfully connected providers
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Primary Storage</CardTitle>
                      <Settings className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {storageConfigs.find(config => config.isPrimary)?.providerDisplayName || 'None'}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Default storage provider
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Cloud Storage Configuration Component */}
                <CloudStorageConfiguration />
              </>
            )}
          </TabsContent>

          {/* Document Taxonomy Tab */}
          <TabsContent value="taxonomy" className="space-y-6">
            <DocumentTaxonomyManagement />
          </TabsContent>

          {/* Upload Settings Tab */}
          <TabsContent value="upload-settings" className="space-y-6">
            <UploadSettingsConfiguration />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}