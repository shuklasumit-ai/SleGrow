import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Bell, 
  Check, 
  CheckCheck, 
  Filter, 
  RefreshCw,
  AlertCircle,
  Info,
  Settings,
  Megaphone,
  Plus,
  Search,
  X,
  Trash2
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { CreateNotificationForm } from "./CreateNotificationForm";
import { CreateMessageForm } from "../messaging/CreateMessageForm";
import { MessageList } from "../messaging/MessageList";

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

interface NotificationFilters {
  category?: string;
  priority?: string;
  unreadOnly?: boolean;
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export function NotificationList() {
  const [filters, setFilters] = useState<NotificationFilters>({});
  const [activeTab, setActiveTab] = useState('notifications');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCreateMessage, setShowCreateMessage] = useState(false);
  const [selectedNotifications, setSelectedNotifications] = useState<number[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notificationToDelete, setNotificationToDelete] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Get current user role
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
  const isAdmin = currentUser?.role === 'admin';

  // Only admin users can access notifications
  if (!isAdmin) {
    return (
      <div className="p-6 max-w-full">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Messaging</h1>
              <p className="text-gray-600">Internal team messaging and communication</p>
            </div>
            <div className="flex items-center gap-2">
              <Dialog open={showCreateMessage} onOpenChange={setShowCreateMessage}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-green-600 hover:bg-green-700">
                    <Plus className="h-4 w-4 mr-2" />
                    New Message
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <CreateMessageForm onClose={() => setShowCreateMessage(false)} />
                </DialogContent>
              </Dialog>
              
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
          </div>
          <MessageList />
        </div>
      </div>
    );
  }

  // Build query parameters
  const queryParams = new URLSearchParams();
  if (filters.category) queryParams.append('category', filters.category);
  if (filters.priority) queryParams.append('priority', filters.priority);
  if (filters.unreadOnly) queryParams.append('unreadOnly', 'true');
  queryParams.append('limit', '50');

  // Fetch notifications
  const { data: notifications, isLoading, refetch } = useQuery<Notification[]>({
    queryKey: ['/api/notifications', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.unreadOnly) params.append('unreadOnly', 'true');
      if (filters.search) params.append('search', filters.search);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom.toISOString());
      if (filters.dateTo) params.append('dateTo', filters.dateTo.toISOString());
      return apiRequest(`/api/notifications?${params.toString()}`);
    },
  });

  // Fetch unread count
  const { data: countData } = useQuery({
    queryKey: ['/api/notifications/unread-count'],
  });

  // Fetch unread message count
  const { data: messageCountData } = useQuery({
    queryKey: ['/api/messages/unread-count'],
  });

  // Mark notification as read
  const markReadMutation = useMutation({
    mutationFn: (notificationId: number) => 
      apiRequest(`/api/notifications/${notificationId}/read`, { method: 'PUT' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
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

  // Delete single notification
  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      // Admin users should use admin delete route for system-wide deletion
      const endpoint = isAdmin 
        ? `/api/notifications/admin/${notificationId}`
        : `/api/notifications/${notificationId}`;
      
      return await apiRequest(endpoint, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
      setNotificationToDelete(null);
      setShowDeleteConfirm(false);
    }
  });

  // Bulk delete notifications
  const bulkDeleteMutation = useMutation({
    mutationFn: async (notificationIds: number[]) => {
      return await apiRequest('/api/notifications/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ notificationIds })
      });
    },
    onSuccess: () => {
      setSelectedNotifications([]);
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    }
  });

  // Helper functions for selection and deletion
  const handleSelectNotification = (notificationId: number, checked: boolean) => {
    if (checked) {
      setSelectedNotifications(prev => [...prev, notificationId]);
    } else {
      setSelectedNotifications(prev => prev.filter(id => id !== notificationId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && notifications) {
      setSelectedNotifications(notifications.map(n => n.id));
    } else {
      setSelectedNotifications([]);
    }
  };

  const handleDeleteClick = (notificationId: number) => {
    setNotificationToDelete(notificationId);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    if (notificationToDelete) {
      deleteNotificationMutation.mutate(notificationToDelete);
    }
  };

  const handleBulkDelete = () => {
    if (selectedNotifications.length > 0) {
      bulkDeleteMutation.mutate(selectedNotifications);
    }
  };

  const clearSearch = () => {
    setFilters({ ...filters, search: undefined });
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === 'notifications') {
      // Reset to all notifications
      setFilters({});
    } else if (value === 'messaging') {
      // Don't need to set filters for messaging tab
    } else {
      // Handle notification sub-tabs
      switch (value) {
        case 'unread':
          setFilters({ unreadOnly: true });
          break;
        case 'system':
          setFilters({ category: 'system' });
          break;
        case 'announcements':
          setFilters({ category: 'announcement' });
          break;
        default:
          setFilters({});
      }
    }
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
      case 'system': return <Settings className="h-4 w-4" />;
      case 'announcement': return <Megaphone className="h-4 w-4" />;
      case 'alert': return <AlertCircle className="h-4 w-4" />;
      case 'update': return <RefreshCw className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  const unreadCount = countData?.count || 0;

  return (
    <div className="p-6 max-w-full">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
            <p className="text-gray-600">Stay updated with system announcements and alerts</p>
          </div>
          <div className="flex items-center gap-2">
            {activeTab.startsWith('notification') && (
              <Badge variant="outline" className="text-sm">
                {unreadCount} unread
              </Badge>
            )}
            
            {/* Admin create notification button */}
            {isAdmin && activeTab.startsWith('notification') && (
              <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Notification
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
                  <div className="flex-shrink-0">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Bell className="h-5 w-5" />
                        Create System Notification
                      </DialogTitle>
                      <DialogDescription>
                        Send announcements, alerts, and important information to users. Global notifications are sent to all active users, while targeted notifications go to specific recipients.
                      </DialogDescription>
                    </DialogHeader>
                  </div>
                  <div className="flex-1 overflow-y-auto min-h-0 mt-4">
                    <CreateNotificationForm onClose={() => setShowCreateForm(false)} hideHeader={true} />
                  </div>
                </DialogContent>
              </Dialog>
            )}
            
            {/* Create message button */}
            {activeTab === 'messaging' && (
              <Dialog open={showCreateMessage} onOpenChange={setShowCreateMessage}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-green-600 hover:bg-green-700">
                    <Plus className="h-4 w-4 mr-2" />
                    New Message
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <CreateMessageForm onClose={() => setShowCreateMessage(false)} />
                </DialogContent>
              </Dialog>
            )}
            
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
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="messaging">
              Messages {messageCountData?.count > 0 && `(${messageCountData.count})`}
            </TabsTrigger>
          </TabsList>
          
          {/* Sub-tabs for notifications */}
          {activeTab === 'notifications' && (
            <div className="mt-4">
              <Tabs value={filters.unreadOnly ? 'unread' : filters.category || 'all'} onValueChange={(value) => {
                switch (value) {
                  case 'unread':
                    setFilters({ unreadOnly: true });
                    break;
                  case 'system':
                    setFilters({ category: 'system' });
                    break;
                  case 'announcements':
                    setFilters({ category: 'announcement' });
                    break;
                  default:
                    setFilters({});
                }
              }} className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="unread">
                    Unread {unreadCount > 0 && `(${unreadCount})`}
                  </TabsTrigger>
                  <TabsTrigger value="system">System</TabsTrigger>
                  <TabsTrigger value="announcements">Announcements</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          )}

          {/* Notifications Content */}
          {activeTab === 'notifications' && (
            <div className="mt-6">
              {/* Search and Filter Controls */}
              <div className="mb-4 space-y-4">
                <div className="flex items-center gap-4">
                  {/* Search Input */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search notifications..."
                      value={filters.search || ''}
                      onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                      className="pl-10 pr-10"
                    />
                    {filters.search && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearSearch}
                        className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>

                  {/* Filter Button */}
                  <Popover open={showFilters} onOpenChange={setShowFilters}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Filter className="h-4 w-4 mr-2" />
                        Filters
                        {(filters.priority || filters.dateFrom || filters.dateTo) && (
                          <Badge variant="secondary" className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                            !
                          </Badge>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80" align="end">
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium mb-2 block">Priority</label>
                          <select
                            className="w-full p-2 border rounded-md"
                            value={filters.priority || ''}
                            onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined })}
                          >
                            <option value="">All Priorities</option>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium mb-2 block">Date Range</label>
                          <div className="space-y-2">
                            <Input
                              type="date"
                              placeholder="From date"
                              value={filters.dateFrom ? filters.dateFrom.toISOString().split('T')[0] : ''}
                              onChange={(e) => setFilters({ 
                                ...filters, 
                                dateFrom: e.target.value ? new Date(e.target.value) : undefined 
                              })}
                            />
                            <Input
                              type="date"
                              placeholder="To date"
                              value={filters.dateTo ? filters.dateTo.toISOString().split('T')[0] : ''}
                              onChange={(e) => setFilters({ 
                                ...filters, 
                                dateTo: e.target.value ? new Date(e.target.value) : undefined 
                              })}
                            />
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setFilters({});
                              setShowFilters(false);
                            }}
                            className="flex-1"
                          >
                            Clear Filters
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => setShowFilters(false)}
                            className="flex-1"
                          >
                            Apply
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Bulk Actions */}
                {isAdmin && selectedNotifications.length > 0 && (
                  <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm text-blue-700">
                      {selectedNotifications.length} notification{selectedNotifications.length > 1 ? 's' : ''} selected
                    </span>
                    <Button
                      variant="outline"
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
                      <p className="text-gray-500">Loading notifications...</p>
                    </div>
                  ) : !notifications || notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <Bell className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
                      <p className="text-gray-500">
                        {filters.unreadOnly 
                          ? "You're all caught up! No unread notifications."
                          : "No notifications to display."
                        }
                      </p>
                    </div>
                  ) : (
                    <ScrollArea className="h-[600px]">
                      <div className="divide-y divide-gray-200">
                        {/* Select All Checkbox for Admin */}
                        {isAdmin && notifications.length > 0 && (
                          <div className="p-3 bg-gray-50 border-b flex items-center gap-2">
                            <Checkbox
                              checked={selectedNotifications.length === notifications.length}
                              onCheckedChange={handleSelectAll}
                            />
                            <span className="text-sm text-gray-600">
                              Select all notifications
                            </span>
                          </div>
                        )}

                        {notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className={`p-4 hover:bg-gray-50 transition-colors ${
                              !notification.isRead ? 'bg-blue-50 border-l-4 border-blue-400' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-start gap-3 flex-1">
                                {/* Selection Checkbox for Admin */}
                                {isAdmin && (
                                  <Checkbox
                                    checked={selectedNotifications.includes(notification.id)}
                                    onCheckedChange={(checked) => 
                                      handleSelectNotification(notification.id, checked as boolean)
                                    }
                                    className="mt-1"
                                  />
                                )}
                                <div className="mt-1">
                                  {getCategoryIcon(notification.category)}
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-2">
                                    <h3 className="font-semibold text-gray-900 truncate">
                                      {notification.title}
                                    </h3>
                                    <Badge
                                      variant="outline"
                                      className={`text-xs ${getPriorityColor(notification.priority)}`}
                                    >
                                      {notification.priority}
                                    </Badge>
                                    {notification.isGlobal && (
                                      <Badge variant="secondary" className="text-xs">
                                        Global
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  <p className="text-gray-700 mb-3 whitespace-pre-wrap">
                                    {notification.content}
                                  </p>
                                  
                                  <div className="flex items-center justify-between text-sm text-gray-500">
                                    <span>
                                      {new Date(notification.createdAt).toLocaleDateString()} at{' '}
                                      {new Date(notification.createdAt).toLocaleTimeString([], { 
                                        hour: '2-digit', 
                                        minute: '2-digit' 
                                      })}
                                    </span>
                                    
                                    <div className="flex items-center gap-2">
                                      {notification.isRead && (
                                        <span className="text-xs text-green-600">
                                          ✓ Read {notification.readAt && `on ${new Date(notification.readAt).toLocaleDateString()}`}
                                        </span>
                                      )}
                                      {notification.isAcknowledged && (
                                        <span className="text-xs text-blue-600">
                                          ✓✓ Acknowledged
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex flex-col gap-2">
                                {!notification.isRead && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => markReadMutation.mutate(notification.id)}
                                    disabled={markReadMutation.isPending}
                                  >
                                    <Check className="h-3 w-3 mr-1" />
                                    Mark Read
                                  </Button>
                                )}
                                
                                {!notification.isAcknowledged && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => acknowledgeMutation.mutate(notification.id)}
                                    disabled={acknowledgeMutation.isPending}
                                  >
                                    <CheckCheck className="h-3 w-3 mr-1" />
                                    Acknowledge
                                  </Button>
                                )}

                                {/* Delete Button for Admin */}
                                {isAdmin && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleDeleteClick(notification.id)}
                                    disabled={deleteNotificationMutation.isPending}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3 w-3 mr-1" />
                                    Delete
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Messaging Content */}
          {activeTab === 'messaging' && (
            <div className="mt-6">
              <MessageList />
            </div>
          )}
        </Tabs>

        {/* Delete Confirmation Dialog */}
        <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <span>Delete Notification?</span>
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this notification? This action cannot be undone and will remove the notification for all users.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end space-x-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleteNotificationMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={deleteNotificationMutation.isPending}
              >
                {deleteNotificationMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}