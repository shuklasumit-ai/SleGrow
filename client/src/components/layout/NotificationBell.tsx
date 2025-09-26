import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Bell, Clock, FileText, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';

interface PendingApproval {
  id: number;
  requestedByName: string;
  requestedDiscountPercentage: string;
  businessJustification: string;
  createdAt: string;
  quoteId?: number;
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  
  // Get current user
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

  // Fetch pending approvals for current user
  const { data: pendingApprovals = [] } = useQuery({
    queryKey: ['notification-pending-approvals', currentUser?.id],
    queryFn: () => apiRequest(`/api/discount-management/business-cases/pending-approvals/${currentUser?.id}`),
    enabled: !!currentUser?.id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const handleApprovalClick = (approval: PendingApproval) => {
    setIsOpen(false);
    navigate('/discount-approvals');
  };

  const handleViewAllClick = () => {
    setIsOpen(false);
    navigate('/discount-approvals');
  };

  if (!currentUser) {
    return null;
  }

  const notificationCount = pendingApprovals.length;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-4 w-4" />
          {notificationCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs"
            >
              {notificationCount > 9 ? '9+' : notificationCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="end">
        <DropdownMenuLabel className="flex items-center gap-2">
          <Bell className="h-4 w-4" />
          Notifications
          {notificationCount > 0 && (
            <Badge variant="outline" className="ml-auto">
              {notificationCount} pending
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {notificationCount === 0 ? (
          <DropdownMenuItem disabled>
            <div className="flex flex-col items-center py-4 text-muted-foreground">
              <Bell className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No pending approvals</p>
            </div>
          </DropdownMenuItem>
        ) : (
          <>
            {pendingApprovals.slice(0, 5).map((approval: PendingApproval) => (
              <DropdownMenuItem
                key={approval.id}
                className="flex-col items-start p-3 cursor-pointer"
                onClick={() => handleApprovalClick(approval)}
              >
                <div className="flex items-center gap-2 w-full">
                  <FileText className="h-4 w-4 text-blue-500" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {approval.requestedDiscountPercentage}% Discount Request
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      From {approval.requestedByName}
                      {approval.quoteId && ` • Quote #${approval.quoteId}`}
                    </div>
                  </div>
                  <div className="flex items-center text-xs text-muted-foreground">
                    <Clock className="h-3 w-3 mr-1" />
                    {formatDistanceToNow(new Date(approval.createdAt), { addSuffix: true })}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                  {approval.businessJustification.length > 80 
                    ? `${approval.businessJustification.substring(0, 80)}...`
                    : approval.businessJustification
                  }
                </div>
              </DropdownMenuItem>
            ))}
            
            {notificationCount > 5 && (
              <DropdownMenuItem disabled className="text-center text-xs text-muted-foreground">
                +{notificationCount - 5} more approvals pending
              </DropdownMenuItem>
            )}
            
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleViewAllClick} className="text-center">
              <div className="flex items-center gap-2 w-full justify-center">
                View All Approvals
                <ArrowRight className="h-3 w-3" />
              </div>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}