import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Check, CheckCheck, X, MessageCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface Notification {
  id: number;
  title: string;
  content: string;
  category: string;
  priority: string;
  isGlobal: boolean;
  createdAt: string;
  isRead: boolean;
  isAcknowledged: boolean;
  readAt: string | null;
  acknowledgedAt: string | null;
}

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

export function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch unread notification count
  const { data: countData } = useQuery({
    queryKey: ['/api/notifications/unread-count'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch unread message count
  const { data: messageCountData } = useQuery({
    queryKey: ['/api/messages/unread-count'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch unread notifications when dropdown opens
  const { data: notifications, isLoading } = useQuery<Notification[]>({
    queryKey: ['/api/notifications', { unread: true }],
    queryFn: () => apiRequest('/api/notifications?limit=20&unreadOnly=true'),
    enabled: isOpen,
  });

  // Fetch recent unread messages when dropdown opens  
  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ['/api/messages', { limit: 10, unread: true }],
    queryFn: () => apiRequest('/api/messages?limit=10&type=received&unreadOnly=true'),
    enabled: isOpen,
  });

  // Mark notification as read
  const markReadMutation = useMutation({
    mutationFn: (notificationId: number) => 
      apiRequest(`/api/notifications/${notificationId}/read`, { method: 'PUT' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread-count'] });
    },
  });

  // Acknowledge notification
  const acknowledgeMutation = useMutation({
    mutationFn: (notificationId: number) => 
      apiRequest(`/api/notifications/${notificationId}/acknowledge`, { method: 'PUT' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    },
  });

  const handleMarkAsRead = (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    markReadMutation.mutate(notificationId);
  };

  const handleAcknowledge = (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    acknowledgeMutation.mutate(notificationId);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 border-red-200 bg-red-50';
      case 'normal': return 'text-blue-600 border-blue-200 bg-blue-50';
      case 'low': return 'text-gray-600 border-gray-200 bg-gray-50';
      default: return 'text-gray-600 border-gray-200 bg-gray-50';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'system': return '⚙️';
      case 'announcement': return '📢';
      case 'alert': return '⚠️';
      case 'update': return '🔄';
      default: return '📝';
    }
  };

  const notificationUnreadCount = countData?.count || 0;
  const messageUnreadCount = messageCountData?.count || 0;
  const totalUnreadCount = notificationUnreadCount + messageUnreadCount;

  // Get current user id for checking message read status
  const getCurrentUserId = () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      return JSON.parse(atob(token)).id;
    } catch {
      return null;
    }
  };

  const currentUserId = getCurrentUserId();

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10 relative"
        >
          <Bell className="h-4 w-4" />
          {totalUnreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs p-0 flex items-center justify-center">
              {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80">
        <div className="p-3 border-b">
          <h3 className="font-semibold text-sm">Notifications & Messages</h3>
          {totalUnreadCount > 0 && (
            <p className="text-xs text-gray-500">
              {notificationUnreadCount} notifications, {messageUnreadCount} messages unread
            </p>
          )}
        </div>

        <ScrollArea className="h-96">
          {(isLoading || messagesLoading) ? (
            <div className="p-4 text-center text-sm text-gray-500">
              Loading...
            </div>
          ) : (!notifications || notifications.length === 0) && (!messages || messages.length === 0) ? (
            <div className="p-4 text-center text-sm text-gray-500">
              No notifications or messages yet
            </div>
          ) : (
            <div className="space-y-1 p-1">
              {/* Show Messages First */}
              {messages && messages.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 border-b">
                    RECENT MESSAGES
                  </div>
                  {messages.slice(0, 3).map((message) => {
                    // Since we're only fetching unread messages, all should be unread
                    const userRecipient = message.recipients?.find(r => r.userId === currentUserId);
                    const isUnread = userRecipient && !userRecipient.isRead;
                    
                    return (
                      <div
                        key={message.id}
                        className={`p-3 rounded-md cursor-pointer hover:bg-gray-50 transition-colors ${
                          isUnread ? 'bg-blue-50 border-l-2 border-blue-400' : ''
                        }`}
                        onClick={() => {
                          // Navigate to messages page
                          setIsOpen(false);
                          window.location.href = '/notifications';
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <MessageCircle className="h-4 w-4 text-blue-600" />
                              <h4 className="font-medium text-sm truncate">{message.subject || 'No Subject'}</h4>
                              {isUnread && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              )}
                            </div>
                            
                            <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                              {message.content}
                            </p>
                            
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-400">
                                From: {message.sender ? `${message.sender.firstName} ${message.sender.lastName}` : 'Unknown'}
                              </span>
                              <span className="text-xs text-gray-400">
                                {new Date(message.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Show Notifications */}
              {notifications && notifications.length > 0 && (
                <div>
                  {messages && messages.length > 0 && (
                    <div className="px-3 py-2 text-xs font-medium text-gray-500 border-b">
                      NOTIFICATIONS
                    </div>
                  )}
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-3 rounded-md cursor-pointer hover:bg-gray-50 transition-colors ${
                        !notification.isRead ? 'bg-blue-50 border-l-2 border-blue-400' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm">{getCategoryIcon(notification.category)}</span>
                            <h4 className="font-medium text-sm truncate">{notification.title}</h4>
                            <Badge
                              variant="outline"
                              className={`text-xs px-1 py-0 ${getPriorityColor(notification.priority)}`}
                            >
                              {notification.priority}
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                            {notification.content}
                          </p>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-400">
                              {new Date(notification.createdAt).toLocaleDateString()} {new Date(notification.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            
                            <div className="flex items-center gap-1">
                              {!notification.isRead && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 hover:bg-blue-100"
                                  onClick={(e) => handleMarkAsRead(notification.id, e)}
                                  title="Mark as read"
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                              )}
                              
                              {!notification.isAcknowledged && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 hover:bg-green-100"
                                  onClick={(e) => handleAcknowledge(notification.id, e)}
                                  title="Acknowledge"
                                >
                                  <CheckCheck className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <DropdownMenuSeparator />
        
        <div className="p-2">
          <Button
            variant="ghost"
            className="w-full text-sm"
            onClick={() => {
              setIsOpen(false);
              // Navigate to full notifications page
              window.location.href = '/notifications';
            }}
          >
            View all notifications & messages
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}