import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { Edit, Trash2, TestTube, Plus, Eye, Settings, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface EmailProvider {
  id: number;
  name: string;
  type: string;
  isActive: boolean;
  configuration: any;
  testStatus: 'pending' | 'success' | 'failed';
  testResults?: any;
  createdAt: string;
  updatedAt: string;
}

interface EmailProviderConfig {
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

export default function EmailProviderManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedProvider, setSelectedProvider] = useState<EmailProvider | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [editFormData, setEditFormData] = useState<any>({});

  // Fetch email providers
  const { data: providers = [], isLoading } = useQuery({
    queryKey: ['/api/email-providers'],
  });

  // Fetch provider configurations
  const { data: providerConfigs = [] } = useQuery<EmailProviderConfig[]>({
    queryKey: ['/api/email-providers/configs'],
  });

  // Update provider mutation
  const updateProviderMutation = useMutation({
    mutationFn: async (data: { id: number; updates: any }) => {
      const response = await fetch(`/api/email-providers/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) throw new Error('Failed to update provider');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-providers'] });
      setIsEditDialogOpen(false);
      setSelectedProvider(null);
      toast({
        title: 'Provider Updated',
        description: 'Email provider has been updated successfully.',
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

  // Delete provider mutation
  const deleteProviderMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/email-providers/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete provider');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-providers'] });
      toast({
        title: 'Provider Deleted',
        description: 'Email provider has been deleted successfully.',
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

  // Test provider mutation
  const testProviderMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/email-providers/${id}/test`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to test provider');
      return response.json();
    },
    onSuccess: (result, id) => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-providers'] });
      toast({
        title: result.success ? 'Test Successful' : 'Test Failed',
        description: result.message,
        variant: result.success ? 'default' : 'destructive',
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

  const handleEdit = (provider: EmailProvider) => {
    setSelectedProvider(provider);
    setEditFormData({
      name: provider.name,
      isActive: provider.isActive,
      configuration: provider.configuration,
    });
    setIsEditDialogOpen(true);
  };

  const handleView = (provider: EmailProvider) => {
    setSelectedProvider(provider);
    setIsViewDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!selectedProvider) return;

    updateProviderMutation.mutate({
      id: selectedProvider.id,
      updates: editFormData,
    });
  };

  const handleDelete = (id: number) => {
    deleteProviderMutation.mutate(id);
  };

  const handleTest = (id: number) => {
    testProviderMutation.mutate(id);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'bg-green-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-yellow-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-4 w-4" />;
      case 'failed': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getProviderConfig = (type: string) => {
    return providerConfigs.find(config => config.type === type);
  };

  if (isLoading) {
    return <div className="p-6">Loading email providers...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Email Providers</h3>
          <p className="text-sm text-muted-foreground">
            Manage email providers for sending notifications and communications
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {providers.map((provider: EmailProvider) => (
          <Card key={provider.id} className="relative">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="flex items-center gap-2">
                    {provider.name}
                    <Badge variant={provider.isActive ? 'default' : 'secondary'}>
                      {provider.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(provider.testStatus)}`} />
                    {getStatusIcon(provider.testStatus)}
                    <span className="text-sm text-muted-foreground capitalize">
                      {provider.testStatus}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleView(provider)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(provider)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTest(provider.id)}
                    disabled={testProviderMutation.isPending}
                  >
                    <TestTube className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Email Provider</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{provider.name}"? This action cannot be undone.
                          Make sure to delete all associated email accounts first.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(provider.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-muted-foreground">Type:</span>
                  <Badge variant="outline">{provider.type}</Badge>
                </div>
                <div className="text-sm">
                  <span className="text-muted-foreground">Created:</span>{' '}
                  {new Date(provider.createdAt).toLocaleDateString()}
                </div>
                {provider.testResults && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Last Test:</span>{' '}
                    <span className={provider.testResults.success ? 'text-green-600' : 'text-red-600'}>
                      {provider.testResults.message}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {providers.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">No email providers configured yet.</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Provider Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Email Provider</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Provider Name</Label>
              <Input
                id="name"
                value={editFormData.name || ''}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="active"
                checked={editFormData.isActive || false}
                onCheckedChange={(checked) => setEditFormData({ ...editFormData, isActive: checked })}
              />
              <Label htmlFor="active">Active</Label>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleUpdate} disabled={updateProviderMutation.isPending}>
                Update Provider
              </Button>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Provider Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProvider?.name} - Details</DialogTitle>
          </DialogHeader>
          {selectedProvider && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Provider Name</Label>
                  <p className="font-medium">{selectedProvider.name}</p>
                </div>
                <div>
                  <Label>Type</Label>
                  <Badge>{selectedProvider.type}</Badge>
                </div>
                <div>
                  <Label>Status</Label>
                  <Badge variant={selectedProvider.isActive ? 'default' : 'secondary'}>
                    {selectedProvider.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div>
                  <Label>Test Status</Label>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(selectedProvider.testStatus)}
                    <span className="capitalize">{selectedProvider.testStatus}</span>
                  </div>
                </div>
              </div>
              <Separator />
              <div>
                <Label>Configuration</Label>
                <div className="mt-2 p-3 bg-muted rounded text-sm">
                  <p className="text-muted-foreground">
                    🔒 Configuration details are encrypted and hidden for security purposes.
                    Contains provider-specific settings and credentials.
                  </p>
                </div>
              </div>
              {selectedProvider.testResults && (
                <>
                  <Separator />
                  <div>
                    <Label>Test Results</Label>
                    <div className="mt-2 p-3 bg-muted rounded text-sm max-h-40 overflow-y-auto">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Status:</span>
                          <Badge variant={selectedProvider.testResults.success ? 'default' : 'destructive'}>
                            {selectedProvider.testResults.success ? 'Success' : 'Failed'}
                          </Badge>
                        </div>
                        <div>
                          <span className="font-medium">Message:</span>
                          <p className="mt-1 text-muted-foreground">{selectedProvider.testResults.message}</p>
                        </div>
                        {selectedProvider.testResults.details && (
                          <div>
                            <span className="font-medium">Details:</span>
                            <div className="mt-1 text-xs text-muted-foreground bg-background p-2 rounded border">
                              {typeof selectedProvider.testResults.details === 'string' 
                                ? selectedProvider.testResults.details 
                                : JSON.stringify(selectedProvider.testResults.details, null, 2)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}