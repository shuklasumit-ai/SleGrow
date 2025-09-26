import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { Edit, Trash2, Plus, Eye, Mail, Calendar, Settings, Send, TestTube } from 'lucide-react';
import { DialogTrigger } from '@/components/ui/dialog';

interface EmailAccount {
  id: number;
  email: string;
  fromName?: string;
  domainId: number;
  providerId: number;
  isDefault: boolean;
  isActive: boolean;
  credentials: any;
  lastUsed?: string;
  createdAt: string;
}

interface EmailProvider {
  id: number;
  name: string;
  type: string;
  isActive: boolean;
}

interface Domain {
  id: number;
  domain: string;
  isActive: boolean;
  isVerified: boolean;
}

export default function EmailAccountManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedAccount, setSelectedAccount] = useState<EmailAccount | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [testEmailData, setTestEmailData] = useState({ to: '', accountId: null });
  const [editFormData, setEditFormData] = useState<any>({});
  const [addFormData, setAddFormData] = useState<any>({
    email: '',
    fromName: '',
    domainId: '',
    providerId: '',
    isDefault: false,
    isActive: true,
    credentials: {}
  });

  // Fetch email accounts
  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['/api/email-accounts'],
  });

  // Fetch email providers
  const { data: providers = [] } = useQuery<EmailProvider[]>({
    queryKey: ['/api/email-providers'],
  });

  // Fetch domains
  const { data: domains = [] } = useQuery<Domain[]>({
    queryKey: ['/api/domains'],
  });

  // Filter domains for account creation - allow partially verified domains
  const availableDomains = domains.filter(domain => domain.isActive);
  
  // Get provider-specific guidance
  const getProviderGuidance = (providerId: string) => {
    const provider = providers.find(p => p.id === parseInt(providerId));
    if (!provider) return { title: 'Credentials', instructions: 'Enter your credentials below.', link: null, linkText: null };
    
    switch (provider.type) {
      case 'gmail':
      case 'google_workspace':
        return {
          title: 'Gmail / Google Workspace Credentials',
          instructions: 'Use App Passwords instead of your regular password for better security.',
          link: 'https://myaccount.google.com/apppasswords',
          linkText: 'Generate App Password'
        };
      case 'office365':
        return {
          title: 'Office 365 Credentials',
          instructions: 'Use your Office 365 email password. If 2FA is enabled, you may need to use an App Password.',
          link: 'https://account.microsoft.com/security/app-passwords',
          linkText: 'Manage App Passwords'
        };
      case 'zoho':
        return {
          title: 'Zoho Mail Credentials',
          instructions: 'Use your Zoho Mail password. For enhanced security, enable 2FA and use App Passwords.',
          link: 'https://accounts.zoho.com/home#security/apppasswords',
          linkText: 'Create App Password'
        };
      case 'outlook':
        return {
          title: 'Outlook.com Credentials',
          instructions: 'Use your Outlook.com password. If 2FA is enabled, create an App Password.',
          link: 'https://account.live.com/proofs/AppPassword',
          linkText: 'Generate App Password'
        };
      default:
        return {
          title: 'Email Credentials',
          instructions: 'Enter your email password or authentication credentials.',
          link: null,
          linkText: null
        };
    }
  };

  // Create account mutation
  const createAccountMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/email-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create account');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-accounts'] });
      setIsAddDialogOpen(false);
      setAddFormData({
        email: '',
        fromName: '',
        domainId: '',
        providerId: '',
        isDefault: false,
        isActive: true,
        credentials: {}
      });
      toast({
        title: "Success",
        description: "Email account created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create email account",
        variant: "destructive",
      });
    },
  });

  // Update account mutation
  const updateAccountMutation = useMutation({
    mutationFn: async (data: { id: number; updates: any }) => {
      const response = await fetch(`/api/email-accounts/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) throw new Error('Failed to update account');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-accounts'] });
      setIsEditDialogOpen(false);
      setSelectedAccount(null);
      toast({
        title: 'Account Updated',
        description: 'Email account has been updated successfully.',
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

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/email-accounts/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete account');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-accounts'] });
      toast({
        title: 'Account Deleted',
        description: 'Email account has been deleted successfully.',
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

  // Test email mutation
  const testEmailMutation = useMutation({
    mutationFn: async (data: { accountId: number; to: string }) => {
      const response = await fetch(`/api/email-accounts/${data.accountId}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: data.to }),
      });
      if (!response.ok) throw new Error('Failed to send test email');
      return response.json();
    },
    onSuccess: () => {
      setIsTestDialogOpen(false);
      setTestEmailData({ to: '', accountId: null });
      toast({
        title: "Success",
        description: "Test email sent successfully! Check your inbox.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send test email",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (account: EmailAccount) => {
    setSelectedAccount(account);
    setEditFormData({
      email: account.email,
      fromName: account.fromName || '',
      providerId: account.providerId,
      domainId: account.domainId,
      isDefault: account.isDefault,
      isActive: account.isActive,
      credentials: { password: '' }, // Initialize empty for new password input
    });
    setIsEditDialogOpen(true);
  };

  const handleView = (account: EmailAccount) => {
    setSelectedAccount(account);
    setIsViewDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!selectedAccount) return;

    // Prepare update data, exclude credentials if password is empty
    const updateData = { ...editFormData };
    
    // Only include credentials if a new password was actually provided
    if (!updateData.credentials?.password || !updateData.credentials.password.trim()) {
      delete updateData.credentials;
    }

    updateAccountMutation.mutate({
      id: selectedAccount.id,
      updates: updateData,
    });
  };

  const handleDelete = (id: number) => {
    deleteAccountMutation.mutate(id);
  };

  const handleAddAccount = () => {
    // Validate email domain matches selected domain
    const selectedDomain = availableDomains.find(d => d.id === parseInt(addFormData.domainId));
    if (!selectedDomain) {
      toast({
        title: "Error",
        description: "Please select an active domain",
        variant: "destructive",
      });
      return;
    }

    const emailDomain = addFormData.email.split('@')[1];
    if (emailDomain !== selectedDomain.domain) {
      toast({
        title: "Error", 
        description: `Email domain (${emailDomain}) must match the selected domain (${selectedDomain.domain})`,
        variant: "destructive",
      });
      return;
    }

    createAccountMutation.mutate(addFormData);
  };

  const handleTestEmail = (account: EmailAccount) => {
    setTestEmailData({ to: '', accountId: account.id });
    setIsTestDialogOpen(true);
  };

  const handleSendTestEmail = () => {
    if (!testEmailData.accountId || !testEmailData.to) {
      toast({
        title: "Error",
        description: "Please enter a recipient email address",
        variant: "destructive",
      });
      return;
    }

    testEmailMutation.mutate({
      accountId: testEmailData.accountId!,
      to: testEmailData.to
    });
  };

  const getProviderName = (providerId: number) => {
    const provider = providers.find(p => p.id === providerId);
    return provider ? provider.name : 'Unknown Provider';
  };

  const getDomainName = (domainId: number) => {
    const domain = domains.find(d => d.id === domainId);
    return domain ? domain.domain : 'Unknown Domain';
  };

  if (isLoading) {
    return <div className="p-6">Loading email accounts...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Email Accounts</h3>
          <p className="text-sm text-muted-foreground">
            Manage email accounts linked to your domains and providers
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Email Account
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Email Account</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              <div>
                <Label>Email Address</Label>
                <Input
                  placeholder="example@yourdomain.com"
                  value={addFormData.email}
                  onChange={(e) => setAddFormData({ ...addFormData, email: e.target.value })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Email must belong to one of your registered domains
                </p>
              </div>

              <div>
                <Label>From Name (Display Name)</Label>
                <Input
                  placeholder="Your Name or Company Name"
                  value={addFormData.fromName}
                  onChange={(e) => setAddFormData({ ...addFormData, fromName: e.target.value })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This name will appear as the sender in recipient's inbox (e.g., "John Doe" or "Support Team")
                </p>
              </div>

              <div>
                <Label>Domain</Label>
                <Select 
                  value={addFormData.domainId.toString()} 
                  onValueChange={(value) => setAddFormData({ ...addFormData, domainId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a domain..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableDomains.map((domain) => (
                      <SelectItem key={domain.id} value={domain.id.toString()}>
                        <div className="flex items-center justify-between w-full">
                          <span>{domain.domain}</span>
                          <div className="flex items-center gap-1">
                            {domain.isVerified ? (
                              <Badge variant="default" className="text-xs">Verified</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">Partial</Badge>
                            )}
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {availableDomains.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">
                    No active domains available. Please add a domain first.
                  </p>
                )}
              </div>

              <div>
                <Label>Email Provider</Label>
                <Select 
                  value={addFormData.providerId.toString()} 
                  onValueChange={(value) => setAddFormData({ ...addFormData, providerId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an email provider..." />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.filter(p => p.isActive).map((provider) => (
                      <SelectItem key={provider.id} value={provider.id.toString()}>
                        {provider.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {addFormData.providerId && (
                <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                  {(() => {
                    const guidance = getProviderGuidance(addFormData.providerId);
                    return (
                      <>
                        <div className="flex items-center gap-2">
                          <Settings className="h-4 w-4" />
                          <Label className="text-sm font-medium">{guidance.title}</Label>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {guidance.instructions}
                        </p>
                        
                        <div>
                          <Label>Password / App Password</Label>
                          <Input
                            type="password"
                            placeholder="Enter password or app password"
                            value={addFormData.credentials?.password || ''}
                            onChange={(e) => setAddFormData({ 
                              ...addFormData, 
                              credentials: { ...addFormData.credentials, password: e.target.value }
                            })}
                          />
                          {guidance.link && (
                            <p className="text-xs text-muted-foreground mt-1">
                              <strong>Need help?</strong> <a href={guidance.link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{guidance.linkText}</a>
                            </p>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="flex items-center justify-between">
                <Label>Set as Default Account</Label>
                <Switch
                  checked={addFormData.isDefault}
                  onCheckedChange={(checked) => setAddFormData({ ...addFormData, isDefault: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch
                  checked={addFormData.isActive}
                  onCheckedChange={(checked) => setAddFormData({ ...addFormData, isActive: checked })}
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleAddAccount}
                  disabled={!addFormData.email || !addFormData.domainId || !addFormData.providerId || !addFormData.credentials?.password || createAccountMutation.isPending}
                >
                  {createAccountMutation.isPending ? "Creating..." : "Create Account"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {accounts.map((account: EmailAccount) => (
          <Card key={account.id} className="relative">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {account.email}
                      {account.isDefault && (
                        <Badge variant="default">Default</Badge>
                      )}
                      <Badge variant={account.isActive ? 'default' : 'secondary'}>
                        {account.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </CardTitle>
                    {account.fromName && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Sending as: "{account.fromName}"
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestEmail(account)}
                    disabled={!account.isActive}
                    title="Send test email"
                  >
                    <TestTube className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleView(account)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(account)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Email Account</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete the email account "{account.email}"? 
                          This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(account.id)}>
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
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Provider:</span>{' '}
                    <Badge variant="outline">{getProviderName(account.providerId)}</Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Domain:</span>{' '}
                    <Badge variant="outline">{getDomainName(account.domainId)}</Badge>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Created:</span>
                    <span>{new Date(account.createdAt).toLocaleDateString()}</span>
                  </div>
                  {account.lastUsed && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Last Used:</span>
                      <span>{new Date(account.lastUsed).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {accounts.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">No email accounts configured yet.</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Account Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Email Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                value={editFormData.email || ''}
                onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                disabled // Usually email shouldn't be editable after creation
              />
            </div>
            
            <div>
              <Label htmlFor="fromName">From Name (Display Name)</Label>
              <Input
                id="fromName"
                placeholder="Your Name or Company Name"
                value={editFormData.fromName || ''}
                onChange={(e) => setEditFormData({ ...editFormData, fromName: e.target.value })}
              />
              <p className="text-xs text-muted-foreground mt-1">
                This name will appear as the sender in recipient's inbox
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="active"
                  checked={editFormData.isActive || false}
                  onCheckedChange={(checked) => setEditFormData({ ...editFormData, isActive: checked })}
                />
                <Label htmlFor="active">Active</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="default"
                  checked={editFormData.isDefault || false}
                  onCheckedChange={(checked) => setEditFormData({ ...editFormData, isDefault: checked })}
                />
                <Label htmlFor="default">Default Account</Label>
              </div>
            </div>
            <Separator />
            {editFormData.providerId && (
              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                {(() => {
                  const guidance = getProviderGuidance(editFormData.providerId.toString());
                  return (
                    <>
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        <Label className="text-sm font-medium">Update {guidance.title}</Label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {guidance.instructions}
                      </p>
                      
                      <div>
                        <Label>New Password / App Password</Label>
                        <Input
                          type="password"
                          placeholder="Enter new password or app password"
                          value={editFormData.credentials?.password || ''}
                          onChange={(e) => setEditFormData({ 
                            ...editFormData, 
                            credentials: { ...editFormData.credentials, password: e.target.value }
                          })}
                        />
                        {guidance.link && (
                          <p className="text-xs text-muted-foreground mt-1">
                            <strong>Need help?</strong> <a href={guidance.link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{guidance.linkText}</a>
                          </p>
                        )}
                        <p className="text-xs text-yellow-600 mt-1">
                          Leave empty to keep existing credentials unchanged
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
            <div className="flex gap-2">
              <Button onClick={handleUpdate} disabled={updateAccountMutation.isPending}>
                Update Account
              </Button>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Account Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedAccount?.email} - Account Details</DialogTitle>
          </DialogHeader>
          {selectedAccount && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Email Address</Label>
                  <p className="font-medium">{selectedAccount.email}</p>
                </div>
                <div>
                  <Label>Provider</Label>
                  <Badge>{getProviderName(selectedAccount.providerId)}</Badge>
                </div>
                <div>
                  <Label>Domain</Label>
                  <Badge>{getDomainName(selectedAccount.domainId)}</Badge>
                </div>
                <div>
                  <Label>Status</Label>
                  <div className="flex items-center gap-2">
                    <Badge variant={selectedAccount.isActive ? 'default' : 'secondary'}>
                      {selectedAccount.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {selectedAccount.isDefault && (
                      <Badge variant="outline">Default</Badge>
                    )}
                  </div>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Created At</Label>
                  <p>{new Date(selectedAccount.createdAt).toLocaleString()}</p>
                </div>
                {selectedAccount.lastUsed && (
                  <div>
                    <Label>Last Used</Label>
                    <p>{new Date(selectedAccount.lastUsed).toLocaleString()}</p>
                  </div>
                )}
              </div>
              <Separator />
              <div>
                <Label>Credentials</Label>
                <div className="mt-2 p-3 bg-muted rounded text-sm">
                  <p className="text-muted-foreground">
                    🔒 Credentials are encrypted and hidden for security purposes
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Test Email Dialog */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Test Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Send test email to:</Label>
              <Input
                placeholder="recipient@example.com"
                value={testEmailData.to}
                onChange={(e) => setTestEmailData({ ...testEmailData, to: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && handleSendTestEmail()}
              />
              <p className="text-xs text-muted-foreground mt-1">
                A test email with "TEST" markings will be sent from the selected account
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsTestDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSendTestEmail}
                disabled={!testEmailData.to || testEmailMutation.isPending}
              >
                <Send className="w-4 h-4 mr-2" />
                {testEmailMutation.isPending ? "Sending..." : "Send Test Email"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}