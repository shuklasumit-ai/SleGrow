import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { User, Calendar, Clock, UserCheck, UserX, History } from 'lucide-react';
import { format } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

interface AccountOwner {
  owner: User | null;
  ownershipHistory: any | null;
}

interface OwnershipHistory {
  id: number;
  ownerId: number;
  assignedAt: string;
  removedAt: string | null;
  assignedBy: number;
  removedBy: number | null;
  reason: string;
  notes: string | null;
  ownerName: string;
  assignedByName: string;
  removedByName?: string;
}

interface AccountOwnerDialogProps {
  accountId: number;
  accountName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function AccountOwnerDialog({ accountId, accountName, isOpen, onClose }: AccountOwnerDialogProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch current account owner
  const { data: currentOwner, isLoading: loadingOwner } = useQuery<AccountOwner>({
    queryKey: [`/api/accounts/${accountId}/current-owner`],
    enabled: isOpen && !!accountId,
  });

  // Fetch all users for assignment
  const { data: users = [], isLoading: loadingUsers } = useQuery<User[]>({
    queryKey: ['/api/users'],
    enabled: isOpen,
  });

  // Fetch ownership history
  const { data: ownershipHistory = [], isLoading: loadingHistory } = useQuery<OwnershipHistory[]>({
    queryKey: [`/api/accounts/${accountId}/ownership-history`],
    enabled: isOpen && showHistory && !!accountId,
  });

  // Assign owner mutation
  const assignOwnerMutation = useMutation({
    mutationFn: async (data: { ownerId: number; reason?: string; notes?: string }) => {
      return apiRequest(`/api/accounts/${accountId}/assign-owner`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Account owner assigned successfully' });
      queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/current-owner`] });
      queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/ownership-history`] });
      queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/complete`] });
      queryClient.invalidateQueries({ queryKey: ['/api/accounts'] });
      resetForm();
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to assign account owner', variant: 'destructive' });
    },
  });

  // Remove owner mutation
  const removeOwnerMutation = useMutation({
    mutationFn: async (data: { reason?: string; notes?: string }) => {
      return apiRequest(`/api/accounts/${accountId}/remove-owner`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Account owner removed successfully' });
      queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/current-owner`] });
      queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/ownership-history`] });
      queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/complete`] });
      queryClient.invalidateQueries({ queryKey: ['/api/accounts'] });
      resetForm();
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to remove account owner', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setSelectedUserId('');
    setReason('');
    setNotes('');
  };

  const handleAssignOwner = () => {
    if (!selectedUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }

    assignOwnerMutation.mutate({
      ownerId: parseInt(selectedUserId),
      reason: reason || undefined,
      notes: notes || undefined,
    });
  };

  const handleRemoveOwner = () => {
    removeOwnerMutation.mutate({
      reason: reason || undefined,
      notes: notes || undefined,
    });
  };

  // Filter users - exclude admins and sales heads for better UX
  const availableUsers = users.filter(user => 
    user.role !== 'admin' && user.role !== 'sales_head'
  );

  const isPending = assignOwnerMutation.isPending || removeOwnerMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-brand-blue">
            <User className="w-5 h-5" />
            Account Owner Management - {accountName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-6 h-[70vh]">
          {/* Main Content */}
          <div className="flex-1 space-y-6">
            {/* Current Owner Status */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-gray-600">Current Account Owner</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingOwner ? (
                  <div className="text-sm text-gray-500">Loading current owner...</div>
                ) : currentOwner?.owner ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-brand-blue text-white rounded-full flex items-center justify-center font-medium">
                        {currentOwner.owner.firstName && currentOwner.owner.lastName 
                          ? `${currentOwner.owner.firstName.charAt(0)}${currentOwner.owner.lastName.charAt(0)}`.toUpperCase()
                          : currentOwner.owner.username.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">
                          {currentOwner.owner.firstName && currentOwner.owner.lastName 
                            ? `${currentOwner.owner.firstName} ${currentOwner.owner.lastName}` 
                            : currentOwner.owner.username}
                        </div>
                        <div className="text-sm text-gray-500">{currentOwner.owner.email}</div>
                        <Badge variant="secondary" className="text-xs">
                          {currentOwner.owner.role.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                    {currentOwner.ownershipHistory && (
                      <div className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Assigned: {format(new Date(currentOwner.ownershipHistory.assignedAt), 'MMM dd, yyyy at HH:mm')}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 flex items-center gap-2">
                    <UserX className="w-4 h-4" />
                    No owner assigned
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Assignment Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-gray-600">
                  {currentOwner?.owner ? 'Reassign Owner' : 'Assign Owner'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="user-select">Select User</Label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a user to assign as owner" />
                    </SelectTrigger>
                    <SelectContent>
                      {loadingUsers ? (
                        <SelectItem value="loading" disabled>Loading users...</SelectItem>
                      ) : (
                        availableUsers.map((user) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs">
                                {user.firstName && user.lastName 
                                  ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
                                  : user.username.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-medium">
                                  {user.firstName && user.lastName 
                                    ? `${user.firstName} ${user.lastName}` 
                                    : user.username}
                                </div>
                                <div className="text-xs text-gray-500">{user.role.replace('_', ' ')}</div>
                              </div>
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="reason">Reason (Optional)</Label>
                  <Input
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason for assignment/change"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes about this assignment"
                    rows={3}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={handleAssignOwner}
                    disabled={!selectedUserId || isPending}
                    className="bg-brand-blue hover:bg-brand-blue/90"
                  >
                    <UserCheck className="w-4 h-4 mr-2" />
                    {currentOwner?.owner ? 'Reassign Owner' : 'Assign Owner'}
                  </Button>

                  {currentOwner?.owner && (
                    <Button
                      onClick={handleRemoveOwner}
                      disabled={isPending}
                      variant="destructive"
                    >
                      <UserX className="w-4 h-4 mr-2" />
                      Remove Owner
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* History Panel */}
          <div className="w-96 border-l pl-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-700 flex items-center gap-2">
                <History className="w-4 h-4" />
                Ownership History
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHistory(!showHistory)}
              >
                {showHistory ? 'Hide' : 'Show'}
              </Button>
            </div>

            {showHistory && (
              <ScrollArea className="h-[calc(100%-60px)]">
                {loadingHistory ? (
                  <div className="text-sm text-gray-500">Loading history...</div>
                ) : (!ownershipHistory || ownershipHistory.length === 0) ? (
                  <div className="text-sm text-gray-500 p-4 text-center border border-dashed border-gray-300 rounded-lg">
                    <History className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                    <div className="font-medium">No ownership history</div>
                    <div className="text-xs mt-1">This account has never been assigned an owner</div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {ownershipHistory.map((record) => (
                      <Card key={record.id} className="p-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="font-medium text-sm">{record.ownerName}</div>
                            <Badge variant={record.removedAt ? "secondary" : "default"} className="text-xs">
                              {record.removedAt ? 'Past Owner' : 'Current Owner'}
                            </Badge>
                          </div>
                          
                          <div className="text-xs text-gray-500 space-y-1">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Assigned: {record.assignedAt ? format(new Date(record.assignedAt), 'MMM dd, yyyy') : 'Date not available'}
                            </div>
                            {record.removedAt && (
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Removed: {format(new Date(record.removedAt), 'MMM dd, yyyy')}
                              </div>
                            )}
                            <div>By: {record.assignedByName}</div>
                            {record.removedByName && <div>Removed by: {record.removedByName}</div>}
                          </div>

                          {record.reason && (
                            <div className="text-xs bg-gray-50 p-2 rounded">
                              <div className="font-medium">Reason:</div>
                              <div>{record.reason}</div>
                            </div>
                          )}

                          {record.notes && (
                            <div className="text-xs bg-blue-50 p-2 rounded">
                              <div className="font-medium">Notes:</div>
                              <div>{record.notes}</div>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}