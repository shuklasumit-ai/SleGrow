
import { useState, useEffect, Dispatch, SetStateAction } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Users, 
  Store, 
  FileText, 
  MessageCircle, 
  BarChart3, 
  Settings, 
  LogOut,
  Menu,
  X,
  UserCircle,
  ChevronDown,
  Building,
  UserCog,
  TrendingUp,
  FormInput,
  Mail,
  Shield,
  ChevronRight,
  Building2,
  UserCheck,
  Package,
  Palette,
  Sliders,
  List,
  Target,
  HelpCircle,
  Receipt,
  FileCheck,
  Upload,
  FolderOpen,
  Layers,
  Calendar,
  Brain,
  Cog,
  Percent,
  CheckSquare,
  Bell
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch } from "@/hooks/redux-hooks";
import { user_reset } from "@/store/reducers/authReducer";
import { NavigationPermissionWrapper } from "@/components/rbac/NavigationPermissionWrapper";

interface AppSidebarProps {
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
}

type SidebarNavItem = {
  icon: React.ElementType;
  label: string;
  href?: string;
  isSubmenu?: boolean;
  children?: SidebarNavItem[];
};

const mainNavItems: SidebarNavItem[] = [
  {
    icon: LayoutDashboard,
    label: "Dashboard",
    href: "/dashboard",
  },
  {
    icon: Bell,
    label: "Notifications",
    href: "/notifications",
  },
  {
    icon: Users,
    label: "Leads",
    href: "/leads",
  },
  {
    icon: Calendar,
    label: "Follow-up Tasks",
    href: "/followup-tasks",
  },
  {
    icon: Building,
    label: "Accounts",
    href: "/accounts",
  },
  {
    icon: UserCheck,
    label: "Contacts",
    href: "/contacts",
  },
  {
    icon: Store,
    label: "Products",
    href: "/products",
  },
  {
    icon: Receipt,
    label: "Price List",
    href: "/price-list",
  },
  {
    icon: FileCheck,
    label: "Quotes",
    href: "/quotes",
  },
  {
    icon: FileText,
    label: "Proposals",
    href: "/proposals",
  },
  {
    icon: BarChart3,
    label: "Analytics",
    href: "/analytics",
  },
  {
    icon: FileText,
    label: "Reports",
    href: "/reports",
  },
  {
    icon: FolderOpen,
    label: "Documents",
    href: "/documents",
  },
  {
    icon: Palette,
    label: "Templates",
    isSubmenu: true,
    children: [
      {
        icon: Sliders,
        label: "Custom Fields",
        href: "/custom-fields",
      },
      {
        icon: FileText,
        label: "Activity Templates",
        href: "/activity-templates",
      },
      {
        icon: FileText,
        label: "Lead Form Templates",
        href: "/lead-forms",
      },
      {
        icon: FormInput,
        label: "Webform Templates",
        href: "/form-builder",
      },
      {
        icon: Mail,
        label: "Email Templates",
        href: "/email-templates",
      },
      {
        icon: FileCheck,
        label: "Proposal Templates",
        href: "/proposal-templates",
      },
    ],
  },
  {
    icon: Settings,
    label: "General Settings",
    isSubmenu: true,
    children: [
      {
        icon: Building2,
        label: "Organization Settings",
        href: "/settings",
      },
      {
        icon: Package,
        label: "Master Data Setup",
        href: "/master-data-setup",
      },
      {
        icon: List,
        label: "Global Lists",
        href: "/global-lists",
      },
      {
        icon: Mail,
        label: "Email Settings",
        href: "/email-settings",
      },
      {
        icon: FolderOpen,
        label: "Document Setup",
        href: "/document-setup",
      },
    ],
  },
  {
    icon: Target,
    label: "Lead Settings",
    isSubmenu: true,
    children: [
      {
        icon: Layers,
        label: "Lead Phase Settings",
        href: "/lead-phase-settings",
      },
      {
        icon: Target,
        label: "Lead Progression Setup",
        href: "/lead-progression-setup",
      },
      {
        icon: UserCheck,
        label: "Lead Assignment Rules",
        href: "/lead-assignment-rules",
      },
    ],
  },
  {
    icon: CheckSquare,
    label: "Approvals",
    isSubmenu: true,
    children: [
      {
        icon: Percent,
        label: "Discount Approvals",
        href: "/discount-approvals",
      },
      {
        icon: FileCheck,
        label: "Quote Approvals",
        href: "/quote-approvals",
      },
      {
        icon: FileText,
        label: "Proposal Approvals",
        href: "/proposal-approvals",
      },
      {
        icon: Settings,
        label: "Approval Management",
        href: "/approval-management",
      },
    ],
  },
  {
    icon: Shield,
    label: "Administration",
    isSubmenu: true,
    children: [
      {
        icon: UserCog,
        label: "User Management",
        href: "/users",
      },
      {
        icon: Building2,
        label: "Team Management",
        href: "/teams",
      },
      {
        icon: Shield,
        label: "Role Management",
        href: "/role-management",
      },
      {
        icon: Percent,
        label: "Discount Management",
        href: "/discount-management",
      },
    ],
  },
  {
    icon: Brain,
    label: "GrowAI",
    isSubmenu: true,
    children: [
      {
        icon: Cog,
        label: "GrowAI Configuration",
        href: "/growai/configuration",
      },
      {
        icon: MessageCircle,
        label: "GrowAI Prompt",
        href: "/growai/prompt",
      },
    ],
  },
  {
    icon: HelpCircle,
    label: "Help",
    href: "/help",
  },
];

export function AppSidebar({ collapsed, setCollapsed }: AppSidebarProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [templatesMenuOpen, setTemplatesMenuOpen] = useState(false);
  const [generalSettingsMenuOpen, setGeneralSettingsMenuOpen] = useState(false);
  const [leadSettingsMenuOpen, setLeadSettingsMenuOpen] = useState(false);
  const [approvalsMenuOpen, setApprovalsMenuOpen] = useState(false);
  const [growaiMenuOpen, setGrowaiMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const dispatch = useAppDispatch();

  // Get current user from token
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

  // Filter main navigation items based on user role
  const filteredMainNavItems = mainNavItems.filter(item => {
    // Hide notifications for non-admin users
    if (item.label === 'Notifications' && !isAdmin) {
      return false;
    }
    return true;
  });

  // Check if we're on specific pages to auto-expand menus
  const isAdminPage = ['/users', '/teams', '/role-management', '/discount-management'].includes(location.pathname);
  const isTemplatesPage = ['/custom-fields', '/activity-templates', '/lead-forms', '/form-builder', '/email-templates'].includes(location.pathname);
  const isGeneralSettingsPage = ['/settings', '/master-data-setup', '/global-lists', '/email-settings', '/document-setup'].includes(location.pathname);
  const isLeadSettingsPage = ['/lead-phase-settings', '/lead-progression-setup', '/lead-assignment-rules'].includes(location.pathname);
  const isApprovalsPage = ['/discount-approvals', '/quote-approvals', '/proposal-approvals', '/approval-management'].includes(location.pathname);
  const isGrowaiPage = ['/growai/configuration', '/growai/prompt'].includes(location.pathname);
  
  // Auto-expand menus based on current page
  useEffect(() => {
    if (isAdminPage && !collapsed) {
      setAdminMenuOpen(true);
    }
    if (isTemplatesPage && !collapsed) {
      setTemplatesMenuOpen(true);
    }
    if (isGeneralSettingsPage && !collapsed) {
      setGeneralSettingsMenuOpen(true);
    }
    if (isLeadSettingsPage && !collapsed) {
      setLeadSettingsMenuOpen(true);
    }
    if (isApprovalsPage && !collapsed) {
      setApprovalsMenuOpen(true);
    }
    if (isGrowaiPage && !collapsed) {
      setGrowaiMenuOpen(true);
    }
  }, [isAdminPage, isTemplatesPage, isGeneralSettingsPage, isLeadSettingsPage, isApprovalsPage, isGrowaiPage, collapsed]);

  return (
    <>
      {/* Mobile overlay */}
      {!collapsed && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setCollapsed(true)}
        />
      )}
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full bg-brand-blue text-white transition-all duration-300 flex flex-col",
          collapsed ? "w-16 lg:w-20" : "w-64"
        )}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-700 bg-[#1f3256]">
          {!collapsed && (
            <button 
              onClick={() => navigate("/dashboard")} 
              className="flex items-center space-x-2"
            >
              <span className="font-bold">LeadNexus</span>
            </button>
          )}
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="p-2 rounded-md hover:bg-gray-700 transition-colors"
            >
              <X size={20} />
            </button>
          )}
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              className="p-2 rounded-md hover:bg-gray-700 transition-colors mx-auto"
            >
              <Menu size={20} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-auto py-4 bg-[#24283bd6] text-[13px] pt-[16px] pb-[16px] mt-[0px] mb-[0px]">
          <nav className="space-y-1 px-2">
            {filteredMainNavItems.map((item, index) => (
              <NavigationPermissionWrapper key={item.label || index} path={item.href || ''}>
                <div>
                  {item.isSubmenu ? (
                    // Submenu handling for both Administration and Customization
                    <div>
                    <button
                      onClick={() => {
                        if (collapsed) {
                          setCollapsed(false);
                        }
                        if (item.label === 'Administration') {
                          setAdminMenuOpen(!adminMenuOpen);
                        } else if (item.label === 'Templates') {
                          setTemplatesMenuOpen(!templatesMenuOpen);
                        } else if (item.label === 'General Settings') {
                          setGeneralSettingsMenuOpen(!generalSettingsMenuOpen);
                        } else if (item.label === 'Lead Settings') {
                          setLeadSettingsMenuOpen(!leadSettingsMenuOpen);
                        } else if (item.label === 'Approvals') {
                          setApprovalsMenuOpen(!approvalsMenuOpen);
                        } else if (item.label === 'GrowAI') {
                          setGrowaiMenuOpen(!growaiMenuOpen);
                        }
                      }}
                      className={cn(
                        "flex items-center rounded-md transition-colors w-full",
                        collapsed 
                          ? "justify-center px-3 py-2" 
                          : "space-x-3 px-3 py-2 text-left justify-between",
                        "hover:bg-gray-700"
                      )}
                    >
                      <div className="flex items-center space-x-3">
                        <item.icon size={20} />
                        {!collapsed && <span>{item.label}</span>}
                      </div>
                      {!collapsed && (
                        <ChevronRight 
                          size={16} 
                          className={cn(
                            "transition-transform duration-200",
                            ((item.label === 'Administration' && adminMenuOpen) || 
                             (item.label === 'Templates' && templatesMenuOpen) ||
                             (item.label === 'General Settings' && generalSettingsMenuOpen) ||
                             (item.label === 'Lead Settings' && leadSettingsMenuOpen) ||
                             (item.label === 'Approvals' && approvalsMenuOpen) ||
                             (item.label === 'GrowAI' && growaiMenuOpen)) && "rotate-90"
                          )}
                        />
                      )}
                    </button>
                    
                    {/* Submenu items */}
                    {!collapsed && 
                     ((item.label === 'Administration' && adminMenuOpen) || 
                      (item.label === 'Templates' && templatesMenuOpen) ||
                      (item.label === 'General Settings' && generalSettingsMenuOpen) ||
                      (item.label === 'Lead Settings' && leadSettingsMenuOpen) ||
                      (item.label === 'Approvals' && approvalsMenuOpen) ||
                      (item.label === 'GrowAI' && growaiMenuOpen)) && 
                     item.children && (
                      <div className="ml-4 mt-1 space-y-1">
                        {item.children.map((subItem) => (
                          <NavigationPermissionWrapper key={subItem.href} path={subItem.href || ''}>
                            <button
                            onClick={() => {
                              if (subItem.href) {
                                navigate(subItem.href);
                                // Only collapse on mobile (screen width < 1024px)
                                if (window.innerWidth < 1024) {
                                  setCollapsed(true);
                                }
                              }
                            }}
                            className={cn(
                              "flex items-center rounded-md transition-colors w-full",
                              "space-x-3 px-3 py-2 text-left text-sm",
                              location.pathname === subItem.href
                                ? "bg-brand-orange text-white"
                                : "hover:bg-gray-700 text-gray-300"
                            )}
                          >
                            <subItem.icon size={16} />
                            <span>{subItem.label}</span>
                          </button>
                          </NavigationPermissionWrapper>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  // Regular menu item
                  <button
                    onClick={() => {
                      if (item.href) {
                        navigate(item.href);
                        // Only collapse on mobile (screen width < 1024px)
                        if (window.innerWidth < 1024) {
                          setCollapsed(true);
                        }
                      }
                    }}
                    className={cn(
                      "flex items-center rounded-md transition-colors w-full",
                      collapsed 
                        ? "justify-center px-3 py-2" 
                        : "space-x-3 px-3 py-2 text-left",
                      location.pathname === item.href
                        ? "bg-brand-orange text-white"
                        : "hover:bg-gray-700"
                    )}
                  >
                    <item.icon size={20} />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                )}
                </div>
              </NavigationPermissionWrapper>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-gray-700 bg-[#1f3256]">
          <div
            className={cn(
              "flex items-center",
              collapsed ? "justify-center" : "justify-between"
            )}
          >
            {collapsed ? (
              <button
                onClick={() => {setCollapsed(false); setUserMenuOpen(!userMenuOpen)}}
                // onClick={() => setCollapsed(false)}
                className="p-2 rounded-full bg-gray-700"
              >
                <UserCircle size={20} />
              </button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center space-x-2 w-full px-2 py-1 rounded-md hover:bg-gray-700 transition-colors">
                    <UserCircle size={20} />
                    <div className="flex-1 text-left">
                      <div className="font-medium">
                        {currentUser?.username || "User"}
                      </div>
                      <div className="text-gray-300">
                        {currentUser?.role?.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || "User"}
                      </div>
                    </div>
                    <ChevronDown size={16} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem>
                    <button 
                      onClick={() => {
                        navigate("/profile");
                        if (window.innerWidth < 1024) {
                          setCollapsed(true);
                        }
                      }} 
                      className="flex items-center w-full"
                    >
                      Profile
                    </button>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <button 
                      onClick={() => {
                        navigate("/settings");
                        if (window.innerWidth < 1024) {
                          setCollapsed(true);
                        }
                      }} 
                      className="flex items-center w-full"
                    >
                      Settings
                    </button>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <button 
                      onClick={() => {
                        localStorage.removeItem('token')
                        dispatch(user_reset())
                        navigate('/')
                        // Logout should always collapse sidebar
                        setCollapsed(true);
                      }} 
                      className="flex items-center w-full text-red-500"
                    >
                      <LogOut size={16} className="mr-2" /> Logout
                    </button>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}