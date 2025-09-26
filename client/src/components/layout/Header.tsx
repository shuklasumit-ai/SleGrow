
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Bell, Search, Menu, Mail, HelpCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GlobalSearch } from "./GlobalSearch";
import { AdvancedFind } from "../common/AdvancedFind";
import { NotificationBell } from "./NotificationBell";

interface HeaderProps {
  toggleSidebar: () => void;
  title: string;
}

export function Header({ toggleSidebar, title }: HeaderProps) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([
    { id: 1, text: "New lead assigned to you", time: "5 minutes ago", read: false },
    { id: 2, text: "Meeting scheduled with Acme Corp", time: "1 hour ago", read: false },
    { id: 3, text: "Quote #1293 was approved", time: "2 hours ago", read: true },
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Fetch unread email count
  const { data: emailUnreadData } = useQuery({
    queryKey: ['/api/inbox/unread-count'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const emailUnreadCount = (emailUnreadData as any)?.count || 0;

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  return (
    <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 lg:px-8">
      <div className="flex items-center">
        <Button variant="ghost" size="icon" className="lg:hidden mr-2" onClick={toggleSidebar}>
          <Menu className="h-5 w-5" />
        </Button>
        {/* <Button variant="ghost" size="icon" className="hidden lg:flex mr-2" onClick={toggleSidebar}>
          <Menu className="h-5 w-5" />
        </Button> */}
        <h1 className="font-semibold text-brand-blue">{title}</h1>
      </div>

      <div className="flex items-center space-x-4">
        <div className="flex items-center gap-2">
          <GlobalSearch />
          <AdvancedFind />
        </div>

        {/* Email Inbox */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative"
          onClick={() => {
            console.log('Email inbox clicked, navigating to /email-inbox');
            navigate('/email-inbox');
          }}
        >
          <Mail className="h-5 w-5" />
          {emailUnreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center"
            >
              {emailUnreadCount}
            </Badge>
          )}
        </Button>

        {/* Help */}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => navigate('/help')}
          title="Help & Documentation"
        >
          <HelpCircle className="h-5 w-5" />
        </Button>

        {/* Discount Approval Notifications */}
        <NotificationBell />

        {/* General Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center"
                >
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>General Notifications</span>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                  Mark all as read
                </Button>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="py-4 text-center text-muted-foreground">
                No notifications
              </div>
            ) : (
              notifications.map((notification) => (
                <DropdownMenuItem key={notification.id} className="p-0">
                  <div
                    className={`w-full p-3 cursor-pointer ${
                      !notification.read ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="font-medium">{notification.text}</div>
                    <div className="text-muted-foreground mt-1">
                      {notification.time}
                    </div>
                  </div>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
