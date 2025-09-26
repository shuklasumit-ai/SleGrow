import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  ChevronDown,
  Bell,
  Calendar,
  FileText,
  Users,
  TrendingUp,
  HelpCircle,
  Archive,
  Coffee,
  Headphones,
  Settings,
  User,
  Building,
  Package,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { QuickCreateDialog } from "@/components/common/QuickCreateDialog";
import { NotificationDropdown } from "@/components/notifications/NotificationDropdown";

export function QuickActionStrip() {
  const navigate = useNavigate();
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [quickCreateDialog, setQuickCreateDialog] = useState<{
    open: boolean;
    type: "lead" | "account" | "quote" | "product";
  }>({ open: false, type: "lead" });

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

  const handleCreateAction = (type: "lead" | "account" | "quote" | "product") => {
    setQuickCreateDialog({ open: true, type });
    setIsCreateMenuOpen(false);
  };

  const handleNavigateToPage = (path: string) => {
    navigate(path);
    setIsCreateMenuOpen(false);
  };

  const handleDefaultCreate = () => {
    // Default action: Create new Lead
    navigate("/leads/add");
    setIsCreateMenuOpen(false);
  };

  const quickActions = [
    {
      label: "New Lead",
      action: () => handleNavigateToPage("/leads/add"),
      icon: Users,
    },
    {
      label: "New Account",
      action: () => handleNavigateToPage("/accounts/create"),
      icon: Building,
    },
    {
      label: "New Quote",
      action: () => handleNavigateToPage("/quotes/new"),
      icon: FileText,
    },
    {
      label: "New Product",
      action: () => handleNavigateToPage("/products/create"),
      icon: Package,
    },
  ];

  return (
    <div className="fixed right-0 top-0 h-full w-16 bg-white border-l border-gray-200 shadow-lg z-40 hidden lg:flex flex-col items-center py-4 space-y-2">
      {/* Quick Create Actions - Combined Component */}
      <div className="flex flex-col items-center space-y-2">
        <div className="bg-[#ff6600] rounded-md flex flex-col overflow-hidden">
          {/* Plus button - Default create action */}
          <Button
            size="sm"
            className="w-10 h-8 bg-[#ff6600] hover:bg-orange-700 text-white rounded-none border-none"
            onClick={handleDefaultCreate}
          >
            <Plus className="h-4 w-4" />
          </Button>
          
          {/* Down arrow - Opens dropdown */}
          <DropdownMenu open={isCreateMenuOpen} onOpenChange={setIsCreateMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="w-10 h-6 bg-[#ff6600] hover:bg-orange-700 text-white rounded-none border-none border-t border-orange-500"
              >
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {quickActions.map((action, index) => (
                <DropdownMenuItem
                  key={index}
                  onClick={action.action}
                  className="cursor-pointer"
                >
                  <action.icon className="h-4 w-4 mr-2" />
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Actions */}
      <div className="flex flex-col items-center space-y-2 mt-4">
        {/* Only show notifications for admin users */}
        {isAdmin && <NotificationDropdown />}

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/followup-tasks")}
        >
          <Calendar className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/quotes")}
        >
          <FileText className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/accounts")}
        >
          <Users className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/analytics")}
        >
          <TrendingUp className="h-4 w-4" />
        </Button>
      </div>

      {/* Bottom Actions */}
      <div className="flex flex-col items-center space-y-2 mt-auto">
        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/help")}
        >
          <HelpCircle className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/products")}
        >
          <Archive className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
        >
          <Coffee className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
        >
          <Headphones className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/settings")}
        >
          <Settings className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="w-10 h-10"
          onClick={() => navigate("/users")}
        >
          <User className="h-4 w-4" />
        </Button>
      </div>

      <QuickCreateDialog
        open={quickCreateDialog.open}
        onOpenChange={(open) => setQuickCreateDialog({ ...quickCreateDialog, open })}
        type={quickCreateDialog.type}
      />
    </div>
  );
}