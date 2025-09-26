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
  MessageSquare,
  User,
  Users,
  Calendar,
  DollarSign,
  Percent,
  ThumbsUp,
  ThumbsDown,
  ArrowRight
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { BulkApprovalDialog } from '@/components/discount/BulkApprovalDialog';

interface BusinessCase {
  id: number;
  quoteId?: number;
  requestedDiscountPercentage: string;
  requestedDiscountAmount?: number;
  currentQuoteAmount: number;
  currencyId: number;
  businessJustification: string;
  competitorComparison?: string;
  customerRelationshipValue?: string;
  strategicImportance: 'high' | 'medium' | 'low';
  expectedCloseDate?: string;
  requestedBy: number;
  requestedByName?: string;
  status: 'pending' | 'approved' | 'rejected' | 'escalated';
  createdAt: string;
  updatedAt: string;
  approvals?: Array<{
    id: number;
    approverId: number;
    approverName: string;
    status: 'pending' | 'approved' | 'rejected';
    comments?: string;
    createdAt: string;
  }>;
  currency?: {
    code: string;
    symbol: string;
  };
}

export default function DiscountApprovals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedBusinessCase, setSelectedBusinessCase] = useState<BusinessCase | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showBulkDialog, setShowBulkDialog] = useState(false);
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

  // Fetch business cases
  const { data: businessCases = [], isLoading } = useQuery({
    queryKey: ['business-cases'],
    queryFn: () => apiRequest('/api/discount-management/business-cases')
  });

  // Fetch business cases where current user is an approver
  const { data: pendingApprovals = [] } = useQuery({
    queryKey: ['pending-approvals', currentUser?.id],
    queryFn: () => apiRequest(`/api/discount-management/business-cases/pending-approvals/${currentUser?.id}`),
    enabled: !!currentUser?.id
  });

  // Approval mutation
  const approvalMutation = useMutation({
    mutationFn: ({ businessCaseId, decision, comments }: {
      businessCaseId: number;
      decision: 'approved' | 'rejected';
      comments?: string;
    }) => apiRequest(`/api/discount-management/business-cases/${businessCaseId}/approve`, {
      method: 'POST',
      body: JSON.stringify({
        approverId: currentUser?.id,
        decision,
        comments
      }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-cases'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      setShowDetailDialog(false);
      setApprovalComments('');
      toast({ title: 'Approval decision recorded successfully' });
    },
    onError: () => {
      toast({ title: 'Error recording approval decision', variant: 'destructive' });
    }
  });

  const handleApproval = (decision: 'approved' | 'rejected') => {
    if (!selectedBusinessCase) return;
    
    approvalMutation.mutate({
      businessCaseId: selectedBusinessCase.id,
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

  const getStrategicImportanceBadge = (importance: string) => {
    switch (importance) {
      case 'high':
        return <Badge variant="destructive">High</Badge>;
      case 'medium':
        return <Badge variant="secondary">Medium</Badge>;
      case 'low':
        return <Badge variant="outline">Low</Badge>;
      default:
        return <Badge variant="outline">{importance}</Badge>;
    }
  };

  return (
    <AppLayout title="Discount Approvals">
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
                <BreadcrumbPage>Discount Approvals</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Discount Approvals</h1>
                <p className="text-gray-600 mt-1">
                  Review and approve discount business cases
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant="outline" className="text-yellow-600">
                  <Clock className="h-3 w-3 mr-1" />
                  {pendingApprovals.length} Pending Your Approval
                </Badge>
                {pendingApprovals.length > 1 && (
                  <Button variant="outline" onClick={() => setShowBulkDialog(true)}>
                    <Users className="h-4 w-4 mr-2" />
                    Bulk Actions
                  </Button>
                )}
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
          <TabsTrigger value="all-cases" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            All Business Cases ({businessCases.length})
          </TabsTrigger>
        </TabsList>

        {/* Pending for Me Tab */}
        <TabsContent value="pending-for-me" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Cases Pending Your Approval
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingApprovals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending approvals</p>
                  <p className="text-sm">All caught up! Check back later for new requests.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Strategic Importance</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingApprovals.map((businessCase: BusinessCase) => (
                      <TableRow key={businessCase.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{businessCase.requestedByName || 'Unknown'}</div>
                            {businessCase.quoteId && (
                              <div className="text-sm text-muted-foreground">Quote #{businessCase.quoteId}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Percent className="h-3 w-3" />
                            {businessCase.requestedDiscountPercentage}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {businessCase.currency?.symbol || '$'}{businessCase.requestedDiscountAmount?.toFixed(2) || '0.00'}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStrategicImportanceBadge(businessCase.strategicImportance)}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {formatDistanceToNow(new Date(businessCase.createdAt), { addSuffix: true })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Dialog 
                            open={showDetailDialog && selectedBusinessCase?.id === businessCase.id} 
                            onOpenChange={(open) => {
                              setShowDetailDialog(open);
                              if (open) setSelectedBusinessCase(businessCase);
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
                                <DialogTitle>Business Case Review</DialogTitle>
                                <DialogDescription>
                                  Review the details and approve or reject this discount request
                                </DialogDescription>
                              </DialogHeader>
                              
                              {selectedBusinessCase && (
                                <div className="space-y-6">
                                  {/* Request Summary */}
                                  <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                                    <div>
                                      <Label className="text-sm font-medium">Requested Discount</Label>
                                      <div className="flex items-center gap-1 text-lg font-semibold">
                                        <Percent className="h-4 w-4" />
                                        {selectedBusinessCase.requestedDiscountPercentage}
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">Discount Amount</Label>
                                      <div className="flex items-center gap-1 text-lg font-semibold">
                                        <DollarSign className="h-4 w-4" />
                                        {selectedBusinessCase.currency?.symbol || '$'}{selectedBusinessCase.requestedDiscountAmount?.toFixed(2) || '0.00'}
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">Quote Amount</Label>
                                      <div className="flex items-center gap-1">
                                        <DollarSign className="h-4 w-4" />
                                        {selectedBusinessCase.currency?.symbol || '$'}{selectedBusinessCase.currentQuoteAmount.toFixed(2)}
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">Strategic Importance</Label>
                                      <div>{getStrategicImportanceBadge(selectedBusinessCase.strategicImportance)}</div>
                                    </div>
                                  </div>

                                  {/* Business Justification */}
                                  <div>
                                    <Label className="text-sm font-medium">Business Justification</Label>
                                    <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                                      {selectedBusinessCase.businessJustification}
                                    </div>
                                  </div>

                                  {/* Competitor Comparison */}
                                  {selectedBusinessCase.competitorComparison && (
                                    <div>
                                      <Label className="text-sm font-medium">Competitor Comparison</Label>
                                      <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                                        {selectedBusinessCase.competitorComparison}
                                      </div>
                                    </div>
                                  )}

                                  {/* Customer Relationship Value */}
                                  {selectedBusinessCase.customerRelationshipValue && (
                                    <div>
                                      <Label className="text-sm font-medium">Customer Relationship Value</Label>
                                      <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                                        {selectedBusinessCase.customerRelationshipValue}
                                      </div>
                                    </div>
                                  )}

                                  {/* Expected Close Date */}
                                  {selectedBusinessCase.expectedCloseDate && (
                                    <div>
                                      <Label className="text-sm font-medium">Expected Close Date</Label>
                                      <div className="flex items-center gap-1 mt-1">
                                        <Calendar className="h-4 w-4" />
                                        {new Date(selectedBusinessCase.expectedCloseDate).toLocaleDateString()}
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

        {/* All Cases Tab */}
        <TabsContent value="all-cases" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                All Business Cases
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div>Loading business cases...</div>
              ) : businessCases.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No business cases found</p>
                  <p className="text-sm">Business cases will appear here when users request discount approvals.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {businessCases.map((businessCase: BusinessCase) => (
                      <TableRow key={businessCase.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{businessCase.requestedByName || 'Unknown'}</div>
                            {businessCase.quoteId && (
                              <div className="text-sm text-muted-foreground">Quote #{businessCase.quoteId}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Percent className="h-3 w-3" />
                            {businessCase.requestedDiscountPercentage}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {businessCase.currency?.symbol || '$'}{businessCase.requestedDiscountAmount?.toFixed(2) || '0.00'}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(businessCase.status)}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {formatDistanceToNow(new Date(businessCase.createdAt), { addSuffix: true })}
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

          {/* Bulk Approval Dialog */}
          <BulkApprovalDialog
            isOpen={showBulkDialog}
            onClose={() => setShowBulkDialog(false)}
            businessCases={pendingApprovals}
          />
        </div>
      </div>
    </AppLayout>
  );
}