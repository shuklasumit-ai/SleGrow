import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  MessageCircle, 
  Users, 
  Clock, 
  RefreshCw,
  Send,
  Mail,
  Search,
  Filter,
  Trash2,
  AlertCircle,
  X,
  CheckCircle
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ReplyForm } from "./ReplyForm";

interface Message {
  id: number;
  subject: string;
  content: string;
  priority: string;
  messageType: string;
  senderId: number;
  sender: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  recipients: Array<{
    id: number;
    userId: number;
    isRead: boolean;
    readAt: string | null;
  }>;
  replyCount: number;
  createdAt: string;
  isRead: boolean;
  readAt: string | null;
}

interface MessageFilters {
  priority?: string;
  search?: string;
  unreadOnly?: boolean;
  dateFrom?: Date;
  dateTo?: Date;
}

export function MessageList() {
  const [messageType, setMessageType] = useState<'all' | 'sent' | 'received'>('all');
  const [filters, setFilters] = useState<MessageFilters>({});
  const [selectedMessages, setSelectedMessages] = useState<number[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<number | null>(null);
  const [showReplyDialog, setShowReplyDialog] = useState(false);
  const [messageToReply, setMessageToReply] = useState<Message | null>(null);
  const queryClient = useQueryClient();

  // Fetch messages
  const { data: messages = [], isLoading, refetch } = useQuery<Message[]>({
    queryKey: ['/api/messages', { type: messageType, filters }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (messageType !== 'all') params.append('type', messageType);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.search) params.append('search', filters.search);
      if (filters.unreadOnly) params.append('unreadOnly', 'true');
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom.toISOString());
      if (filters.dateTo) params.append('dateTo', filters.dateTo.toISOString());
      
      const response = await fetch(`/api/messages?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }
      
      const data = await response.json();
      // Ensure we always return an array
      return Array.isArray(data) ? data : [];
    }
  });

  // Delete single message
  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: number) => {
      return await apiRequest(`/api/messages/${messageId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
      setMessageToDelete(null);
      setShowDeleteConfirm(false);
    }
  });

  // Bulk delete messages
  const bulkDeleteMutation = useMutation({
    mutationFn: async (messageIds: number[]) => {
      await Promise.all(
        messageIds.map(id => 
          apiRequest(`/api/messages/${id}`, {
            method: 'DELETE'
          })
        )
      );
    },
    onSuccess: () => {
      setSelectedMessages([]);
      queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
    }
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 border-red-200 bg-red-50';
      case 'normal': return 'text-blue-600 border-blue-200 bg-blue-50';
      case 'low': return 'text-gray-600 border-gray-200 bg-gray-50';
      default: return 'text-gray-600 border-gray-200 bg-gray-50';
    }
  };

  const getMessageTypeIcon = (type: string) => {
    switch (type) {
      case 'group': return <Users className="h-4 w-4" />;
      case 'direct': return <MessageCircle className="h-4 w-4" />;
      default: return <Mail className="h-4 w-4" />;
    }
  };

  // Helper functions for selection and deletion
  const handleSelectMessage = (messageId: number, checked: boolean) => {
    if (checked) {
      setSelectedMessages(prev => [...prev, messageId]);
    } else {
      setSelectedMessages(prev => prev.filter(id => id !== messageId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && messages) {
      setSelectedMessages(messages.map(m => m.id));
    } else {
      setSelectedMessages([]);
    }
  };

  const handleDeleteClick = (messageId: number) => {
    setMessageToDelete(messageId);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    if (messageToDelete) {
      deleteMessageMutation.mutate(messageToDelete);
    }
  };

  const handleBulkDelete = () => {
    if (selectedMessages.length > 0) {
      bulkDeleteMutation.mutate(selectedMessages);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      <div className="flex flex-col gap-4">
        {/* Message type filter */}
        <div className="flex gap-2">
          <Button
            variant={messageType === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMessageType('all')}
          >
            All Messages
          </Button>
          <Button
            variant={messageType === 'received' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMessageType('received')}
          >
            <Mail className="h-4 w-4 mr-2" />
            Received
          </Button>
          <Button
            variant={messageType === 'sent' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMessageType('sent')}
          >
            <Send className="h-4 w-4 mr-2" />
            Sent
          </Button>
        </div>

        {/* Search and Advanced Filters */}
        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search messages by subject, content, or sender..."
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-9"
            />
            {filters.search && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0"
                onClick={() => setFilters(prev => ({ ...prev, search: '' }))}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Advanced Filters */}
          <Popover open={showFilters} onOpenChange={setShowFilters}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
              <div className="space-y-4">
                <h4 className="font-medium">Filter Messages</h4>
                
                {/* Priority Filter */}
                <div>
                  <label className="text-sm font-medium">Priority</label>
                  <select
                    value={filters.priority || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value || undefined }))}
                    className="w-full mt-1 p-2 border rounded-md"
                  >
                    <option value="">All Priorities</option>
                    <option value="high">High</option>
                    <option value="normal">Normal</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                {/* Unread Only */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="unreadOnly"
                    checked={filters.unreadOnly || false}
                    onCheckedChange={(checked) => 
                      setFilters(prev => ({ ...prev, unreadOnly: checked as boolean }))
                    }
                  />
                  <label htmlFor="unreadOnly" className="text-sm">Show unread only</label>
                </div>

                {/* Clear Filters */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters({})}
                  className="w-full"
                >
                  Clear All Filters
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Bulk Actions */}
        {selectedMessages.length > 0 && (
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
            <span className="text-sm text-blue-700">
              {selectedMessages.length} message{selectedMessages.length !== 1 ? 's' : ''} selected
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              disabled={bulkDeleteMutation.isPending}
              className="ml-auto"
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Delete Selected
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
              <p className="text-gray-500">Loading messages...</p>
            </div>
          ) : !messages || messages.length === 0 ? (
            <div className="p-8 text-center">
              <MessageCircle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No messages</h3>
              <p className="text-gray-500">
                {messageType === 'sent' 
                  ? "You haven't sent any messages yet."
                  : messageType === 'received'
                  ? "No messages received yet."
                  : "No messages to display."
                }
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              {/* Select All Header */}
              {messages.length > 0 && (
                <div className="flex items-center gap-3 p-4 bg-gray-50 border-b border-gray-200">
                  <Checkbox
                    checked={selectedMessages.length === messages.length}
                    onCheckedChange={handleSelectAll}
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Select All ({messages.length} messages)
                  </span>
                </div>
              )}
              
              <div className="divide-y divide-gray-200">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`p-4 hover:bg-gray-50 transition-colors ${
                      !message.isRead ? 'bg-blue-50 border-l-4 border-blue-400' : ''
                    } ${selectedMessages.includes(message.id) ? 'bg-blue-25 border-blue-300' : ''}`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Selection Checkbox */}
                      <div className="mt-1">
                        <Checkbox
                          checked={selectedMessages.includes(message.id)}
                          onCheckedChange={(checked) => handleSelectMessage(message.id, checked as boolean)}
                        />
                      </div>
                      
                      <div className="flex items-start gap-3 flex-1">
                        <div className="mt-1">
                          {getMessageTypeIcon(message.messageType)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-gray-900 truncate">
                              {message.subject}
                            </h3>
                            <Badge
                              variant="outline"
                              className={`text-xs ${getPriorityColor(message.priority)}`}
                            >
                              {message.priority}
                            </Badge>
                            {message.messageType === 'group' && (
                              <Badge variant="secondary" className="text-xs">
                                Group
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-sm text-gray-600 mb-2">
                            {messageType === 'sent' ? (
                              // For sent messages, show recipients
                              <>
                                To: {message.recipients && message.recipients.length > 0 ? (
                                  message.recipients.map((recipient, index) => (
                                    <span key={recipient.userId}>
                                      <span className="font-medium">
                                        User ID: {recipient.userId}
                                      </span>
                                      {index < message.recipients.length - 1 && ', '}
                                    </span>
                                  ))
                                ) : 'Unknown recipients'}
                              </>
                            ) : (
                              // For received messages, show sender
                              <>
                                From: 
                                <span className="font-medium ml-1">
                                  {message.sender ? `${message.sender.firstName} ${message.sender.lastName}` : 'Unknown'}
                                </span>
                                <span className="text-gray-400 ml-1">
                                  ({message.sender?.email || 'No email'})
                                </span>
                              </>
                            )}
                          </p>
                          
                          <p className="text-gray-700 mb-3 line-clamp-2">
                            {message.content}
                          </p>
                          
                          <div className="flex items-center justify-between text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                              <Clock className="h-3 w-3" />
                              <span>
                                {new Date(message.createdAt).toLocaleDateString()} at{' '}
                                {new Date(message.createdAt).toLocaleTimeString([], { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}
                              </span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              {(() => {
                                // Get current user ID from token 
                                const getCurrentUserId = () => {
                                  const token = localStorage.getItem('token');
                                  if (!token) return 0;
                                  try {
                                    return JSON.parse(atob(token)).id;
                                  } catch {
                                    return 0;
                                  }
                                };
                                
                                const currentUserId = getCurrentUserId();
                                const currentUserRecipient = message.recipients?.find(r => r.userId === currentUserId);
                                const isReadByCurrentUser = currentUserRecipient?.isRead;
                                
                                return isReadByCurrentUser && (
                                  <Badge variant="outline" className="text-xs text-green-600 border-green-200 bg-green-50">
                                    ✓ Read {currentUserRecipient.readAt && `on ${new Date(currentUserRecipient.readAt).toLocaleDateString()}`}
                                  </Badge>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        {/* Reply Button */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setMessageToReply(message);
                            setShowReplyDialog(true);
                          }}
                        >
                          <MessageCircle className="h-3 w-3 mr-1" />
                          Reply
                        </Button>
                        
                        {/* View Thread Button (if there are replies) */}
                        {message.replyCount > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Open thread view - we'll implement this
                              window.location.hash = `#thread-${message.id}`;
                            }}
                          >
                            <Users className="h-3 w-3 mr-1" />
                            Thread ({message.replyCount})
                          </Button>
                        )}
                        
                        {(() => {
                          // Get current user ID from token
                          const getCurrentUserId = () => {
                            const token = localStorage.getItem('token');
                            if (!token) return 0;
                            try {
                              return JSON.parse(atob(token)).id;
                            } catch {
                              return 0;
                            }
                          };
                          
                          const currentUserId = getCurrentUserId();
                          const currentUserRecipient = message.recipients?.find(r => r.userId === currentUserId);
                          const isReadByCurrentUser = currentUserRecipient?.isRead;
                          const isCurrentUserSender = message.senderId === currentUserId;
                          
                          // Only show Mark Read button for recipients (not senders) who haven't read the message
                          return !isReadByCurrentUser && !isCurrentUserSender && (
                            <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await fetch(`/api/messages/${message.id}/read`, {
                                method: 'PUT',
                                headers: {
                                  'Authorization': `Bearer ${localStorage.getItem('token')}`
                                }
                              });
                              // Invalidate multiple queries to update all components
                              queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
                              queryClient.invalidateQueries({ queryKey: ['/api/messages/unread-count'] });
                              queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
                              refetch();
                            }}
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Mark Read
                            </Button>
                          );
                        })()}
                        
                        {/* Delete Button */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteClick(message.id)}
                          disabled={deleteMessageMutation.isPending}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <span>Delete Message?</span>
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this message? This action cannot be undone and will remove the message permanently.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2 mt-6">
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={deleteMessageMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteMessageMutation.isPending}
            >
              {deleteMessageMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reply Dialog */}
      <Dialog open={showReplyDialog} onOpenChange={setShowReplyDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reply to Message</DialogTitle>
            <DialogDescription>
              {messageToReply && (
                <div className="text-sm text-gray-600 mt-2">
                  <div className="bg-gray-50 p-3 rounded-md border-l-4 border-blue-400">
                    <div className="font-medium">Re: {messageToReply.subject}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      From: {messageToReply.sender ? `${messageToReply.sender.firstName} ${messageToReply.sender.lastName}` : 'Unknown'} ({messageToReply.sender?.email || 'No email'})
                    </div>
                  </div>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          {messageToReply && (
            <ReplyForm 
              originalMessage={messageToReply}
              onClose={() => {
                setShowReplyDialog(false);
                setMessageToReply(null);
              }}
              onSuccess={() => {
                setShowReplyDialog(false);
                setMessageToReply(null);
                refetch();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}