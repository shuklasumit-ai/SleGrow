import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Mail, Search, Filter, MoreVertical, Reply, Forward, 
  Archive, Trash2, Star, Clock, User, Building, 
  ChevronDown, Settings, RefreshCw, Plus, ChevronLeft, ChevronRight,
  StarOff, Check, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { EnterpriseEmailComposer } from './EnterpriseEmailComposer';

interface EmailMessage {
  id: number;
  subject: string;
  fromEmail: string;
  fromName?: string;
  toEmails: string[];
  body: string;
  htmlBody?: string;
  direction: 'sent' | 'received';
  status: 'read' | 'unread';
  createdAt: string;
  threadId?: string;
  contactId?: number;
  leadId?: number;
}

interface EmailThread {
  threadId: string;
  subject: string;
  lastMessage: EmailMessage;
  messageCount: number;
  unreadCount: number;
  participants: string[];
}

export function EnterpriseEmailInbox() {
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');

  // Clean email content renderer with thread separation
  const renderEmailContent = (message: EmailMessage) => {
    if (message.htmlBody) {
      return (
        <div
          className="email-html-content"
          dangerouslySetInnerHTML={{ 
            __html: sanitizeHtmlContent(message.htmlBody) 
          }}
          style={{
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            lineHeight: '1.6',
            color: '#374151'
          }}
        />
      );
    }

    // Handle thread separation for plain text emails
    const content = message.body || 'No content available';
    if (!content.includes('---THREAD_SEPARATOR---')) {
      return <div className="whitespace-pre-wrap">{content}</div>;
    }

    const parts = content.split('---THREAD_SEPARATOR---');
    return (
      <div>
        {parts.map((part, index) => {
          const trimmedPart = part.trim();
          if (!trimmedPart) return null;
          
          if (index === 0) {
            return (
              <div key={index} className="whitespace-pre-wrap">
                {trimmedPart}
              </div>
            );
          } else {
            return (
              <div key={index} className="mt-4 pt-4 border-t border-gray-200">
                <div className="text-xs text-gray-500 mb-2">
                  ···
                </div>
                <div className="whitespace-pre-wrap text-gray-700 text-sm">
                  {trimmedPart}
                </div>
              </div>
            );
          }
        }).filter(Boolean)}
      </div>
    );
  };

  // HTML sanitization function
  const sanitizeHtmlContent = (html: string): string => {
    // Basic HTML sanitization - remove dangerous elements but preserve formatting
    let clean = html;
    
    // Remove script and style tags
    clean = clean.replace(/<script[^>]*>.*?<\/script>/gi, '');
    clean = clean.replace(/<style[^>]*>.*?<\/style>/gi, '');
    
    // Remove potentially dangerous attributes
    clean = clean.replace(/javascript:/gi, '');
    clean = clean.replace(/on\w+\s*=/gi, '');
    
    // Decode common HTML entities that might be double-encoded
    clean = clean.replace(/=3D/g, '=');
    clean = clean.replace(/&quot;/g, '"');
    clean = clean.replace(/&amp;/g, '&');
    clean = clean.replace(/&lt;/g, '<');
    clean = clean.replace(/&gt;/g, '>');
    
    return clean;
  };
  const [emailComposer, setEmailComposer] = useState<{
    isOpen: boolean;
    type: 'reply' | 'forward' | 'compose';
    originalMessage?: EmailMessage;
  }>({ isOpen: false, type: 'compose' });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showFilterDialog, setShowFilterDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState<{ show: boolean; messageId?: number; threadId?: string }>({ show: false });
  const [starredMessages, setStarredMessages] = useState<Set<number>>(new Set());
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch email messages
  const { data: messages, isLoading: messagesLoading } = useQuery<EmailMessage[]>({
    queryKey: ['/api/inbox/messages', { search: searchQuery, status: statusFilter, sort: sortBy }],
    refetchInterval: 15000,
  });

  // Fetch unread count
  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['/api/inbox/unread-count'],
    refetchInterval: 10000,
  });

  // Fetch email accounts for sync display
  const { data: emailAccounts } = useQuery({
    queryKey: ['/api/email-sync/accounts'],
    refetchInterval: 30000,
  }) as { data?: { accounts: Array<{ id: number; email: string; fromName: string; isDefault: boolean; isActive: boolean; }> } };

  // Real email sync mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/email-sync/start-real-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to start email sync');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Email sync completed",
        description: `Successfully synced ${data.newMessages || 0} new messages`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
    },
  });

  // Mark message as read/unread mutation
  const markAsReadMutation = useMutation({
    mutationFn: async ({ messageId, status }: { messageId: number; status: 'read' | 'unread' }) => {
      if (status === 'read') {
        const response = await fetch(`/api/inbox/message/${messageId}/read`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!response.ok) throw new Error('Failed to mark message as read');
        return response.json();
      } else {
        // For unread, we need to add an endpoint or handle it differently
        // For now, we'll simulate the functionality
        toast({
          title: "Feature coming soon",
          description: "Mark as unread functionality will be available soon",
        });
        return Promise.resolve({});
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
      // Only show toast for explicit mark as unread actions, not automatic read marking
      if (variables.status === 'unread') {
        toast({
          title: `Message marked as ${variables.status}`,
          description: `Successfully updated message status`,
        });
      }
    },
  });

  // Archive message mutation
  const archiveMutation = useMutation({
    mutationFn: async (messageId: number) => {
      const response = await fetch(`/api/inbox/message/${messageId}/archive`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to archive message');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
      toast({
        title: "Message archived",
        description: "Message has been moved to archive",
      });
    },
  });

  // Delete message mutation
  const deleteMutation = useMutation({
    mutationFn: async (messageId: number) => {
      const response = await fetch(`/api/inbox/message/${messageId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete message');
      return response.json();
    },
    onSuccess: () => {
      setShowDeleteDialog({ show: false });
      setSelectedThread(null);
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
      toast({
        title: "Message deleted",
        description: "Message has been permanently deleted",
      });
    },
  });

  // Star/unstar message functions
  const toggleStar = (messageId: number) => {
    const newStarred = new Set(starredMessages);
    if (newStarred.has(messageId)) {
      newStarred.delete(messageId);
    } else {
      newStarred.add(messageId);
    }
    setStarredMessages(newStarred);
    // No toast notification for starring - it's a quick visual action
  };

  // Group messages into threads
  const threads = messages?.reduce((acc, message) => {
    const threadId = message.threadId || `single-${message.id}`;
    if (!acc[threadId]) {
      acc[threadId] = {
        threadId,
        subject: message.subject,
        lastMessage: message,
        messageCount: 0,
        unreadCount: 0,
        participants: [],
      };
    }
    acc[threadId].messageCount++;
    if (message.status === 'unread') acc[threadId].unreadCount++;
    if (new Date(message.createdAt) > new Date(acc[threadId].lastMessage.createdAt)) {
      acc[threadId].lastMessage = message;
    }
    // Add unique participants
    if (!acc[threadId].participants.includes(message.fromEmail)) {
      acc[threadId].participants.push(message.fromEmail);
    }
    return acc;
  }, {} as Record<string, EmailThread>) || {};

  const threadList = Object.values(threads).sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime();
    }
    return new Date(a.lastMessage.createdAt).getTime() - new Date(b.lastMessage.createdAt).getTime();
  });

  const filteredThreads = threadList.filter(thread => {
    if (statusFilter === 'unread' && thread.unreadCount === 0) return false;
    if (statusFilter === 'read' && thread.unreadCount > 0) return false;
    if (searchQuery && !thread.subject.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !thread.participants.some(p => p.toLowerCase().includes(searchQuery.toLowerCase()))) {
      return false;
    }
    return true;
  });

  const selectedThreadMessages = selectedThread ? 
    messages?.filter(m => (m.threadId || `single-${m.id}`) === selectedThread) || [] : [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString();
  };

  const primaryAccount = emailAccounts?.accounts?.find((acc: any) => acc.isDefault) || emailAccounts?.accounts?.[0];

  return (
    <div className="h-full flex bg-gray-50">
      {/* Left Sidebar - Filters & Navigation */}
      <div className={`${sidebarCollapsed ? 'w-12' : 'w-64'} bg-white border-r border-gray-200 flex flex-col transition-all duration-300`}>
        <div className={sidebarCollapsed ? "p-2 border-b border-gray-200" : "p-4 border-b border-gray-200"}>
          {sidebarCollapsed ? (
            <div className="flex flex-col items-center space-y-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand sidebar"
                className="w-8 h-8 p-0"
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
              <div className="writing-mode-vertical flex items-center justify-center py-2">
                <span 
                  className="text-xs text-muted-foreground whitespace-nowrap"
                  style={{ 
                    writingMode: 'vertical-rl', 
                    textOrientation: 'mixed',
                    letterSpacing: '0.05em',
                    fontSize: '10px'
                  }}
                >
                  Filter
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-brand-blue flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Inbox
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSidebarCollapsed(true)}
                    title="Collapse sidebar"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
              {!sidebarCollapsed && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEmailComposer({ isOpen: true, type: 'compose' })}
                    title="Compose new email"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => syncMutation.mutate()}
                    disabled={syncMutation.isPending}
                    title="Sync with email server"
                  >
                    <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                  </Button>
                </>
              )}
                </div>
              </div>
            </>
          )}
          
          {/* Email Account Info */}
          {!sidebarCollapsed && primaryAccount && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Settings className="h-4 w-4 text-brand-blue" />
                <span className="text-sm font-medium text-brand-blue">Sync Account</span>
              </div>
              <p className="text-sm text-gray-700">{primaryAccount.email}</p>
              <p className="text-xs text-gray-500">
                {primaryAccount.fromName} • {syncMutation.isPending ? 'Syncing...' : 'Ready to sync'}
              </p>
            </div>
          )}
          
          {/* Search */}
          {!sidebarCollapsed && (
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search conversations"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          )}
        </div>

        {/* Filter Options */}
        {!sidebarCollapsed && (
          <div className="p-4 space-y-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All messages</SelectItem>
                  <SelectItem value="unread">Unread ({unreadData?.count || 0})</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Sort by</label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <Separator />

        {/* Stats */}
        {!sidebarCollapsed && (
          <div className="p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total conversations</span>
              <span className="font-medium">{threadList.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Unread</span>
              <span className="font-medium text-brand-blue">{unreadData?.count || 0}</span>
            </div>
          </div>
        )}
      </div>

      {/* Middle Panel - Conversation List */}
      <div className={`${sidebarCollapsed ? 'w-96' : 'w-80'} bg-white border-r border-gray-200 flex flex-col transition-all duration-300`}>
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">
              Conversations ({filteredThreads.length})
            </h3>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                title="Filter conversations"
                onClick={() => setShowFilterDialog(true)}
              >
                <Filter className="h-4 w-4" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    title="More options"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => {
                    if (messages && messages.length > 0) {
                      const unreadMessages = messages.filter(m => m.status === 'unread');
                      unreadMessages.forEach(msg => {
                        markAsReadMutation.mutate({ messageId: msg.id, status: 'read' });
                      });
                    }
                  }}>
                    <Check className="h-4 w-4 mr-2" />
                    Mark all as read
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => syncMutation.mutate()}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Sync emails
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setShowFilterDialog(true)}>
                    <Filter className="h-4 w-4 mr-2" />
                    Advanced filters
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          {messagesLoading ? (
            <div className="p-4 text-center text-gray-500">Loading conversations...</div>
          ) : filteredThreads.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No conversations found</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredThreads.map((thread) => (
                <div
                  key={thread.threadId}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedThread === thread.threadId ? 'bg-blue-50 border-r-2 border-brand-blue' : ''
                  }`}
                  onClick={() => {
                    setSelectedThread(thread.threadId);
                    // Mark all unread messages in this thread as read
                    const threadMessages = messages?.filter(m => (m.threadId || `single-${m.id}`) === thread.threadId) || [];
                    threadMessages.forEach(message => {
                      if (message.status === 'unread') {
                        markAsReadMutation.mutate({ messageId: message.id, status: 'read' });
                      }
                    });
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-brand-blue text-white rounded-full flex items-center justify-center text-sm font-medium">
                        {thread.lastMessage.fromName?.charAt(0) || thread.lastMessage.fromEmail.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">
                          {thread.lastMessage.fromName || thread.lastMessage.fromEmail}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {thread.lastMessage.fromEmail}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-gray-500">
                        {formatDate(thread.lastMessage.createdAt)}
                      </span>
                      {thread.unreadCount > 0 && (
                        <Badge className="bg-brand-blue text-white text-xs px-1.5 py-0.5">
                          {thread.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <p className="font-medium text-sm mb-1 truncate">{thread.subject}</p>
                  <p className="text-sm text-gray-600 truncate">{thread.lastMessage.body}</p>
                  
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1">
                      {thread.messageCount > 1 && (
                        <Badge variant="secondary" className="text-xs">
                          {thread.messageCount}
                        </Badge>
                      )}
                      {thread.lastMessage.direction === 'received' && (
                        <Badge variant="outline" className="text-xs">
                          Received
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Right Panel - Message Detail */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedThread ? (
          <>
            {/* Message Header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-lg truncate">
                  {selectedThreadMessages[0]?.subject}
                </h2>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    title={starredMessages.has(selectedThreadMessages[0]?.id) ? "Remove star" : "Star message"}
                    onClick={() => {
                      if (selectedThreadMessages[0]?.id) {
                        toggleStar(selectedThreadMessages[0].id);
                      }
                    }}
                  >
                    {starredMessages.has(selectedThreadMessages[0]?.id) ? (
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ) : (
                      <Star className="h-4 w-4" />
                    )}
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    title="Archive message"
                    onClick={() => {
                      if (selectedThreadMessages[0]?.id) {
                        archiveMutation.mutate(selectedThreadMessages[0].id);
                      }
                    }}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    title="Delete message"
                    onClick={() => {
                      if (selectedThreadMessages[0]?.id) {
                        setShowDeleteDialog({ 
                          show: true, 
                          messageId: selectedThreadMessages[0].id,
                          threadId: selectedThread || undefined
                        });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        title="More options"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => {
                        if (selectedThreadMessages[0]?.id) {
                          const currentStatus = selectedThreadMessages[0].status;
                          const newStatus = currentStatus === 'read' ? 'unread' : 'read';
                          markAsReadMutation.mutate({ 
                            messageId: selectedThreadMessages[0].id, 
                            status: newStatus 
                          });
                        }
                      }}>
                        <Check className="h-4 w-4 mr-2" />
                        Mark as {selectedThreadMessages[0]?.status === 'read' ? 'unread' : 'read'}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        if (selectedThreadMessages[0]?.id) {
                          toggleStar(selectedThreadMessages[0].id);
                        }
                      }}>
                        {starredMessages.has(selectedThreadMessages[0]?.id) ? (
                          <>
                            <StarOff className="h-4 w-4 mr-2" />
                            Remove star
                          </>
                        ) : (
                          <>
                            <Star className="h-4 w-4 mr-2" />
                            Add star
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => {
                        if (selectedThreadMessages[0]?.id) {
                          archiveMutation.mutate(selectedThreadMessages[0].id);
                        }
                      }}>
                        <Archive className="h-4 w-4 mr-2" />
                        Archive
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => {
                          if (selectedThreadMessages[0]?.id) {
                            setShowDeleteDialog({ 
                              show: true, 
                              messageId: selectedThreadMessages[0].id,
                              threadId: selectedThread || undefined
                            });
                          }
                        }}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>{selectedThreadMessages.length} message{selectedThreadMessages.length !== 1 ? 's' : ''}</span>
                <span>•</span>
                <span>{selectedThreadMessages.filter(m => m.status === 'unread').length} unread</span>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {selectedThreadMessages.map((message, index) => (
                  <Card 
                    key={message.id} 
                    className={`cursor-pointer ${message.status === 'unread' ? 'border-brand-blue' : ''}`}
                    onClick={() => {
                      // Mark message as read when clicked on content
                      if (message.status === 'unread') {
                        markAsReadMutation.mutate({ messageId: message.id, status: 'read' });
                      }
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-brand-blue text-white rounded-full flex items-center justify-center text-sm font-medium">
                            {message.fromName?.charAt(0) || message.fromEmail.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {message.fromName || message.fromEmail}
                            </p>
                            <p className="text-xs text-gray-500">
                              {message.fromEmail} • {formatDate(message.createdAt)}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {message.status === 'unread' && (
                            <Badge className="bg-brand-blue text-white text-xs">New</Badge>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => {
                                const newStatus = message.status === 'read' ? 'unread' : 'read';
                                markAsReadMutation.mutate({ messageId: message.id, status: newStatus });
                              }}>
                                <Check className="h-4 w-4 mr-2" />
                                Mark as {message.status === 'read' ? 'unread' : 'read'}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleStar(message.id)}>
                                {starredMessages.has(message.id) ? (
                                  <>
                                    <StarOff className="h-4 w-4 mr-2" />
                                    Remove star
                                  </>
                                ) : (
                                  <>
                                    <Star className="h-4 w-4 mr-2" />
                                    Add star
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => archiveMutation.mutate(message.id)}>
                                <Archive className="h-4 w-4 mr-2" />
                                Archive
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => setShowDeleteDialog({ 
                                  show: true, 
                                  messageId: message.id,
                                  threadId: selectedThread || undefined
                                })}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      
                      <div className="prose prose-sm max-w-none mb-4">
                        {renderEmailContent(message)}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setEmailComposer({
                            isOpen: true,
                            type: 'reply',
                            originalMessage: message
                          })}
                        >
                          <Reply className="h-4 w-4 mr-1" />
                          Reply
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setEmailComposer({
                            isOpen: true,
                            type: 'forward',
                            originalMessage: {
                              ...message,
                              createdAt: message.createdAt
                            }
                          })}
                        >
                          <Forward className="h-4 w-4 mr-1" />
                          Forward
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>

            {/* Reply Section */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex items-center gap-2">
                <Button 
                  className="bg-brand-blue hover:bg-brand-blue/90"
                  onClick={() => {
                    const lastMessage = selectedThreadMessages?.[selectedThreadMessages.length - 1];
                    if (lastMessage) {
                      setEmailComposer({
                        isOpen: true,
                        type: 'reply',
                        originalMessage: lastMessage
                      });
                    }
                  }}
                >
                  <Reply className="h-4 w-4 mr-2" />
                  Reply
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    const lastMessage = selectedThreadMessages?.[selectedThreadMessages.length - 1];
                    if (lastMessage) {
                      setEmailComposer({
                        isOpen: true,
                        type: 'forward',
                        originalMessage: {
                          ...lastMessage,
                          createdAt: lastMessage.createdAt
                        }
                      });
                    }
                  }}
                >
                  <Forward className="h-4 w-4 mr-2" />
                  Forward
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Mail className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
              <p className="text-gray-500">
                Choose a conversation from the list to view messages
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Email Composer Dialog */}
      <EnterpriseEmailComposer
        isOpen={emailComposer.isOpen}
        onClose={() => setEmailComposer({ isOpen: false, type: 'compose' })}
        type={emailComposer.type}
        originalMessage={emailComposer.originalMessage}
      />

      {/* Filter Dialog */}
      <Dialog open={showFilterDialog} onOpenChange={setShowFilterDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-blue-600" />
              Email Filters
            </DialogTitle>
            <DialogDescription>
              Customize your inbox view
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Message Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All messages</SelectItem>
                  <SelectItem value="unread">Unread messages</SelectItem>
                  <SelectItem value="read">Read messages</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Sort Order</label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select sort order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Search Messages</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search in subject, content, or sender..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setSortBy('newest');
                setShowFilterDialog(false);
              }}
              className="flex-1"
            >
              Reset
            </Button>
            <Button 
              onClick={() => setShowFilterDialog(false)}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog.show} onOpenChange={(open) => setShowDeleteDialog({ show: open })}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-full">
                <Trash2 className="h-5 w-5 delete-icon" />
              </div>
              Delete Message
            </DialogTitle>
            <DialogDescription className="text-base">
              This message will be removed from your CRM inbox. The original email in your mailbox will remain unchanged.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog({ show: false })}
              className="flex-1"
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (showDeleteDialog.messageId) {
                  deleteMutation.mutate(showDeleteDialog.messageId);
                }
              }}
              disabled={deleteMutation.isPending}
              className="flex-1"
            >
              {deleteMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Deleting...
                </div>
              ) : (
                'Delete Message'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}