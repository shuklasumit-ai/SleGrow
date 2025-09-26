import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Archive, Eye, Filter, Search, Download, Calendar, User, Activity, AlertCircle } from 'lucide-react';

interface AuditLog {
  id: number;
  userId: number | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: any;
  oldValues: any;
  newValues: any;
  ipAddress: string | null;
  userAgent: string | null;
  isArchived: boolean;
  createdAt: string;
}

export default function AuditLogConsole() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedLogs, setSelectedLogs] = useState<number[]>([]);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [filters, setFilters] = useState({
    entity: 'all',
    entityId: '',
    userId: '',
    action: 'all',
    startDate: '',
    endDate: '',
  });
  const [showArchived, setShowArchived] = useState(false);
  const [limit, setLimit] = useState(100);
  const [offset, setOffset] = useState(0);

  // Build query params for filtering
  const queryParams = new URLSearchParams();
  if (filters.entity) queryParams.append('entity', filters.entity);
  if (filters.entityId) queryParams.append('entityId', filters.entityId);
  if (filters.userId) queryParams.append('userId', filters.userId);
  queryParams.append('limit', limit.toString());
  queryParams.append('offset', offset.toString());

  // Fetch audit logs
  const { data: logs = [], isLoading } = useQuery({
    queryKey: showArchived 
      ? ['/api/audit-logs/archived'] 
      : [`/api/audit-logs${queryParams.toString() ? '?' + queryParams.toString() : ''}`],
  });

  // Archive logs mutation
  const archiveLogsMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      const response = await fetch('/api/audit-logs/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (!response.ok) throw new Error('Failed to archive logs');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/audit-logs'] });
      setSelectedLogs([]);
      toast({
        title: 'Logs Archived',
        description: `${selectedLogs.length} audit logs have been archived successfully.`,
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

  const handleSelectLog = (logId: number, checked: boolean) => {
    if (checked) {
      setSelectedLogs([...selectedLogs, logId]);
    } else {
      setSelectedLogs(selectedLogs.filter(id => id !== logId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedLogs(logs.map((log: AuditLog) => log.id));
    } else {
      setSelectedLogs([]);
    }
  };

  const handleViewLog = (log: AuditLog) => {
    setSelectedLog(log);
    setIsViewDialogOpen(true);
  };

  const handleArchiveSelected = () => {
    if (selectedLogs.length === 0) {
      toast({
        title: 'No Selection',
        description: 'Please select audit logs to archive.',
        variant: 'destructive',
      });
      return;
    }
    archiveLogsMutation.mutate(selectedLogs);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value });
    setOffset(0); // Reset pagination
  };

  const clearFilters = () => {
    setFilters({
      entity: 'all',
      entityId: '',
      userId: '',
      action: 'all',
      startDate: '',
      endDate: '',
    });
    setOffset(0);
  };

  const exportLogs = () => {
    const csvContent = [
      ['ID', 'User ID', 'Action', 'Entity', 'Entity ID', 'IP Address', 'Created At'].join(','),
      ...logs.map((log: AuditLog) => 
        [
          log.id,
          log.userId || '',
          log.action,
          log.entity,
          log.entityId || '',
          log.ipAddress || '',
          new Date(log.createdAt).toISOString()
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'create': return 'bg-green-500';
      case 'update': return 'bg-blue-500';
      case 'delete': return 'bg-red-500';
      case 'login': return 'bg-purple-500';
      case 'logout': return 'bg-gray-500';
      case 'test_email': return 'bg-yellow-500';
      default: return 'bg-gray-400';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'create': return '➕';
      case 'update': return '✏️';
      case 'delete': return '🗑️';
      case 'login': return '🔑';
      case 'logout': return '🚪';
      case 'test_email': return '📧';
      default: return '📋';
    }
  };

  if (isLoading) {
    return <div className="p-6">Loading audit logs...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Audit Log Console</h3>
          <p className="text-sm text-muted-foreground">
            Monitor and review all system activities with comprehensive logging
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={exportLogs}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setShowArchived(!showArchived)}
          >
            <Archive className="h-4 w-4 mr-2" />
            {showArchived ? 'Show Active' : 'Show Archived'}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="entity">Entity</Label>
              <Select value={filters.entity} onValueChange={(value) => handleFilterChange('entity', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All entities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All entities</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="email_provider">Email Provider</SelectItem>
                  <SelectItem value="email_account">Email Account</SelectItem>
                  <SelectItem value="domain">Domain</SelectItem>
                  <SelectItem value="auth">Authentication</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="action">Action</Label>
              <Select value={filters.action} onValueChange={(value) => handleFilterChange('action', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All actions</SelectItem>
                  <SelectItem value="create">Create</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="update">Update</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                  <SelectItem value="login">Login</SelectItem>
                  <SelectItem value="logout">Logout</SelectItem>
                  <SelectItem value="test_email">Test Email</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                placeholder="Enter user ID"
                value={filters.userId}
                onChange={(e) => handleFilterChange('userId', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="entityId">Entity ID</Label>
              <Input
                id="entityId"
                placeholder="Enter entity ID"
                value={filters.entityId}
                onChange={(e) => handleFilterChange('entityId', e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button variant="outline" onClick={clearFilters}>
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {!showArchived && selectedLogs.length > 0 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {selectedLogs.length} log(s) selected
              </span>
              <Button 
                onClick={handleArchiveSelected}
                disabled={archiveLogsMutation.isPending}
              >
                <Archive className="h-4 w-4 mr-2" />
                Archive Selected
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              {showArchived ? 'Archived' : 'Active'} Audit Logs
            </CardTitle>
            {!showArchived && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="select-all"
                  checked={selectedLogs.length === logs.length && logs.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <Label htmlFor="select-all">Select All</Label>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {logs.map((log: AuditLog) => (
              <div key={log.id} className="border rounded-lg p-4 hover:bg-muted/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {!showArchived && (
                      <Checkbox
                        checked={selectedLogs.includes(log.id)}
                        onCheckedChange={(checked) => handleSelectLog(log.id, checked as boolean)}
                      />
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getActionIcon(log.action)}</span>
                      <div className={`w-2 h-2 rounded-full ${getActionColor(log.action)}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{log.action}</Badge>
                        <Badge variant="secondary">{log.entity}</Badge>
                        {log.entityId && (
                          <Badge variant="outline">ID: {log.entityId}</Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {log.userId && (
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            User {log.userId}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {new Date(log.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewLog(log)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {log.details && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
                  </div>
                )}
              </div>
            ))}

            {logs.length === 0 && (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {showArchived ? 'No archived audit logs found.' : 'No audit logs found.'}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* View Log Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Audit Log Details</DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Log ID</Label>
                  <p className="font-medium">{selectedLog.id}</p>
                </div>
                <div>
                  <Label>User ID</Label>
                  <p className="font-medium">{selectedLog.userId || 'System'}</p>
                </div>
                <div>
                  <Label>Action</Label>
                  <div className="flex items-center gap-2">
                    <span>{getActionIcon(selectedLog.action)}</span>
                    <Badge>{selectedLog.action}</Badge>
                  </div>
                </div>
                <div>
                  <Label>Entity</Label>
                  <Badge variant="secondary">{selectedLog.entity}</Badge>
                </div>
                <div>
                  <Label>Entity ID</Label>
                  <p className="font-medium">{selectedLog.entityId || 'N/A'}</p>
                </div>
                <div>
                  <Label>Created At</Label>
                  <p className="font-medium">{new Date(selectedLog.createdAt).toLocaleString()}</p>
                </div>
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>IP Address</Label>
                  <p className="font-medium">{selectedLog.ipAddress || 'N/A'}</p>
                </div>
                <div>
                  <Label>Status</Label>
                  <Badge variant={selectedLog.isArchived ? 'secondary' : 'default'}>
                    {selectedLog.isArchived ? 'Archived' : 'Active'}
                  </Badge>
                </div>
              </div>

              {selectedLog.details && (
                <>
                  <Separator />
                  <div>
                    <Label>Details</Label>
                    <div className="mt-2 p-3 bg-muted rounded text-sm max-h-32 overflow-y-auto">
                      {typeof selectedLog.details === 'string' 
                        ? selectedLog.details 
                        : JSON.stringify(selectedLog.details, null, 2)}
                    </div>
                  </div>
                </>
              )}

              {selectedLog.oldValues && (
                <>
                  <Separator />
                  <div>
                    <Label>Previous Values</Label>
                    <div className="mt-2 p-3 bg-muted rounded text-sm max-h-32 overflow-y-auto">
                      <div className="text-muted-foreground">
                        🔒 Sensitive data is masked for security. 
                        {Object.keys(selectedLog.oldValues).length} fields were modified.
                      </div>
                    </div>
                  </div>
                </>
              )}

              {selectedLog.newValues && (
                <>
                  <Separator />
                  <div>
                    <Label>New Values</Label>
                    <div className="mt-2 p-3 bg-muted rounded text-sm max-h-32 overflow-y-auto">
                      <div className="text-muted-foreground">
                        🔒 Sensitive data is masked for security. 
                        {Object.keys(selectedLog.newValues).length} fields were updated.
                      </div>
                    </div>
                  </div>
                </>
              )}

              {selectedLog.userAgent && (
                <>
                  <Separator />
                  <div>
                    <Label>User Agent</Label>
                    <p className="text-sm font-mono bg-muted p-2 rounded">
                      {selectedLog.userAgent}
                    </p>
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