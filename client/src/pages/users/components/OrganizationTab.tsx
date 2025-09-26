import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Building, 
  Users as UsersIcon, 
  ChevronDown, 
  ChevronRight,
  User as UserIcon,
  Crown,
  Filter,
  X
} from "lucide-react";
import type { User, Department } from "../types";

interface OrganizationTabProps {
  users: User[];
  departments: Department[];
  isLoading: boolean;
}

interface OrganizationNode {
  user: User | null; // null for the root organization node
  children: OrganizationNode[];
  level: number;
}

interface FilterState {
  searchTerm: string;
  selectedManager: User | null;
}

export function OrganizationTab({ users, departments, isLoading }: OrganizationTabProps) {
  const [filter, setFilter] = useState<FilterState>({
    searchTerm: "",
    selectedManager: null,
  });
  const [expandedNodes, setExpandedNodes] = useState<Set<number | string>>(new Set(["root"]));

  // Build hierarchical organization structure
  const organizationTree = useMemo(() => {
    if (!users.length) return null;

    // Create a map of users by ID for quick lookup
    const userMap = new Map(users.map(user => [user.id, user]));
    
    // Find users without managers (top-level) or organization root
    const topLevelUsers = users.filter(user => !user.managerId);
    
    // Recursive function to build tree
    const buildTree = (parentId: number | null, level: number = 0): OrganizationNode[] => {
      const children = users.filter(user => user.managerId === parentId);
      
      return children.map(user => ({
        user,
        children: buildTree(user.id, level + 1),
        level
      }));
    };

    // Create root node for organization
    const rootNode: OrganizationNode = {
      user: null,
      children: [
        // Top-level users (no manager)
        ...topLevelUsers.map(user => ({
          user,
          children: buildTree(user.id, 1),
          level: 0
        }))
      ],
      level: -1
    };

    return rootNode;
  }, [users]);

  // Filter the tree based on search and manager filter
  const filteredTree = useMemo(() => {
    if (!organizationTree) return null;

    const { searchTerm, selectedManager } = filter;

    // If filtering by manager, start from that manager's subtree
    if (selectedManager) {
      const findManagerNode = (node: OrganizationNode): OrganizationNode | null => {
        if (node.user?.id === selectedManager.id) return node;
        
        for (const child of node.children) {
          const found = findManagerNode(child);
          if (found) return found;
        }
        return null;
      };

      const managerNode = findManagerNode(organizationTree);
      if (managerNode) {
        return {
          user: null,
          children: [managerNode],
          level: -1
        };
      }
    }

    // If searching by term, filter nodes that match
    if (searchTerm) {
      const filterNodes = (node: OrganizationNode): OrganizationNode | null => {
        const matchesSearch = node.user && (
          `${node.user.firstName} ${node.user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
          node.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          node.user.department?.name.toLowerCase().includes(searchTerm.toLowerCase())
        );

        const filteredChildren = node.children
          .map(child => filterNodes(child))
          .filter(Boolean) as OrganizationNode[];

        // Include node if it matches or has matching children
        if (matchesSearch || filteredChildren.length > 0) {
          return {
            ...node,
            children: filteredChildren
          };
        }

        return null;
      };

      const filtered = filterNodes(organizationTree);
      return filtered;
    }

    return organizationTree;
  }, [organizationTree, filter]);

  // Get all managers for the filter dropdown
  const managers = useMemo(() => {
    return users.filter(user => 
      users.some(subordinate => subordinate.managerId === user.id)
    );
  }, [users]);

  const toggleNode = (nodeId: number | string) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  };

  const clearFilters = () => {
    setFilter({
      searchTerm: "",
      selectedManager: null,
    });
  };

  const hasActiveFilters = filter.searchTerm || filter.selectedManager;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="text-muted-foreground">Loading organization structure...</div>
        </CardContent>
      </Card>
    );
  }

  if (!users.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Building className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Organization Data</h3>
          <p className="text-muted-foreground">
            Add users to view the organization structure.
          </p>
        </CardContent>
      </Card>
    );
  }

  const renderNode = (node: OrganizationNode, isRoot: boolean = false): React.ReactNode => {
    if (isRoot && node.user === null) {
      return (
        <div key="root" className="space-y-4">
          {/* Organization Root Header */}
          <div className="flex items-center space-x-2 mb-6">
            <div 
              className="flex items-center space-x-2 cursor-pointer"
              onClick={() => toggleNode("root")}
            >
              {expandedNodes.has("root") ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
              <div className="flex items-center space-x-2 p-4 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/40 rounded-lg shadow-sm">
                <Building className="h-6 w-6 text-primary" />
                <span className="font-bold text-lg text-primary">Organization</span>
                <Badge variant="default" className="ml-2">
                  {users.length} members
                </Badge>
              </div>
            </div>
          </div>

          {/* Children */}
          {expandedNodes.has("root") && (
            <div className="ml-8 space-y-4 border-l border-primary/30 pl-6" style={{ minWidth: 'max-content' }}>
              {node.children.map(child => renderNode(child))}
            </div>
          )}
        </div>
      );
    }

    if (!node.user) return null;

    const user = node.user;
    const nodeId = user.id;
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedNodes.has(nodeId);

    // Calculate indentation based on level - removing this as we'll use proper structure

    // Get level-based styling based on actual system roles
    const getLevelStyling = (user: User) => {
      switch (user.role) {
        case 'admin': // Administrator level
          return {
            cardBg: "bg-gradient-to-r from-purple-50 to-purple-25 dark:from-purple-950/20 dark:to-purple-900/10",
            border: "border border-purple-400 dark:border-purple-600",
            avatarBg: "bg-purple-500/20",
            avatarText: "text-purple-700 dark:text-purple-300",
            leftBorder: "border-l border-purple-400",
            indentClass: "ml-8"
          };
        case 'executive_member': // Executive Member level
          return {
            cardBg: "bg-gradient-to-r from-amber-50 to-amber-25 dark:from-amber-950/20 dark:to-amber-900/10",
            border: "border border-amber-400 dark:border-amber-600",
            avatarBg: "bg-amber-500/20",
            avatarText: "text-amber-700 dark:text-amber-300",
            leftBorder: "border-l border-amber-400",
            indentClass: "ml-12"
          };
        case 'sales_manager': // Sales Manager level
          return {
            cardBg: "bg-gradient-to-r from-blue-50 to-blue-25 dark:from-blue-950/20 dark:to-blue-900/10",
            border: "border border-blue-400 dark:border-blue-600",
            avatarBg: "bg-blue-500/20",
            avatarText: "text-blue-700 dark:text-blue-300",
            leftBorder: "border-l border-blue-400",
            indentClass: "ml-16"
          };
        default: // sales_person level
          return {
            cardBg: "bg-gradient-to-r from-green-50 to-green-25 dark:from-green-950/20 dark:to-green-900/10",
            border: "border border-green-400 dark:border-green-600",
            avatarBg: "bg-green-500/20",
            avatarText: "text-green-700 dark:text-green-300",
            leftBorder: "border-l border-green-400",
            indentClass: "ml-20"
          };
      }
    };

    const levelStyle = getLevelStyling(user);

    return (
      <div key={nodeId} className="space-y-3">
        <div className="flex items-start space-x-3" style={{ minWidth: 'max-content' }}>
          {/* Expansion toggle */}
          <div className="flex-shrink-0 mt-2">
            {hasChildren ? (
              <button
                onClick={() => toggleNode(nodeId)}
                className="p-1.5 hover:bg-muted rounded-sm transition-colors border border-border"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-foreground" />
                )}
              </button>
            ) : (
              <div className="w-7 h-7" />
            )}
          </div>

          {/* User Card */}
          <div className="flex-shrink-0" style={{ minWidth: '500px', width: 'max-content' }}>
            <div className={`flex items-center space-x-4 p-4 ${levelStyle.cardBg} ${levelStyle.border} rounded-lg hover:shadow-md transition-all duration-200 w-full`}>
              {/* Avatar */}
              <div className="flex-shrink-0">
                <div className={`w-12 h-12 ${levelStyle.avatarBg} rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800`}>
                  {user.profilePicture ? (
                    <img 
                      src={user.profilePicture} 
                      alt={`${user.firstName} ${user.lastName}`}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <span className={`text-base font-bold ${levelStyle.avatarText}`}>
                      {user.firstName?.[0]}{user.lastName?.[0]}
                    </span>
                  )}
                </div>
              </div>

              {/* User Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  <h4 className="font-semibold text-base truncate text-foreground">
                    {user.firstName} {user.lastName}
                  </h4>
                  {user.username && (
                    <span className="text-sm text-muted-foreground font-mono">
                      @{user.username}
                    </span>
                  )}
                  {user.role === 'admin' && (
                    <Crown className="h-4 w-4 text-yellow-500" />
                  )}
                  {hasChildren && (
                    <Badge variant="outline" className="text-xs font-medium">
                      {node.children.length} direct report{node.children.length !== 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-3 text-sm">
                  {user.department && (
                    <span className="font-medium text-foreground bg-background/50 px-2 py-1 rounded border">
                      {user.department.name}
                    </span>
                  )}
                  <Badge 
                    variant={user.role === 'admin' ? 'default' : user.role === 'executive_member' ? 'destructive' : user.role === 'sales_manager' ? 'secondary' : 'outline'}
                    className="text-xs px-2 py-1 font-medium"
                  >
                    {user.role.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div className={`${levelStyle.indentClass} space-y-3 ${levelStyle.leftBorder} pl-6 py-2`} style={{ minWidth: 'max-content' }}>
            {node.children.map(child => renderNode(child))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-lg font-semibold">Organization Structure</h2>
          <p className="text-sm text-muted-foreground">
            Hierarchical view of team members and their reporting relationships
          </p>
        </div>

        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              value={filter.searchTerm}
              onChange={(e) => setFilter(prev => ({ ...prev, searchTerm: e.target.value }))}
              className="pl-8 w-full sm:w-64"
            />
          </div>

          {/* Manager Filter */}
          <select
            value={filter.selectedManager?.id || ""}
            onChange={(e) => {
              const managerId = e.target.value ? parseInt(e.target.value) : null;
              const manager = managerId ? managers.find(m => m.id === managerId) || null : null;
              setFilter(prev => ({ ...prev, selectedManager: manager }));
            }}
            className="flex h-9 w-full sm:w-48 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">All Managers</option>
            {managers.map(manager => (
              <option key={manager.id} value={manager.id}>
                {manager.firstName} {manager.lastName}
              </option>
            ))}
          </select>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="flex items-center space-x-1"
            >
              <X className="h-3 w-3" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="flex items-center space-x-2 text-sm">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Active filters:</span>
          {filter.searchTerm && (
            <Badge variant="secondary">
              Search: "{filter.searchTerm}"
            </Badge>
          )}
          {filter.selectedManager && (
            <Badge variant="secondary">
              Manager: {filter.selectedManager.firstName} {filter.selectedManager.lastName}
            </Badge>
          )}
        </div>
      )}

      {/* Organization Chart */}
      <Card>
        <CardContent className="p-0">
          <div className="h-[600px] w-full overflow-auto">
            <div className="p-6 pr-16 pb-8" style={{ minWidth: 'max-content' }}>
              {filteredTree ? (
                <div style={{ minWidth: '1200px', width: 'max-content' }}>
                  {renderNode(filteredTree, true)}
                </div>
              ) : (
                <div className="text-center py-8 min-w-full">
                  <UsersIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Results Found</h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search terms or filters.
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend and Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hierarchy Legend */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Hierarchy Levels</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-gradient-to-r from-purple-300 to-purple-200 border border-purple-400 rounded"></div>
              <span className="text-sm font-medium">Administrator</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-gradient-to-r from-amber-300 to-amber-200 border border-amber-400 rounded"></div>
              <span className="text-sm font-medium">Executive Member</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-gradient-to-r from-blue-300 to-blue-200 border border-blue-400 rounded"></div>
              <span className="text-sm font-medium">Sales Manager</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-gradient-to-r from-green-300 to-green-200 border border-green-400 rounded"></div>
              <span className="text-sm font-medium">Sales Person</span>
            </div>
          </CardContent>
        </Card>

        {/* Statistics */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Managers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{managers.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Departments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{departments.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Hierarchy Depth</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">4</div>
              <div className="text-xs text-muted-foreground">levels</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}