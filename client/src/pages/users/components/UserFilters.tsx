import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ListFilter } from "lucide-react";

interface UserFiltersProps {
  roles: string[];
  departments: string[];
  statuses: string[];
  roleFilter: string[];
  departmentFilter: string[];
  statusFilter: string[];
  onToggleRole: (role: string) => void;
  onToggleDepartment: (department: string) => void;
  onToggleStatus: (status: string) => void;
}

export function UserFilters({
  roles,
  departments,
  statuses,
  roleFilter,
  departmentFilter,
  statusFilter,
  onToggleRole,
  onToggleDepartment,
  onToggleStatus,
}: UserFiltersProps) {
  const formatLabel = (text: string) => {
    return text.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="flex flex-wrap gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <ListFilter className="mr-2 h-4 w-4" />
            Role {roleFilter.length > 0 && `(${roleFilter.length})`}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuLabel>Roles</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {roles.map(role => (
            <DropdownMenuCheckboxItem
              key={role}
              checked={roleFilter.includes(role)}
              onCheckedChange={() => onToggleRole(role)}
            >
              {formatLabel(role)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <ListFilter className="mr-2 h-4 w-4" />
            Department {departmentFilter.length > 0 && `(${departmentFilter.length})`}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuLabel>Departments</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {departments.map(dept => (
            <DropdownMenuCheckboxItem
              key={dept}
              checked={departmentFilter.includes(dept)}
              onCheckedChange={() => onToggleDepartment(dept)}
            >
              {dept}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <ListFilter className="mr-2 h-4 w-4" />
            Status {statusFilter.length > 0 && `(${statusFilter.length})`}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuLabel>Status</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {statuses.map(status => (
            <DropdownMenuCheckboxItem
              key={status}
              checked={statusFilter.includes(status)}
              onCheckedChange={() => onToggleStatus(status)}
            >
              {formatLabel(status)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}