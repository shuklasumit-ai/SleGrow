import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle, XCircle, AlertTriangle, Shield, Mail, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DomainVerificationDialogProps {
  domainId: number;
  onClose: () => void;
}

interface Domain {
  id: number;
  domain: string;
  isActive: boolean;
  isVerified: boolean;
  spfRecord?: string;
  dkimRecord?: string;
  dkimSelector?: string;
  dmarcRecord?: string;
  verificationStatus?: {
    spf: boolean;
    dkim: boolean;
    dmarc: boolean;
  };
  lastChecked?: string;
  createdAt: string;
}

interface VerificationDetails {
  spf: {
    exists: boolean;
    record?: string;
    valid: boolean;
    issues?: string[];
    suggestedRecord?: string;
  };
  dkim: {
    exists: boolean;
    record?: string;
    valid: boolean;
    selector?: string;
    issues?: string[];
    suggestedRecord?: string;
    requiresUserInput?: boolean;
  };
  dmarc: {
    exists: boolean;
    record?: string;
    valid: boolean;
    issues?: string[];
    suggestedRecord?: string;
  };
}

export function DomainVerificationDialog({ domainId, onClose }: DomainVerificationDialogProps) {
  const [dkimSelector, setDkimSelector] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: domains = [] } = useQuery<Domain[]>({
    queryKey: ['/api/domains'],
  });

  const domain = domains.find(d => d.id === domainId);

  const { data: verificationDetails } = useQuery<VerificationDetails>({
    queryKey: ['/api/domains', domainId, 'verification-details'],
    queryFn: async () => {
      const response = await fetch(`/api/domains/${domainId}/verification-details`);
      if (!response.ok) throw new Error('Failed to fetch verification details');
      return response.json();
    },
    enabled: !!domain,
  });

  // Mutation to update DKIM selector
  const updateDkimSelectorMutation = useMutation({
    mutationFn: async (selector: string) => {
      const response = await fetch(`/api/domains/${domainId}/dkim-selector`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dkimSelector: selector }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update DKIM selector');
      }
      return response.json();
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      queryClient.invalidateQueries({ queryKey: ['/api/domains', domainId, 'verification-details'] });
      setDkimSelector('');
      toast({
        title: 'DKIM Selector Updated',
        description: result.dkim.valid 
          ? 'DKIM verification successful with the provided selector!'
          : 'DKIM selector updated but verification failed. Please check your DNS settings.',
        variant: result.dkim.valid ? 'default' : 'destructive',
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

  if (!domain) {
    return null;
  }

  const getStatusIcon = (status: boolean | undefined) => {
    if (status === true) {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    } else if (status === false) {
      return <XCircle className="w-5 h-5 text-red-600" />;
    } else {
      return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: boolean | undefined) => {
    if (status === true) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Valid</Badge>;
    } else if (status === false) {
      return <Badge variant="destructive">Invalid</Badge>;
    } else {
      return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Domain Verification Details: {domain.domain}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Overall Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Overall Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Domain: {domain.domain}</p>
                  <p className="text-sm text-muted-foreground">
                    Last checked: {domain.lastChecked 
                      ? new Date(domain.lastChecked).toLocaleString()
                      : 'Never'
                    }
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant={domain.isVerified ? 'default' : 'destructive'}>
                    {domain.isVerified ? 'Verified' : 'Not Verified'}
                  </Badge>
                  <br />
                  <Badge variant={domain.isActive ? 'default' : 'secondary'} className="mt-1">
                    {domain.isActive ? 'Active' : 'Deactivated'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* SPF Record */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                SPF (Sender Policy Framework)
                {getStatusIcon(domain.verificationStatus?.spf)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">Status:</span>
                {getStatusBadge(domain.verificationStatus?.spf)}
              </div>
              
              {domain.spfRecord ? (
                <div>
                  <p className="font-medium mb-2">Current SPF Record:</p>
                  <code className="block p-3 bg-muted rounded text-sm break-all">
                    {domain.spfRecord}
                  </code>
                </div>
              ) : (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    No SPF record found. Add an SPF record to specify which servers can send email for your domain.
                  </AlertDescription>
                </Alert>
              )}

              {/* Show suggested SPF record */}
              {verificationDetails?.spf?.suggestedRecord && (
                <div>
                  <p className="font-medium mb-2 text-blue-600">Suggested SPF Record:</p>
                  <code className="block p-3 bg-blue-50 border border-blue-200 rounded text-sm break-all">
                    {verificationDetails.spf.suggestedRecord}
                  </code>
                  <p className="text-sm text-muted-foreground mt-2">
                    Add this TXT record to your domain's DNS settings with the name: <code>@</code> or your domain name.
                  </p>
                </div>
              )}

              {/* Show issues if any */}
              {verificationDetails?.spf?.issues && verificationDetails.spf.issues.length > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <div>
                      <p className="font-medium mb-1">Issues found:</p>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {verificationDetails.spf.issues.map((issue, index) => (
                          <li key={index}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              <div className="text-sm text-muted-foreground">
                <p><strong>What is SPF?</strong></p>
                <p>SPF prevents email spoofing by specifying which mail servers are authorized to send email on behalf of your domain.</p>
              </div>
            </CardContent>
          </Card>

          {/* DKIM Record */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                DKIM (DomainKeys Identified Mail)
                {getStatusIcon(domain.verificationStatus?.dkim)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">Status:</span>
                {getStatusBadge(domain.verificationStatus?.dkim)}
              </div>
              
              {domain.dkimRecord ? (
                <div>
                  <p className="font-medium mb-2">Current DKIM Record:</p>
                  <code className="block p-3 bg-muted rounded text-sm break-all">
                    {domain.dkimRecord.length > 200 
                      ? `${domain.dkimRecord.substring(0, 200)}...` 
                      : domain.dkimRecord
                    }
                  </code>
                </div>
              ) : (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <div>
                      <p className="font-medium mb-2">No DKIM record found</p>
                      <p className="text-sm">DKIM authentication is required for email deliverability. Follow the setup instructions below to configure DKIM for your domain.</p>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Show suggested DKIM record */}
              {verificationDetails?.dkim?.suggestedRecord && (
                <div>
                  <p className="font-medium mb-2 text-blue-600">Setup Instructions:</p>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded text-sm">
                    <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed">
                      {verificationDetails.dkim.suggestedRecord}
                    </pre>
                  </div>
                </div>
              )}

              {/* Show DKIM issues if any */}
              {verificationDetails?.dkim?.issues && verificationDetails.dkim.issues.length > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <div>
                      <p className="font-medium mb-1">Issues found:</p>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {verificationDetails.dkim.issues.map((issue, index) => (
                          <li key={index}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* DKIM Selector Input - Show when automatic detection fails */}
              {verificationDetails?.dkim?.requiresUserInput && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
                  <div className="flex items-start gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-yellow-800 mb-1">Manual DKIM Selector Required</p>
                      <p className="text-sm text-yellow-700">
                        Automatic DKIM detection failed. Please provide your DKIM selector from your email provider.
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="dkimSelector" className="text-sm font-medium">
                        DKIM Selector
                      </Label>
                      <Input
                        id="dkimSelector"
                        value={dkimSelector}
                        onChange={(e) => setDkimSelector(e.target.value)}
                        placeholder="e.g., google, selector1, default"
                        className="mt-1"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Common selectors: google (Gmail), selector1 (Office 365), default (Yahoo)
                      </p>
                    </div>
                    
                    <Button
                      onClick={() => {
                        if (dkimSelector.trim()) {
                          updateDkimSelectorMutation.mutate(dkimSelector.trim());
                        }
                      }}
                      disabled={!dkimSelector.trim() || updateDkimSelectorMutation.isPending}
                      size="sm"
                    >
                      {updateDkimSelectorMutation.isPending ? 'Verifying...' : 'Verify DKIM Selector'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Show current DKIM selector if detected */}
              {domain.dkimSelector && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">DKIM Selector:</span>
                  <code className="px-2 py-1 bg-muted rounded text-xs">{domain.dkimSelector}</code>
                </div>
              )}

              {/* Show detected selector from verification details */}
              {verificationDetails?.dkim?.selector && verificationDetails.dkim.selector !== domain.dkimSelector && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">Detected Selector:</span>
                  <code className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">{verificationDetails.dkim.selector}</code>
                </div>
              )}

              <div className="text-sm text-muted-foreground">
                <p><strong>What is DKIM?</strong></p>
                <p>DKIM adds a digital signature to your emails, allowing recipients to verify that the email came from your domain and hasn't been tampered with.</p>
              </div>
            </CardContent>
          </Card>

          {/* DMARC Record */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                DMARC (Domain-based Message Authentication)
                {getStatusIcon(domain.verificationStatus?.dmarc)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">Status:</span>
                {getStatusBadge(domain.verificationStatus?.dmarc)}
              </div>
              
              {domain.dmarcRecord ? (
                <div>
                  <p className="font-medium mb-2">Current DMARC Record:</p>
                  <code className="block p-3 bg-muted rounded text-sm break-all">
                    {domain.dmarcRecord}
                  </code>
                </div>
              ) : (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    No DMARC record found. Create a DMARC policy to protect your domain from email spoofing.
                  </AlertDescription>
                </Alert>
              )}

              {/* Show suggested DMARC record */}
              {verificationDetails?.dmarc?.suggestedRecord && (
                <div>
                  <p className="font-medium mb-2 text-blue-600">Suggested DMARC Record:</p>
                  <code className="block p-3 bg-blue-50 border border-blue-200 rounded text-sm break-all">
                    {verificationDetails.dmarc.suggestedRecord}
                  </code>
                  <p className="text-sm text-muted-foreground mt-2">
                    Add this TXT record to your domain's DNS settings with the name: <code>_dmarc</code>
                  </p>
                </div>
              )}

              {/* Show DMARC issues if any */}
              {verificationDetails?.dmarc?.issues && verificationDetails.dmarc.issues.length > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <div>
                      <p className="font-medium mb-1">Issues found:</p>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {verificationDetails.dmarc.issues.map((issue, index) => (
                          <li key={index}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              <div className="text-sm text-muted-foreground">
                <p><strong>What is DMARC?</strong></p>
                <p>DMARC tells email receivers how to handle emails that fail SPF or DKIM checks. It helps protect your domain from being used in phishing attacks.</p>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          {!domain.isVerified && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-yellow-700">Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {!domain.verificationStatus?.spf && (
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
                      <p>Set up an SPF record to specify which servers can send email for your domain</p>
                    </div>
                  )}
                  {!domain.verificationStatus?.dkim && (
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
                      <p>Configure DKIM signing with your email provider</p>
                    </div>
                  )}
                  {!domain.verificationStatus?.dmarc && (
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
                      <p>Create a DMARC policy to protect your domain from spoofing</p>
                    </div>
                  )}
                  <div className="mt-4 p-3 bg-blue-50 rounded">
                    <p className="font-medium text-blue-900">Why is this important?</p>
                    <p className="text-blue-800 text-sm">
                      Proper email authentication (SPF, DKIM, DMARC) significantly improves email deliverability 
                      and prevents your emails from being marked as spam. It also protects your domain from being 
                      used in phishing attacks.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}