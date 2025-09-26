import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Plus, Shield, AlertTriangle, CheckCircle, RefreshCw, Eye, Ban } from 'lucide-react';
import { DomainVerificationDialog } from './DomainVerificationDialog';

interface Domain {
  id: number;
  domain: string;
  isActive: boolean;
  isVerified: boolean;
  spfRecord?: string;
  dkimRecord?: string;
  dmarcRecord?: string;
  verificationStatus?: {
    spf: boolean;
    dkim: boolean;
    dmarc: boolean;
  };
  lastChecked?: string;
  createdAt: string;
}

export function DomainManagement() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [selectedDomainId, setSelectedDomainId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: domains = [], isLoading, error } = useQuery<Domain[]>({
    queryKey: ['/api/domains'],
    refetchOnWindowFocus: false,
  });

  // Debug logging
  console.log('Domains query state:', { domains, isLoading, error });

  const addDomainMutation = useMutation({
    mutationFn: async (domain: string) => {
      const response = await fetch('/api/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add domain');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      setIsAddDialogOpen(false);
      setNewDomain('');
      toast({
        title: 'Domain Added',
        description: 'Domain has been registered and verification started.',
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

  const verifyDomainMutation = useMutation({
    mutationFn: async (domainId: number) => {
      const response = await fetch(`/api/domains/${domainId}/verify`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to verify domain');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      toast({
        title: 'Domain Verified',
        description: 'Domain verification has been updated.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to verify domain',
        variant: 'destructive',
      });
    },
  });

  const deactivateDomainMutation = useMutation({
    mutationFn: async (domainId: number) => {
      const response = await fetch(`/api/domains/${domainId}/deactivate`, {
        method: 'PATCH',
      });
      if (!response.ok) {
        throw new Error('Failed to deactivate domain');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      toast({
        title: 'Domain Deactivated',
        description: 'Domain has been deactivated successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to deactivate domain',
        variant: 'destructive',
      });
    },
  });

  const getVerificationBadge = (domain: Domain) => {
    if (!domain.verificationStatus) {
      return <Badge variant="secondary">Not Checked</Badge>;
    }

    const { spf, dkim, dmarc } = domain.verificationStatus;
    const verifiedCount = [spf, dkim, dmarc].filter(Boolean).length;

    if (verifiedCount === 3) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Fully Verified</Badge>;
    } else if (verifiedCount > 0) {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Partially Verified</Badge>;
    } else {
      return <Badge variant="destructive">Not Verified</Badge>;
    }
  };

  const handleAddDomain = () => {
    if (!newDomain.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a valid domain name',
        variant: 'destructive',
      });
      return;
    }

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!domainRegex.test(newDomain)) {
      toast({
        title: 'Error',
        description: 'Please enter a valid domain name (e.g., example.com)',
        variant: 'destructive',
      });
      return;
    }

    addDomainMutation.mutate(newDomain);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Domain Management
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Register and verify domains for email deliverability. Domains ensure only authorized emails can be configured.
              </p>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Domain
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Domain</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Domain Name</label>
                    <Input
                      placeholder="example.com"
                      value={newDomain}
                      onChange={(e) => setNewDomain(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()}
                    />
                  </div>
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Once added, domains cannot be deleted and can only be deactivated by admin.
                      This prevents misuse and maintains audit trail.
                    </AlertDescription>
                  </Alert>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddDomain} disabled={addDomainMutation.isPending}>
                      {addDomainMutation.isPending ? 'Adding...' : 'Add Domain'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading domains...</div>
          ) : domains.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No domains registered yet. Add your first domain to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Domain</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead>Last Checked</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {domains.map((domain) => (
                  <TableRow key={domain.id}>
                    <TableCell className="font-medium">{domain.domain}</TableCell>
                    <TableCell>
                      <Badge variant={domain.isActive ? 'default' : 'secondary'}>
                        {domain.isActive ? 'Active' : 'Deactivated'}
                      </Badge>
                    </TableCell>
                    <TableCell>{getVerificationBadge(domain)}</TableCell>
                    <TableCell>
                      {domain.lastChecked 
                        ? new Date(domain.lastChecked).toLocaleDateString()
                        : 'Never'
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => verifyDomainMutation.mutate(domain.id)}
                          disabled={verifyDomainMutation.isPending}
                        >
                          <RefreshCw className="w-4 h-4 mr-1" />
                          Verify
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedDomainId(domain.id)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Details
                        </Button>
                        {domain.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deactivateDomainMutation.mutate(domain.id)}
                            disabled={deactivateDomainMutation.isPending}
                          >
                            <Ban className="w-4 h-4 mr-1" />
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selectedDomainId && (
        <DomainVerificationDialog
          domainId={selectedDomainId}
          onClose={() => setSelectedDomainId(null)}
        />
      )}
    </div>
  );
}