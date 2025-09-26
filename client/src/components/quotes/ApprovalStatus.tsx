import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  FileText,
  User,
  MessageSquare,
  ArrowRight,
  Percent,
  DollarSign
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ApprovalStatusProps {
  quoteId: number;
  currencySymbol?: string;
}

interface BusinessCaseWithApprovals {
  id: number;
  requestedDiscountPercentage: string;
  requestedDiscountAmount?: number;
  businessJustification: string;
  strategicImportance: 'high' | 'medium' | 'low';
  status: 'pending' | 'approved' | 'rejected' | 'escalated';
  createdAt: string;
  requestedByName?: string;
  approvals: Array<{
    id: number;
    approverId: number;
    approverName: string;
    status: 'pending' | 'approved' | 'rejected';
    comments?: string;
    createdAt: string;
  }>;
}

export function ApprovalStatus({ quoteId, currencySymbol = '$' }: ApprovalStatusProps) {
  // Fetch business cases for this quote
  const { data: businessCases = [], isLoading } = useQuery({
    queryKey: ['quote-business-cases', quoteId],
    queryFn: () => apiRequest(`/api/discount-management/business-cases/quote/${quoteId}`)
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Discount Approvals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Loading approval status...</div>
        </CardContent>
      </Card>
    );
  }

  if (businessCases.length === 0) {
    return null; // Don't show anything if no approval requests
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="outline" className="text-yellow-600 border-yellow-600">
            <Clock className="h-3 w-3 mr-1" />
            Pending Approval
          </Badge>
        );
      case 'approved':
        return (
          <Badge variant="outline" className="text-green-600 border-green-600">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="text-red-600 border-red-600">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      case 'escalated':
        return (
          <Badge variant="outline" className="text-orange-600 border-orange-600">
            <AlertCircle className="h-3 w-3 mr-1" />
            Escalated
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getApprovalStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600">Pending</Badge>;
      case 'approved':
        return <Badge variant="outline" className="text-green-600">Approved</Badge>;
      case 'rejected':
        return <Badge variant="outline" className="text-red-600">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStrategicImportanceBadge = (importance: string) => {
    switch (importance) {
      case 'high':
        return <Badge variant="destructive">High Priority</Badge>;
      case 'medium':
        return <Badge variant="secondary">Medium Priority</Badge>;
      case 'low':
        return <Badge variant="outline">Low Priority</Badge>;
      default:
        return <Badge variant="outline">{importance}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Discount Approval Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {businessCases.map((businessCase: BusinessCaseWithApprovals) => (
          <div key={businessCase.id} className="border rounded-lg p-4 space-y-4">
            {/* Business Case Header */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1 font-medium">
                    <Percent className="h-4 w-4" />
                    {businessCase.requestedDiscountPercentage} Discount Request
                  </div>
                  {businessCase.requestedDiscountAmount && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <DollarSign className="h-3 w-3" />
                      {currencySymbol}{businessCase.requestedDiscountAmount.toFixed(2)}
                    </div>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">
                  Requested by {businessCase.requestedByName || 'Unknown'} • {formatDistanceToNow(new Date(businessCase.createdAt), { addSuffix: true })}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStrategicImportanceBadge(businessCase.strategicImportance)}
                {getStatusBadge(businessCase.status)}
              </div>
            </div>

            {/* Business Justification */}
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-sm font-medium mb-1">Business Justification</div>
              <div className="text-sm text-muted-foreground">
                {businessCase.businessJustification}
              </div>
            </div>

            {/* Approval Chain */}
            {businessCase.approvals.length > 0 && (
              <div>
                <div className="text-sm font-medium mb-3">Approval Chain</div>
                <div className="space-y-2">
                  {businessCase.approvals.map((approval, index) => (
                    <div key={approval.id} className="flex items-center gap-3">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{approval.approverName}</span>
                        {getApprovalStatusBadge(approval.status)}
                      </div>
                      
                      {approval.status !== 'pending' && (
                        <div className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(approval.createdAt), { addSuffix: true })}
                        </div>
                      )}
                      
                      {index < businessCase.approvals.length - 1 && approval.status === 'approved' && (
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Approval Comments */}
            {businessCase.approvals.some(a => a.comments) && (
              <div>
                <div className="text-sm font-medium mb-2">Comments</div>
                <div className="space-y-2">
                  {businessCase.approvals
                    .filter(a => a.comments)
                    .map((approval) => (
                      <div key={approval.id} className="flex items-start gap-2 p-2 bg-muted rounded">
                        <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium">{approval.approverName}</div>
                          <div className="text-sm text-muted-foreground">{approval.comments}</div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Action Message */}
            {businessCase.status === 'pending' && (
              <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <Clock className="h-4 w-4 text-yellow-600" />
                <span className="text-sm text-yellow-800">
                  This quote is locked pending discount approval. Normal quote operations will resume once approved.
                </span>
              </div>
            )}

            {businessCase.status === 'approved' && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-800">
                  Discount approved! You can now finalize and send this quote.
                </span>
              </div>
            )}

            {businessCase.status === 'rejected' && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <XCircle className="h-4 w-4 text-red-600" />
                <span className="text-sm text-red-800">
                  Discount request rejected. Please review the approval comments and adjust the quote accordingly.
                </span>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}