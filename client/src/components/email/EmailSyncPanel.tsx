import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  RefreshCw, 
  MessageSquare, 
  Users, 
  Mail, 
  TrendingUp, 
  Calendar,
  Play,
  Info
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface SyncStats {
  totalEmails: number;
  unreadEmails: number;
  crmContacts: number;
  totalThreads: number;
  totalMessages: number;
  lastSyncAt: string;
}

interface EmailThread {
  thread_id: string;
  message_count: number;
  last_message_at: string;
  participants: string[];
  latest_subject: string;
  unread_count: number;
}

interface ThreadMessage {
  id: number;
  subject: string;
  body: string;
  fromEmail: string;
  fromName?: string;
  toEmails: string[];
  direction: 'sent' | 'received';
  status: string;
  createdAt: string;
}

interface EmailAccount {
  id: number;
  email: string;
  fromName: string;
  isDefault: boolean;
  isActive: boolean;
  lastUsed: string | null;
}

export function EmailSyncPanel() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Fetch email accounts for sync
  const { data: accountsData } = useQuery({
    queryKey: ['/api/email-sync/accounts'],
  });

  // Fetch synchronization statistics
  const { data: syncStats, isLoading: statsLoading } = useQuery<SyncStats>({
    queryKey: ['/api/email-sync/stats'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch email conversations
  const { data: conversations, isLoading: conversationsLoading } = useQuery<EmailThread[]>({
    queryKey: ['/api/email-sync/conversations'],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch specific thread messages
  const { data: threadData, isLoading: threadLoading } = useQuery({
    queryKey: ['/api/email-sync/threads', selectedThread],
    enabled: !!selectedThread,
  });

  // Set primary email account
  const setPrimaryMutation = useMutation({
    mutationFn: (emailAccountId: number) => apiRequest('/api/email-sync/set-primary', {
      method: 'POST',
      body: JSON.stringify({ emailAccountId }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-sync/accounts'] });
    }
  });

  // Start email synchronization
  const startSyncMutation = useMutation({
    mutationFn: () => {
      const accountId = selectedAccount || (accountsData?.accounts?.[0]?.id) || 1;
      return apiRequest('/api/email-sync/start', {
        method: 'POST',
        body: JSON.stringify({ emailAccountId: accountId }),
        headers: { 'Content-Type': 'application/json' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-sync/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
    }
  });

  // Simulate incoming email
  const simulateEmailMutation = useMutation({
    mutationFn: () => apiRequest('/api/email-sync/simulate', {
      method: 'POST',
      body: JSON.stringify({
        fromEmail: 'prospect@company.com',
        subject: 'Follow-up on Lead Discussion',
        body: 'Thank you for the demo yesterday. I would like to proceed with the next steps.'
      }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-sync'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox'] });
    }
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getParticipantEmails = (participants: string[]) => {
    return participants.join(', ');
  };

  const accounts = accountsData?.accounts || [];
  const hasMultipleAccounts = accountsData?.hasMultiple || false;
  const defaultAccount = accounts.find(acc => acc.isDefault);

  return (
    <div className="space-y-6">
      {/* Email Account Selection */}
      {accounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-brand-blue" />
              Email Account Configuration
            </CardTitle>
            <CardDescription>
              {hasMultipleAccounts 
                ? "Multiple email accounts found. Select the primary account for CRM email sync."
                : "Email sync will use your configured email account."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasMultipleAccounts ? (
              <div className="space-y-4">
                <div className="grid gap-3">
                  {accounts.map((account) => (
                    <div 
                      key={account.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        account.isDefault 
                          ? 'border-brand-blue bg-brand-blue/5' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => {
                        setSelectedAccount(account.id);
                        setPrimaryMutation.mutate(account.id);
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{account.email}</div>
                          <div className="text-sm text-gray-600">{account.fromName}</div>
                        </div>
                        {account.isDefault && (
                          <Badge variant="secondary" className="bg-brand-blue text-white">
                            Primary
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Mail className="h-5 w-5 text-gray-600" />
                <div>
                  <div className="font-medium">{accounts[0]?.email}</div>
                  <div className="text-sm text-gray-600">{accounts[0]?.fromName}</div>
                </div>
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Configured
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-brand-blue flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Email Synchronization
          </h2>
          <p className="text-gray-600 text-sm mt-1">
            Manage email threading and automatic synchronization
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => startSyncMutation.mutate()}
            disabled={startSyncMutation.isPending}
            size="sm"
            variant="outline"
          >
            <Play className="h-4 w-4 mr-2" />
            {startSyncMutation.isPending ? 'Starting...' : 'Start Sync'}
          </Button>
          <Button
            onClick={() => simulateEmailMutation.mutate()}
            disabled={simulateEmailMutation.isPending}
            size="sm"
          >
            <Mail className="h-4 w-4 mr-2" />
            {simulateEmailMutation.isPending ? 'Simulating...' : 'Simulate Email'}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="threads">Email Threads</TabsTrigger>
          <TabsTrigger value="sync-status">Sync Status</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Emails</CardTitle>
                <Mail className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? '...' : syncStats?.totalEmails || 0}
                </div>
                <p className="text-xs text-gray-600">
                  {syncStats?.unreadEmails || 0} unread
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Email Threads</CardTitle>
                <MessageSquare className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? '...' : syncStats?.totalThreads || 0}
                </div>
                <p className="text-xs text-gray-600">
                  Conversation groups
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CRM Contacts</CardTitle>
                <Users className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? '...' : syncStats?.crmContacts || 0}
                </div>
                <p className="text-xs text-gray-600">
                  Validated emails
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Last Sync Info */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>Phase 3 Features Active:</strong> Email threading and synchronization are now operational. 
              {syncStats && (
                <span className="block mt-1">
                  Last synchronized: {formatDate(syncStats.lastSyncAt)}
                </span>
              )}
            </AlertDescription>
          </Alert>
        </TabsContent>

        <TabsContent value="threads" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Thread List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Email Conversations</CardTitle>
                <CardDescription>
                  Grouped email threads with participants
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {conversationsLoading ? (
                  <div className="text-center text-gray-500 py-4">Loading threads...</div>
                ) : conversations && conversations.length > 0 ? (
                  conversations.map((thread) => (
                    <div
                      key={thread.thread_id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedThread === thread.thread_id
                          ? 'border-brand-blue bg-brand-blue/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedThread(thread.thread_id)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm truncate flex-1">
                          {thread.latest_subject}
                        </h4>
                        {thread.unread_count > 0 && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            {thread.unread_count} new
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-xs text-gray-600 space-y-1">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-3 w-3" />
                          {thread.message_count} messages
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-3 w-3" />
                          {getParticipantEmails(thread.participants)}
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3 w-3" />
                          {formatDate(thread.last_message_at)}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    No email threads found
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Thread Messages */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  {selectedThread ? 'Thread Messages' : 'Select Thread'}
                </CardTitle>
                <CardDescription>
                  {selectedThread 
                    ? `Conversation history for thread ${selectedThread.substring(0, 8)}...`
                    : 'Choose a thread to view conversation history'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedThread ? (
                  threadLoading ? (
                    <div className="text-center text-gray-500 py-4">Loading messages...</div>
                  ) : threadData && (threadData as any).messages ? (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {((threadData as any).messages as ThreadMessage[]).map((message: ThreadMessage) => (
                        <div
                          key={message.id}
                          className={`p-3 rounded-lg border ${
                            message.direction === 'sent'
                              ? 'border-blue-200 bg-blue-50 ml-4'
                              : 'border-gray-200 bg-gray-50 mr-4'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant={message.direction === 'sent' ? 'default' : 'secondary'}
                                className="text-xs"
                              >
                                {message.direction}
                              </Badge>
                              <span className="text-xs font-medium">
                                {message.fromName || message.fromEmail}
                              </span>
                            </div>
                            <span className="text-xs text-gray-500">
                              {formatDate(message.createdAt)}
                            </span>
                          </div>
                          
                          <h5 className="font-medium text-sm mb-1">{message.subject}</h5>
                          <p className="text-xs text-gray-600 line-clamp-3">
                            {message.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 py-4">
                      No messages in this thread
                    </div>
                  )
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    Select an email thread to view messages
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sync-status" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Synchronization Status
              </CardTitle>
              <CardDescription>
                Monitor email sync performance and CRM integration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-sm font-medium">Sync Status</span>
                  <Badge variant="outline" className="text-green-600 border-green-200">
                    Active
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <span className="text-sm font-medium">Threading</span>
                  <Badge variant="outline" className="text-blue-600 border-blue-200">
                    Enabled
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <span className="text-sm font-medium">CRM Validation</span>
                  <Badge variant="outline" className="text-purple-600 border-purple-200">
                    Enforced
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <span className="text-sm font-medium">Last Sync</span>
                  <span className="text-sm text-gray-600">
                    {syncStats ? formatDate(syncStats.lastSyncAt) : 'Never'}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <h4 className="font-medium text-sm">Phase 3 Capabilities</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    IMAP/POP3 email synchronization
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    Automatic email threading by conversation
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    CRM-only email filtering and validation
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    Background sync with contact matching
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    Thread-based conversation management
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}