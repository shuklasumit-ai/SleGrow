import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Server, TestTube, CheckCircle, XCircle, AlertTriangle, Settings, Trash2 } from 'lucide-react';

interface EmailProvider {
  id: number;
  name: string;
  type: string;
  isActive: boolean;
  configuration: any;
  defaultAccount?: string;
  testStatus: 'pending' | 'success' | 'failed';
  testResults?: any;
  createdAt: string;
}

interface ProviderConfig {
  type: string;
  name: string;
  requiresOAuth: boolean;
  setupGuide: {
    title: string;
    steps: string[];
    fields: Array<{
      name: string;
      label: string;
      type: string;
      required: boolean;
    }>;
  };
}

export function EmailProviderSetup() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedProviderType, setSelectedProviderType] = useState<string>('');
  const [formData, setFormData] = useState<Record<string, any>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: providers = [], isLoading } = useQuery<EmailProvider[]>({
    queryKey: ['/api/email-providers'],
  });

  const { data: providerConfigs = [], isLoading: configsLoading, error: configsError } = useQuery<ProviderConfig[]>({
    queryKey: ['/api/email-providers/configs'],
    refetchOnWindowFocus: false,
  });

  // Debug logging
  console.log('Provider configs query state:', { providerConfigs, configsLoading, configsError });

  const addProviderMutation = useMutation({
    mutationFn: async (providerData: any) => {
      const response = await fetch('/api/email-providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(providerData),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add provider');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-providers'] });
      setIsAddDialogOpen(false);
      setSelectedProviderType('');
      setFormData({});
      toast({
        title: 'Provider Added',
        description: 'Email provider has been configured successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const testProviderMutation = useMutation({
    mutationFn: async (providerId: number) => {
      const response = await fetch(`/api/email-providers/${providerId}/test`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to test provider');
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-providers'] });
      toast({
        title: data.success ? 'Test Successful' : 'Test Failed',
        description: data.message,
        variant: data.success ? 'default' : 'destructive',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to test email provider',
        variant: 'destructive',
      });
    },
  });

  const selectedConfig = providerConfigs.find(config => config.type === selectedProviderType);

  const handleProviderTypeChange = (type: string) => {
    setSelectedProviderType(type);
    setFormData({});
  };

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldName]: value
    }));
  };

  const handleAddProvider = () => {
    if (!selectedConfig) {
      toast({
        title: 'Error',
        description: 'Please select a provider type',
        variant: 'destructive',
      });
      return;
    }

    // Validate required fields
    const missingFields = selectedConfig.setupGuide.fields
      .filter(field => field.required && !formData[field.name])
      .map(field => field.label);

    if (missingFields.length > 0) {
      toast({
        title: 'Error',
        description: `Please fill in required fields: ${missingFields.join(', ')}`,
        variant: 'destructive',
      });
      return;
    }

    const providerData = {
      name: formData.name || `${selectedConfig.name} Provider`,
      type: selectedProviderType,
      configuration: formData,
    };

    addProviderMutation.mutate(providerData);
  };

  const getStatusBadge = (provider: EmailProvider) => {
    switch (provider.testStatus) {
      case 'success':
        return <Badge variant="default" className="bg-green-100 text-green-800">Connected</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="secondary">Not Tested</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Server className="w-5 h-5" />
                Email Providers
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Configure email providers for sending emails from your verified domains.
              </p>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Provider
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Email Provider</DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                  {/* Provider Type Selection */}
                  <div>
                    <Label>Provider Type</Label>
                    <Select value={selectedProviderType} onValueChange={handleProviderTypeChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an email provider..." />
                      </SelectTrigger>
                      <SelectContent>
                        {providerConfigs.map((config) => (
                          <SelectItem key={config.type} value={config.type}>
                            {config.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Setup Guide */}
                  {selectedConfig && (
                    <div className="space-y-4">
                      <Alert>
                        <Settings className="h-4 w-4" />
                        <AlertDescription>
                          <div className="space-y-2">
                            <p className="font-medium">{selectedConfig.setupGuide.title}</p>
                            <ol className="list-decimal list-inside space-y-1 text-sm">
                              {selectedConfig.setupGuide.steps.map((step, index) => (
                                <li key={index}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        </AlertDescription>
                      </Alert>

                      {/* Provider Name */}
                      <div>
                        <Label>Provider Name</Label>
                        <Input
                          placeholder={`My ${selectedConfig.name}`}
                          value={formData.name || ''}
                          onChange={(e) => handleFieldChange('name', e.target.value)}
                        />
                      </div>

                      {/* Dynamic Configuration Fields */}
                      {selectedConfig.setupGuide.fields && selectedConfig.setupGuide.fields.map((field) => (
                        <div key={field.name}>
                          <Label>
                            {field.label}
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                          </Label>
                          {field.type === 'checkbox' ? (
                            <div className="flex items-center space-x-2 mt-2">
                              <Checkbox
                                checked={formData[field.name] || false}
                                onCheckedChange={(checked) => handleFieldChange(field.name, checked)}
                              />
                              <span className="text-sm">{field.label}</span>
                            </div>
                          ) : field.type === 'number' ? (
                            <Input
                              type="number"
                              placeholder={field.name === 'port' ? '587' : ''}
                              value={formData[field.name] || ''}
                              onChange={(e) => handleFieldChange(field.name, e.target.value)}
                            />
                          ) : (
                            <Input
                              type={field.type}
                              placeholder={field.name === 'user' ? 'your-email@domain.com' : ''}
                              value={formData[field.name] || ''}
                              onChange={(e) => handleFieldChange(field.name, e.target.value)}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddProvider} 
                      disabled={addProviderMutation.isPending || !selectedProviderType}
                    >
                      {addProviderMutation.isPending ? 'Adding...' : 'Add Provider'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading providers...</div>
          ) : providers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No email providers configured yet. Add your first provider to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Test Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.map((provider) => (
                  <TableRow key={provider.id}>
                    <TableCell className="font-medium">{provider.name}</TableCell>
                    <TableCell>
                      {providerConfigs.find(c => c.type === provider.type)?.name || provider.type}
                    </TableCell>
                    <TableCell>
                      <Badge variant={provider.isActive ? 'default' : 'secondary'}>
                        {provider.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(provider.testStatus)}
                        {getStatusBadge(provider)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(provider.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => testProviderMutation.mutate(provider.id)}
                          disabled={testProviderMutation.isPending}
                        >
                          <TestTube className="w-4 h-4 mr-1" />
                          Test
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}