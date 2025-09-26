import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, Mail, Shield, Trash2, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface WhitelistEntry {
  id: number;
  email?: string;
  domain?: string;
  type: 'email' | 'domain';
  description?: string;
  createdAt: string;
}

export default function EmailWhitelistSettings() {
  const [newEmail, setNewEmail] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [emailDescription, setEmailDescription] = useState('');
  const [domainDescription, setDomainDescription] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: whitelist = [], isLoading } = useQuery({
    queryKey: ['/api/email-whitelist'],
  });

  const addEmailMutation = useMutation({
    mutationFn: (data: { email: string; description?: string }) =>
      apiRequest('/api/email-whitelist/email', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-whitelist'] });
      setNewEmail('');
      setEmailDescription('');
      toast({
        title: 'Success',
        description: 'Email address added to whitelist',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add email address',
        variant: 'destructive',
      });
    },
  });

  const addDomainMutation = useMutation({
    mutationFn: (data: { domain: string; description?: string }) =>
      apiRequest('/api/email-whitelist/domain', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-whitelist'] });
      setNewDomain('');
      setDomainDescription('');
      toast({
        title: 'Success',
        description: 'Domain added to whitelist',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add domain',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/api/email-whitelist/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-whitelist'] });
      toast({
        title: 'Success',
        description: 'Removed from whitelist',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to remove from whitelist',
        variant: 'destructive',
      });
    },
  });

  const handleAddEmail = () => {
    if (!newEmail.trim()) return;
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      toast({
        title: 'Invalid Email',
        description: 'Please enter a valid email address',
        variant: 'destructive',
      });
      return;
    }

    addEmailMutation.mutate({ 
      email: newEmail.toLowerCase().trim(),
      description: emailDescription.trim() || undefined
    });
  };

  const handleAddDomain = () => {
    if (!newDomain.trim()) return;
    
    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])*$/;
    if (!domainRegex.test(newDomain)) {
      toast({
        title: 'Invalid Domain',
        description: 'Please enter a valid domain (e.g., example.com)',
        variant: 'destructive',
      });
      return;
    }

    addDomainMutation.mutate({ 
      domain: newDomain.toLowerCase().trim(),
      description: domainDescription.trim() || undefined
    });
  };

  const emailEntries = whitelist.filter((entry: WhitelistEntry) => entry.type === 'email');
  const domainEntries = whitelist.filter((entry: WhitelistEntry) => entry.type === 'domain');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Email Whitelist Management</h3>
        </div>
        <p className="text-sm text-gray-600">
          Configure which email addresses and domains are allowed to bypass CRM validation for email synchronization.
        </p>
      </div>

      {/* Policy Explanation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">CRM-Only Email Policy</CardTitle>
          <CardDescription>
            By default, only emails involving contacts in your CRM system are stored. Use the whitelist to allow specific external email addresses and domains.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0"></div>
            <div>
              <p className="text-sm font-medium text-gray-900">Automatically Allowed</p>
              <p className="text-xs text-gray-600">Emails from users, contacts, and leads in your CRM</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"></div>
            <div>
              <p className="text-sm font-medium text-gray-900">Whitelist Override</p>
              <p className="text-xs text-gray-600">Specific email addresses and domains you've added below</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0"></div>
            <div>
              <p className="text-sm font-medium text-gray-900">Blocked</p>
              <p className="text-xs text-gray-600">All other external emails not in CRM or whitelist</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Email Address */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4" />
            Add Email Address
          </CardTitle>
          <CardDescription>
            Allow specific email addresses to bypass CRM validation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="user@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddEmail()}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emailDesc">Description (Optional)</Label>
              <Input
                id="emailDesc"
                placeholder="e.g., Support team email"
                value={emailDescription}
                onChange={(e) => setEmailDescription(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddEmail()}
              />
            </div>
          </div>
          <Button 
            onClick={handleAddEmail} 
            disabled={!newEmail.trim() || addEmailMutation.isPending}
            className="w-full md:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Email Address
          </Button>
        </CardContent>
      </Card>

      {/* Add Domain */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="h-4 w-4" />
            Add Domain
          </CardTitle>
          <CardDescription>
            Allow all emails from specific domains to bypass CRM validation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="domain">Domain</Label>
              <Input
                id="domain"
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddDomain()}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="domainDesc">Description (Optional)</Label>
              <Input
                id="domainDesc"
                placeholder="e.g., Partner organization"
                value={domainDescription}
                onChange={(e) => setDomainDescription(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddDomain()}
              />
            </div>
          </div>
          <Button 
            onClick={handleAddDomain} 
            disabled={!newDomain.trim() || addDomainMutation.isPending}
            className="w-full md:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Domain
          </Button>
        </CardContent>
      </Card>

      {/* Current Whitelist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Email Addresses */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Whitelisted Email Addresses</CardTitle>
            <CardDescription>
              {emailEntries.length} email address{emailEntries.length !== 1 ? 'es' : ''} allowed
            </CardDescription>
          </CardHeader>
          <CardContent>
            {emailEntries.length === 0 ? (
              <p className="text-sm text-gray-500 italic">No email addresses whitelisted</p>
            ) : (
              <div className="space-y-3">
                {emailEntries.map((entry: WhitelistEntry) => (
                  <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <span className="text-sm font-medium text-gray-900 truncate">{entry.email}</span>
                      </div>
                      {entry.description && (
                        <p className="text-xs text-gray-600 mt-1 ml-6">{entry.description}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-1 ml-6">
                        Added {new Date(entry.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove Email Address</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to remove "{entry.email}" from the whitelist?
                            This email will no longer bypass CRM validation.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(entry.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Remove
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Domains */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Whitelisted Domains</CardTitle>
            <CardDescription>
              {domainEntries.length} domain{domainEntries.length !== 1 ? 's' : ''} allowed
            </CardDescription>
          </CardHeader>
          <CardContent>
            {domainEntries.length === 0 ? (
              <p className="text-sm text-gray-500 italic">No domains whitelisted</p>
            ) : (
              <div className="space-y-3">
                {domainEntries.map((entry: WhitelistEntry) => (
                  <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <span className="text-sm font-medium text-gray-900 truncate">{entry.domain}</span>
                      </div>
                      {entry.description && (
                        <p className="text-xs text-gray-600 mt-1 ml-6">{entry.description}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-1 ml-6">
                        Added {new Date(entry.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove Domain</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to remove "{entry.domain}" from the whitelist?
                            All emails from this domain will no longer bypass CRM validation.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(entry.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Remove
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}