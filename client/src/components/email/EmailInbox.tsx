import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Panel,
  PanelGroup,
  PanelResizeHandle
} from 'react-resizable-panels';
import { 
  Mail, 
  Send, 
  Archive, 
  Trash2, 
  Reply, 
  ReplyAll, 
  Forward, 
  Star,
  Search,
  Plus,
  Paperclip,
  X,
  Users,
  Clock,
  Settings,
  MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { EmailSyncPanel } from './EmailSyncPanel';
import { EmailMessageDetail } from './EmailMessageDetail';
import { getCleanPreview, getCleanEmailBody } from '@/utils/emailUtils';

// Type definitions
interface CRMContact {
  id: number;
  email: string;
  name: string;
  type?: 'user' | 'contact' | 'lead';
}

interface EmailMessage {
  id: number;
  subject: string;
  body?: string;
  htmlBody?: string;
  fromEmail: string;
  fromName?: string;
  toEmails: string[];
  ccEmails?: string[];
  bccEmails?: string[];
  direction: 'sent' | 'received';
  status: 'unread' | 'read' | 'archived' | 'deleted';
  priority: 'low' | 'normal' | 'high';
  sentAt?: string;
  readAt?: string;
  createdAt: string;
  attachments?: any[];
}

export function EmailInbox() {
  console.log('EmailInbox component rendering...');
  const [selectedMessage, setSelectedMessage] = useState<EmailMessage | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('inbox');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch inbox messages
  const { data: messages = [], isLoading } = useQuery<EmailMessage[]>({
    queryKey: ['/api/inbox', { search: searchTerm, status: statusFilter !== 'all' ? statusFilter : undefined }],
  });

  // Fetch CRM contacts for composition
  const { data: crmContacts = [] } = useQuery<CRMContact[]>({
    queryKey: ['/api/inbox/crm-contacts'],
  });

  // Mark message as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: (messageId: number) => 
      fetch(`/api/inbox/${messageId}/read`, { method: 'PUT' }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inbox'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
    }
  });

  // Archive message mutation
  const archiveMutation = useMutation({
    mutationFn: (messageId: number) => 
      fetch(`/api/inbox/${messageId}/archive`, { method: 'PUT' }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inbox'] });
      setSelectedMessage(null);
      toast({ title: 'Message archived successfully' });
    }
  });

  // Delete message mutation
  const deleteMutation = useMutation({
    mutationFn: (messageId: number) => 
      fetch(`/api/inbox/${messageId}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inbox'] });
      setSelectedMessage(null);
      toast({ title: 'Message deleted successfully' });
    }
  });

  const handleMessageClick = (message: EmailMessage) => {
    setSelectedMessage(message);
    if (message.status === 'unread') {
      markAsReadMutation.mutate(message.id);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'unread': return 'bg-blue-100 text-blue-800';
      case 'read': return 'bg-gray-100 text-gray-800';
      case 'archived': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return '🔴';
      case 'low': return '🟢';
      default: return '';
    }
  };

  if (activeTab === 'sync') {
    return (
      <div className="h-full flex flex-col bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold text-brand-blue flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Inbox
            </h1>
          </div>
          
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="inbox" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Inbox
              </TabsTrigger>
              <TabsTrigger value="sync" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Email Sync (Phase 3)
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        {/* Sync Panel Content */}
        <div className="flex-1 p-6">
          <EmailSyncPanel />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold text-brand-blue flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Inbox
          </h1>
        </div>
        
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="inbox" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Inbox
            </TabsTrigger>
            <TabsTrigger value="sync" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Email Sync (Phase 3)
            </TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="unread">Unread</SelectItem>
                <SelectItem value="read">Read</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
            
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search messages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <Sheet open={isComposing} onOpenChange={setIsComposing}>
            <SheetTrigger asChild>
              <Button className="bg-brand-blue hover:bg-brand-blue/90">
                <Plus className="h-4 w-4 mr-2" />
                Compose
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[600px] sm:max-w-[600px]">
              <EmailComposition 
                crmContacts={crmContacts} 
                onClose={() => setIsComposing(false)}
                onSent={() => {
                  setIsComposing(false);
                  queryClient.invalidateQueries({ queryKey: ['/api/inbox'] });
                }}
              />
            </SheetContent>
          </Sheet>
        </div>
      </div>
      
      {/* Main Content - Message List and Detail */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal" className="h-full">
          {/* Message List Panel */}
          <Panel defaultSize={40} minSize={25}>
            <div className="h-full bg-white border-r">
              <ScrollArea className="h-full">
                {isLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-sm text-gray-500">Loading messages...</div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-sm text-gray-500">No messages found</div>
                  </div>
                ) : (
                  <div className="divide-y">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                          selectedMessage?.id === message.id ? 'bg-blue-50 border-r-2 border-r-blue-500' : ''
                        } ${message.status === 'unread' ? 'bg-blue-25' : ''}`}
                        onClick={() => handleMessageClick(message)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className="text-sm font-medium truncate">
                              {message.fromName || message.fromEmail}
                            </span>
                            <Badge variant="secondary" className={`text-xs ${getStatusColor(message.status)}`}>
                              {message.status}
                            </Badge>
                            {message.priority !== 'normal' && (
                              <span className="text-xs">
                                {getPriorityIcon(message.priority)}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                            {message.createdAt ? formatDistanceToNow(new Date(message.createdAt), { addSuffix: true }) : ''}
                          </span>
                        </div>
                        <div className="text-sm font-medium mb-1 truncate">{message.subject}</div>
                        <div className="text-sm text-gray-600 truncate">
                          {getCleanPreview(message.body || message.htmlBody || '')}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {message.direction === 'received' ? 'Received' : 'Sent'}
                          </Badge>
                          {message.attachments && message.attachments.length > 0 && (
                            <Paperclip className="h-3 w-3 text-gray-400" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </Panel>
          
          {/* Resize Handle */}
          <PanelResizeHandle className="w-2 bg-gray-200 hover:bg-gray-300 transition-colors" />
          
          {/* Message Detail Panel */}
          <Panel defaultSize={60} minSize={30}>
            <div className="h-full bg-white">
              {selectedMessage ? (
                <EmailMessageDetail 
                  message={selectedMessage}
                  onArchive={() => archiveMutation.mutate(selectedMessage.id)}
                  onDelete={() => deleteMutation.mutate(selectedMessage.id)}
                  onReply={() => {
                    // TODO: Implement reply functionality
                    toast({ title: 'Reply functionality coming soon' });
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <Mail className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-500">Select an email to view</p>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
}

interface EmailCompositionProps {
  crmContacts: CRMContact[];
  onClose: () => void;
  onSent: () => void;
}

function EmailComposition({ 
  crmContacts, 
  onClose, 
  onSent 
}: EmailCompositionProps) {
  const [formData, setFormData] = useState({
    to: [] as string[],
    cc: [] as string[],
    bcc: [] as string[],
    subject: '',
    body: '',
    priority: 'normal' as 'low' | 'normal' | 'high'
  });
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const { toast } = useToast();

  const sendEmailMutation = useMutation({
    mutationFn: (emailData: any) =>
      fetch('/api/inbox/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailData)
      }).then(r => r.json()),
    onSuccess: () => {
      toast({ title: 'Email sent successfully!' });
      onSent();
    },
    onError: (error: any) => {
      toast({ 
        title: 'Failed to send email', 
        description: error.message || 'Please try again',
        variant: 'destructive'
      });
    }
  });

  const handleSend = () => {
    if (formData.to.length === 0) {
      toast({ title: 'Please add at least one recipient', variant: 'destructive' });
      return;
    }
    if (!formData.subject.trim()) {
      toast({ title: 'Please add a subject', variant: 'destructive' });
      return;
    }
    sendEmailMutation.mutate(formData);
  };

  const addRecipient = (email: string, field: 'to' | 'cc' | 'bcc') => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], email]
    }));
  };

  const removeRecipient = (email: string, field: 'to' | 'cc' | 'bcc') => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter(e => e !== email)
    }));
  };

  return (
    <div className="h-full flex flex-col">
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          <Send className="h-5 w-5" />
          Compose Email
        </SheetTitle>
      </SheetHeader>

      <div className="flex-1 overflow-hidden flex flex-col mt-4">
        <ScrollArea className="flex-1">
          <div className="space-y-4 pr-4">
            {/* Recipients */}
            <div className="space-y-3">
              <div>
                <Label>To *</Label>
                <Select onValueChange={(email) => addRecipient(email, 'to')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select recipients..." />
                  </SelectTrigger>
                  <SelectContent>
                    {crmContacts.map((contact) => (
                      <SelectItem key={contact.email} value={contact.email}>
                        <div className="flex items-center gap-2">
                          <Users className="h-3 w-3" />
                          {contact.name} ({contact.email})
                          <Badge variant="outline" className="text-xs">
                            {contact.type}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.to.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {formData.to.map((email) => (
                      <Badge key={email} variant="secondary" className="text-xs">
                        {email}
                        <button
                          onClick={() => removeRecipient(email, 'to')}
                          className="ml-1 hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {!showCc && (
                  <Button variant="ghost" size="sm" onClick={() => setShowCc(true)}>
                    + Cc
                  </Button>
                )}
                {!showBcc && (
                  <Button variant="ghost" size="sm" onClick={() => setShowBcc(true)}>
                    + Bcc
                  </Button>
                )}
              </div>

              {/* Subject */}
              <div>
                <Label>Subject *</Label>
                <Input
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="Email subject..."
                />
              </div>

              {/* Priority */}
              <div>
                <Label>Priority</Label>
                <Select 
                  value={formData.priority} 
                  onValueChange={(value: 'low' | 'normal' | 'high') => 
                    setFormData(prev => ({ ...prev, priority: value }))
                  }
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">🟢 Low</SelectItem>
                    <SelectItem value="normal">⚪ Normal</SelectItem>
                    <SelectItem value="high">🔴 High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Email Body */}
            <div>
              <Label>Message</Label>
              <Textarea
                value={formData.body}
                onChange={(e) => setFormData(prev => ({ ...prev, body: e.target.value }))}
                placeholder="Write your email message here..."
                className="min-h-[200px] resize-none"
              />
            </div>
          </div>
        </ScrollArea>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Paperclip className="h-4 w-4 mr-2" />
              Attach
            </Button>
            <Button variant="outline" size="sm">
              <Clock className="h-4 w-4 mr-2" />
              Schedule
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSend} 
              disabled={sendEmailMutation.isPending}
              className="bg-brand-blue hover:bg-brand-blue/90"
            >
              <Send className="h-4 w-4 mr-2" />
              {sendEmailMutation.isPending ? 'Sending...' : 'Send'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}