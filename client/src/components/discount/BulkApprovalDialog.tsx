import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  ThumbsUp, 
  ThumbsDown, 
  Users, 
  FileText,
  AlertTriangle,
  CheckCircle,
  Percent,
  User
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface BusinessCase {
  id: number;
  requestedByName: string;
  requestedDiscountPercentage: string;
  requestedDiscountAmount?: number;
  businessJustification: string;
  strategicImportance: 'high' | 'medium' | 'low';
  createdAt: string;
  quoteId?: number;
}

interface BulkApprovalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  businessCases: BusinessCase[];
}

export function BulkApprovalDialog({ isOpen, onClose, businessCases }: BulkApprovalDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedCases, setSelectedCases] = useState<number[]>([]);
  const [bulkComments, setBulkComments] = useState('');
  const [decision, setDecision] = useState<'approved' | 'rejected' | null>(null);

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

  // Bulk approval mutation
  const bulkApprovalMutation = useMutation({
    mutationFn: ({ businessCaseIds, decision, comments }: {
      businessCaseIds: number[];
      decision: 'approved' | 'rejected';
      comments?: string;
    }) => apiRequest('/api/discount-management/bulk-approve', {
      method: 'POST',
      body: JSON.stringify({
        businessCaseIds,
        approverId: currentUser?.id,
        decision,
        comments
      }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['business-cases'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      onClose();
      setSelectedCases([]);
      setBulkComments('');
      setDecision(null);
      toast({ 
        title: `Bulk ${decision} completed successfully`,
        description: `${selectedCases.length} business cases have been ${decision}`
      });
    },
    onError: () => {
      toast({ 
        title: 'Error processing bulk approval', 
        variant: 'destructive' 
      });
    }
  });

  const handleSelectCase = (caseId: number, checked: boolean) => {
    if (checked) {
      setSelectedCases(prev => [...prev, caseId]);
    } else {
      setSelectedCases(prev => prev.filter(id => id !== caseId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCases(businessCases.map(bc => bc.id));
    } else {
      setSelectedCases([]);
    }
  };

  const handleBulkAction = (actionDecision: 'approved' | 'rejected') => {
    if (selectedCases.length === 0) {
      toast({ title: 'Please select at least one business case', variant: 'destructive' });
      return;
    }

    setDecision(actionDecision);
    bulkApprovalMutation.mutate({
      businessCaseIds: selectedCases,
      decision: actionDecision,
      comments: bulkComments.trim() || undefined
    });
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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Bulk Approval
          </DialogTitle>
          <DialogDescription>
            Select business cases to approve or reject in bulk
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto max-h-[50vh]">
          {/* Selection Summary */}
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedCases.length === businessCases.length}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm font-medium">
                Select All ({selectedCases.length} of {businessCases.length} selected)
              </span>
            </div>
            {selectedCases.length > 0 && (
              <Badge variant="outline">
                {selectedCases.length} case{selectedCases.length !== 1 ? 's' : ''} selected
              </Badge>
            )}
          </div>

          {/* Business Cases Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Select</TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Justification</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {businessCases.map((businessCase) => (
                  <TableRow key={businessCase.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedCases.includes(businessCase.id)}
                        onCheckedChange={(checked) => 
                          handleSelectCase(businessCase.id, checked as boolean)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{businessCase.requestedByName}</div>
                        {businessCase.quoteId && (
                          <div className="text-sm text-muted-foreground">
                            Quote #{businessCase.quoteId}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Percent className="h-3 w-3" />
                        {businessCase.requestedDiscountPercentage}%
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
                    <TableCell className="max-w-xs">
                      <div className="text-sm truncate" title={businessCase.businessJustification}>
                        {businessCase.businessJustification.length > 50 
                          ? `${businessCase.businessJustification.substring(0, 50)}...`
                          : businessCase.businessJustification
                        }
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Bulk Comments */}
          <div>
            <Label htmlFor="bulkComments">Bulk Comments (Optional)</Label>
            <Textarea
              id="bulkComments"
              value={bulkComments}
              onChange={(e) => setBulkComments(e.target.value)}
              placeholder="Add comments that will apply to all selected business cases..."
              className="mt-2"
            />
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => handleBulkAction('rejected')}
            disabled={bulkApprovalMutation.isPending || selectedCases.length === 0}
            className="border-red-200 text-red-700 hover:bg-red-50"
          >
            <ThumbsDown className="h-4 w-4 mr-2" />
            Reject Selected ({selectedCases.length})
          </Button>
          <Button
            onClick={() => handleBulkAction('approved')}
            disabled={bulkApprovalMutation.isPending || selectedCases.length === 0}
            className="bg-green-600 hover:bg-green-700"
          >
            <ThumbsUp className="h-4 w-4 mr-2" />
            Approve Selected ({selectedCases.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}