import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Eye,
  User,
  Users,
  Calendar,
  DollarSign,
  Building,
  ThumbsUp,
  ThumbsDown,
  Presentation
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface ProposalApprovalRequest {
  id: number;
  proposalId: number;
  proposalName?: string;
  proposalAmount: number;
  currencyId: number;
  requestTitle: string;
  requestDescription?: string;
  businessJustification?: string;
  requestedBy: number;
  requestedByName?: string;
  status: 'pending' | 'approved' | 'rejected' | 'escalated';
  currentLevel: number;
  totalLevels: number;
  submittedAt: string;
  dueDate?: string;
  currency?: {
    code: string;
    symbol: string;
  };
  proposal?: {
    name: string;
    totalAmount: number;
    accountName?: string;
    contactName?: string;
    type?: string;
  };
}

export default function ProposalApprovals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedRequest, setSelectedRequest] = useState<ProposalApprovalRequest | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  
  // Get current user
  const getCurrentUser = () => {
    const token = localStorage.getItem("token");
    if (!token) return null;
    try {
      return JSON.parse(atob(token));
    } catch {
      return null;
    }
  };
  
  const currentUser = getCurrentUser();

  // Fetch proposal approval requests
  const { data: approvalRequests = [], isLoading } = useQuery({
    queryKey: ['proposal-approval-requests'],
    queryFn: () => apiRequest('/api/approvals/proposals')
  });

  // Fetch requests pending for current user
  const { data: pendingApprovals = [] } = useQuery({
    queryKey: ['pending-proposal-approvals', currentUser?.id],
    queryFn: () => apiRequest(`/api/approvals/proposals/pending/${currentUser?.id}`),
    enabled: !!currentUser?.id
  });

  // Approval mutation
  const approvalMutation = useMutation({
    mutationFn: ({ requestId, decision, comments }: {
      requestId: number;
      decision: 'approved' | 'rejected';
      comments?: string;
    }) => apiRequest(`/api/approvals/proposals/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({
        approverId: currentUser?.id,
        decision,
        comments
      }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal-approval-requests'] });
      queryClient.invalidateQueries({ queryKey: ['pending-proposal-approvals'] });
      setShowDetailDialog(false);
      setApprovalComments('');
      toast({ title: 'Approval decision recorded successfully' });
    },
    onError: () => {
      toast({ title: 'Error recording approval decision', variant: 'destructive' });
    }
  });

  const handleApproval = (decision: 'approved' | 'rejected') => {
    if (!selectedRequest) return;
    
    approvalMutation.mutate({
      requestId: selectedRequest.id,
      decision,
      comments: approvalComments.trim() || undefined
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case 'approved':
        return <Badge variant="outline" className="text-green-600 border-green-600"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="outline" className="text-red-600 border-red-600"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      case 'escalated':
        return <Badge variant="outline" className="text-orange-600 border-orange-600"><AlertCircle className="h-3 w-3 mr-1" />Escalated</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <AppLayout title="Proposal Approvals">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="px-6 py-8">
          {/* Breadcrumb */}
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#">Approvals</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Proposal Approvals</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Proposal Approvals</h1>
                <p className="text-gray-600 mt-1">
                  Review and approve proposal approval requests
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant="outline" className="text-yellow-600">
                  <Clock className="h-3 w-3 mr-1" />
                  {pendingApprovals.length} Pending Your Approval
                </Badge>
              </div>
            </div>
          </div>

      {/* Tabs */}
      <Tabs defaultValue="pending-for-me" className="space-y-6">
        <TabsList>
          <TabsTrigger value="pending-for-me" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Pending for Me ({pendingApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="all-requests" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            All Requests ({approvalRequests.length})
          </TabsTrigger>
        </TabsList>

        {/* Pending for Me Tab */}
        <TabsContent value="pending-for-me" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Proposal Approvals Pending Your Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingApprovals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending proposal approvals</p>
                  <p className="text-sm">All caught up! Check back later for new requests.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Proposal Details</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Level</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingApprovals.map((request: ProposalApprovalRequest) => (
                      <TableRow key={request.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium flex items-center gap-1">
                              <Presentation className="h-3 w-3" />
                              {request.proposal?.name || `Proposal #${request.proposalId}`}
                            </div>
                            {request.proposal?.accountName && (
                              <div className="text-sm text-muted-foreground">
                                {request.proposal.accountName}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 font-medium">
                            <DollarSign className="h-3 w-3" />
                            {request.currency?.symbol || '$'}{request.proposalAmount.toFixed(2)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{request.requestedByName || 'Unknown'}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            Level {request.currentLevel} of {request.totalLevels}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {formatDistanceToNow(new Date(request.submittedAt), { addSuffix: true })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Dialog 
                            open={showDetailDialog && selectedRequest?.id === request.id} 
                            onOpenChange={(open) => {
                              setShowDetailDialog(open);
                              if (open) setSelectedRequest(request);
                            }}
                          >
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4 mr-2" />
                                Review
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[600px]">
                              <DialogHeader>
                                <DialogTitle>Proposal Approval Review</DialogTitle>
                                <DialogDescription>
                                  Review the details and approve or reject this proposal approval request
                                </DialogDescription>
                              </DialogHeader>
                              
                              {selectedRequest && (
                                <div className="space-y-6">
                                  {/* Request Summary */}
                                  <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                                    <div>
                                      <Label className="text-sm font-medium">Proposal</Label>
                                      <div className="flex items-center gap-1 text-lg font-semibold">
                                        <Presentation className="h-4 w-4" />
                                        {selectedRequest.proposal?.name || `Proposal #${selectedRequest.proposalId}`}
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">Total Amount</Label>
                                      <div className="flex items-center gap-1 text-lg font-semibold">
                                        <DollarSign className="h-4 w-4" />
                                        {selectedRequest.currency?.symbol || '$'}{selectedRequest.proposalAmount.toFixed(2)}
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">Account</Label>
                                      <div className="flex items-center gap-1">
                                        <Building className="h-4 w-4" />
                                        {selectedRequest.proposal?.accountName || 'N/A'}
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">Approval Level</Label>
                                      <div>
                                        <Badge variant="secondary">
                                          Level {selectedRequest.currentLevel} of {selectedRequest.totalLevels}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Request Details */}
                                  <div>
                                    <Label className="text-sm font-medium">Request Description</Label>
                                    <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                                      {selectedRequest.requestDescription || selectedRequest.requestTitle}
                                    </div>
                                  </div>

                                  {/* Business Justification */}
                                  {selectedRequest.businessJustification && (
                                    <div>
                                      <Label className="text-sm font-medium">Business Justification</Label>
                                      <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                                        {selectedRequest.businessJustification}
                                      </div>
                                    </div>
                                  )}

                                  {/* Due Date */}
                                  {selectedRequest.dueDate && (
                                    <div>
                                      <Label className="text-sm font-medium">Due Date</Label>
                                      <div className="flex items-center gap-1 mt-1">
                                        <Calendar className="h-4 w-4" />
                                        {new Date(selectedRequest.dueDate).toLocaleDateString()}
                                      </div>
                                    </div>
                                  )}

                                  {/* Proposal Type */}
                                  {selectedRequest.proposal?.type && (
                                    <div>
                                      <Label className="text-sm font-medium">Proposal Type</Label>
                                      <div className="mt-1">
                                        <Badge variant="outline">{selectedRequest.proposal.type}</Badge>
                                      </div>
                                    </div>
                                  )}

                                  {/* Approval Comments */}
                                  <div>
                                    <Label htmlFor="comments">Your Comments (Optional)</Label>
                                    <Textarea
                                      id="comments"
                                      value={approvalComments}
                                      onChange={(e) => setApprovalComments(e.target.value)}
                                      placeholder="Add any comments or feedback..."
                                      className="mt-2"
                                    />
                                  </div>
                                </div>
                              )}
                              
                              <DialogFooter className="flex gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => handleApproval('rejected')}
                                  disabled={approvalMutation.isPending}
                                  className="border-red-200 text-red-700 hover:bg-red-50"
                                >
                                  <ThumbsDown className="h-4 w-4 mr-2" />
                                  Reject
                                </Button>
                                <Button
                                  onClick={() => handleApproval('approved')}
                                  disabled={approvalMutation.isPending}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <ThumbsUp className="h-4 w-4 mr-2" />
                                  Approve
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* All Requests Tab */}
        <TabsContent value="all-requests" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                All Proposal Approval Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div>Loading proposal approval requests...</div>
              ) : approvalRequests.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No proposal approval requests found</p>
                  <p className="text-sm">Requests will appear here when proposals require approval.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Proposal Details</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvalRequests.map((request: ProposalApprovalRequest) => (
                      <TableRow key={request.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium flex items-center gap-1">
                              <Presentation className="h-3 w-3" />
                              {request.proposal?.name || `Proposal #${request.proposalId}`}
                            </div>
                            {request.proposal?.accountName && (
                              <div className="text-sm text-muted-foreground">
                                {request.proposal.accountName}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 font-medium">
                            <DollarSign className="h-3 w-3" />
                            {request.currency?.symbol || '$'}{request.proposalAmount.toFixed(2)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{request.requestedByName || 'Unknown'}</div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(request.status)}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {formatDistanceToNow(new Date(request.submittedAt), { addSuffix: true })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}