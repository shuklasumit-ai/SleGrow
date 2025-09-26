import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, MessageSquare, Clock, User, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmailSyncPanel } from './EmailSyncPanel';

interface EmailMessage {
  id: number;
  subject: string;
  fromEmail: string;
  fromName?: string;
  toEmails: string[];
  body: string;
  direction: 'sent' | 'received';
  status: 'read' | 'unread';
  createdAt: string;
}

export function EmailInboxSimple() {
  const [activeTab, setActiveTab] = useState('inbox');
  const [selectedEmail, setSelectedEmail] = useState<number | null>(null);

  // Fetch inbox messages
  const { data: messages, isLoading } = useQuery<EmailMessage[]>({
    queryKey: ['/api/inbox/messages'],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch unread count
  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['/api/inbox/unread-count'],
    refetchInterval: 5000,
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getDirectionIcon = (direction: string) => {
    return direction === 'sent' ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />;
  };

  const selectedMessage = messages?.find(msg => msg.id === selectedEmail);

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold text-brand-blue flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Inbox - Phase 3 Demo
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
      
      {/* Tab Content */}
      <div className="flex-1">
        {activeTab === 'sync' ? (
          <div className="p-6">
            <EmailSyncPanel />
          </div>
        ) : (
          <div className="p-6">
            {selectedMessage ? (
              // Email Detail View
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Button 
                    variant="outline" 
                    onClick={() => setSelectedEmail(null)}
                    className="mb-4"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Inbox
                  </Button>
                  <Badge variant={selectedMessage.status === 'unread' ? 'default' : 'secondary'}>
                    {selectedMessage.status}
                  </Badge>
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {getDirectionIcon(selectedMessage.direction)}
                      {selectedMessage.subject}
                    </CardTitle>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        From: {selectedMessage.fromName || selectedMessage.fromEmail} 
                        &lt;{selectedMessage.fromEmail}&gt;
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        To: {selectedMessage.toEmails.join(', ')}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {formatDate(selectedMessage.createdAt)}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="prose max-w-none">
                      <p className="whitespace-pre-wrap">{selectedMessage.body}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              // Email List View
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">
                    Inbox ({messages?.length || 0} messages)
                  </h2>
                  {unreadData && unreadData.count > 0 && (
                    <Badge variant="default" className="bg-brand-blue">
                      {unreadData.count} unread
                    </Badge>
                  )}
                </div>
                
                {isLoading ? (
                  <div className="text-center py-8">
                    <Mail className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600">Loading messages...</p>
                  </div>
                ) : messages && messages.length > 0 ? (
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <Card 
                        key={message.id} 
                        className={`cursor-pointer transition-colors hover:bg-gray-50 ${
                          message.status === 'unread' ? 'border-brand-blue bg-blue-50/50' : ''
                        }`}
                        onClick={() => setSelectedEmail(message.id)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {getDirectionIcon(message.direction)}
                                <p className="font-medium truncate">{message.subject}</p>
                                {message.status === 'unread' && (
                                  <Badge variant="default" className="bg-brand-blue text-xs">
                                    New
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 truncate">
                                From: {message.fromName || message.fromEmail}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {formatDate(message.createdAt)}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Mail className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
                    <p className="text-gray-600 mb-4">
                      Use the "Email Sync (Phase 3)" tab to start synchronizing emails with your CRM contacts.
                    </p>
                    <Button 
                      onClick={() => setActiveTab('sync')}
                      className="bg-brand-blue hover:bg-brand-blue/90"
                    >
                      Start Email Sync
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}