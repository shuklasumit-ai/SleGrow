import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Users as UsersIcon, Send, Building2, GitBranch } from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Pagination } from "@/components/ui/pagination";
import { UserTable } from "./users/components/UserTable";
import { CreateUserDialog } from "./users/components/CreateUserDialog";
import { EditUserDialog } from "./users/components/EditUserDialog";
import { UserFilters } from "./users/components/UserFilters";
import { InvitationsTab } from "./users/components/InvitationsTab";
import { DepartmentsTab } from "./users/components/DepartmentsTab";
import { OrganizationTab } from "./users/components/OrganizationTab";
import type { User, Department, Invitation } from "./users/types";

export default function Users() {
  // State management
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string[]>([]);
  const [departmentFilter, setDepartmentFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"users" | "invitations" | "departments" | "organization">("users");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // API Queries
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const { data: departments = [], isLoading: departmentsLoading } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const { data: invitations = [], isLoading: invitationsLoading } = useQuery<Invitation[]>({
    queryKey: ["/api/invitations"],
  });

  // Filter and pagination logic
  const filteredUsers = users.filter(user => {
    const searchMatch = 
      search === "" || 
      `${user.firstName} ${user.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.role.toLowerCase().includes(search.toLowerCase()) ||
      (user.department?.name || "").toLowerCase().includes(search.toLowerCase());
    
    const roleMatch = 
      roleFilter.length === 0 || 
      roleFilter.includes(user.role);
    
    const departmentMatch = 
      departmentFilter.length === 0 || 
      (user.department && departmentFilter.includes(user.department.name));
    
    const statusMatch = 
      statusFilter.length === 0 || 
      statusFilter.includes(user.status);
    
    return searchMatch && roleMatch && departmentMatch && statusMatch;
  });

  // Calculate pagination
  const totalItems = filteredUsers.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Filter helper functions
  const toggleRole = (role: string) => {
    setRoleFilter(prev => 
      prev.includes(role) 
        ? prev.filter(r => r !== role)
        : [...prev, role]
    );
  };

  const toggleDepartment = (department: string) => {
    setDepartmentFilter(prev => 
      prev.includes(department) 
        ? prev.filter(d => d !== department)
        : [...prev, department]
    );
  };

  const toggleStatus = (status: string) => {
    setStatusFilter(prev => 
      prev.includes(status) 
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  // Get unique values for filters
  const roles = Array.from(new Set(users.map(u => u.role)));
  const departmentNames = Array.from(new Set(departments.map(d => d.name)));
  const statuses = Array.from(new Set(users.map(u => u.status)));

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
  };

  const handleCloseEditDialog = () => {
    setSelectedUser(null);
  };

  return (
    <AppLayout title="User Management">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <h1 className="font-bold">User Management</h1>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="users" className="flex items-center gap-2">
              <UsersIcon className="h-4 w-4" />
              Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="invitations" className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Invitations ({invitations.length})
            </TabsTrigger>
            <TabsTrigger value="departments" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Departments ({departments.length})
            </TabsTrigger>
            <TabsTrigger value="organization" className="flex items-center gap-2">
              <GitBranch className="h-4 w-4" />
              Organization
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
              <div className="relative flex-grow mr-4">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search users..." 
                  className="pl-8"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                <CreateUserDialog departments={departments} />
              </div>
            </div>

            <UserFilters
              roles={roles}
              departments={departmentNames}
              statuses={statuses}
              roleFilter={roleFilter}
              departmentFilter={departmentFilter}
              statusFilter={statusFilter}
              onToggleRole={toggleRole}
              onToggleDepartment={toggleDepartment}
              onToggleStatus={toggleStatus}
            />

            {usersLoading ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="text-muted-foreground">Loading users...</div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <UserTable users={paginatedUsers} onEditUser={handleEditUser} />
                  {totalItems > 0 && (
                    <div className="p-4">
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={totalItems}
                        itemsPerPage={pageSize}
                        onPageChange={setCurrentPage}
                        onItemsPerPageChange={(newSize) => {
                          setPageSize(newSize);
                          setCurrentPage(1);
                        }}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="invitations">
            <InvitationsTab invitations={invitations} isLoading={invitationsLoading} />
          </TabsContent>

          <TabsContent value="departments">
            <DepartmentsTab departments={departments} isLoading={departmentsLoading} />
          </TabsContent>

          <TabsContent value="organization">
            <OrganizationTab 
              users={users} 
              departments={departments} 
              isLoading={usersLoading || departmentsLoading} 
            />
          </TabsContent>
        </Tabs>

        {/* Edit User Dialog */}
        <EditUserDialog
          user={selectedUser}
          users={users}
          departments={departments}
          open={!!selectedUser}
          onClose={handleCloseEditDialog}
        />
      </div>
    </AppLayout>
  );
}