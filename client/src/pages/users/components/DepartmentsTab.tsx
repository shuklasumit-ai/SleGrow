import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Building2, Users, Plus, Edit, Eye, Mail, Phone, Crown } from "lucide-react";
import type { Department, User } from "../types";

interface DepartmentsTabProps {
  departments: Department[];
  isLoading: boolean;
}

export function DepartmentsTab({ departments, isLoading }: DepartmentsTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [newDepartment, setNewDepartment] = useState({
    name: "",
    description: "",
  });
  const [editDepartment, setEditDepartment] = useState({
    name: "",
    description: "",
  });

  // Fetch users to calculate member counts and show members
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const createDepartmentMutation = useMutation({
    mutationFn: async (departmentData: { name: string; description?: string }) => {
      const response = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(departmentData),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create department");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      setOpen(false);
      setNewDepartment({ name: "", description: "" });
      toast({
        title: "Success",
        description: "Department created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateDepartmentMutation = useMutation({
    mutationFn: async (data: { id: number; name: string; description?: string }) => {
      const response = await fetch(`/api/departments/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.name, description: data.description }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update department");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      setEditOpen(false);
      setSelectedDepartment(null);
      toast({
        title: "Success",
        description: "Department updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!newDepartment.name) {
      toast({
        title: "Error",
        description: "Department name is required",
        variant: "destructive",
      });
      return;
    }
    createDepartmentMutation.mutate(newDepartment);
  };

  const handleEditSubmit = () => {
    if (!selectedDepartment || !editDepartment.name) {
      toast({
        title: "Error",
        description: "Department name is required",
        variant: "destructive",
      });
      return;
    }
    updateDepartmentMutation.mutate({
      id: selectedDepartment.id,
      ...editDepartment,
    });
  };

  const openEditDialog = (department: Department) => {
    setSelectedDepartment(department);
    setEditDepartment({
      name: department.name,
      description: department.description || "",
    });
    setEditOpen(true);
  };

  const openMembersSheet = (department: Department) => {
    setSelectedDepartment(department);
    setMembersOpen(true);
  };

  // Get member count for a department
  const getMemberCount = (departmentId: number) => {
    return users.filter(user => user.departmentId === departmentId).length;
  };

  // Get members for a department
  const getDepartmentMembers = (departmentId: number) => {
    return users.filter(user => user.departmentId === departmentId);
  };

  const getRoleLabel = (role: string) => {
    const roleLabels = {
      "admin": "Administrator",
      "executive_member": "Executive Member", 
      "sales_manager": "Sales Manager",
      "sales_person": "Sales Person"
    };
    return roleLabels[role as keyof typeof roleLabels] || role;
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin": return "destructive";
      case "executive_member": return "default";
      case "sales_manager": return "secondary";
      case "sales_person": return "outline";
      default: return "outline";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="text-muted-foreground">Loading departments...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Departments</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Department
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Department</DialogTitle>
              <DialogDescription>
                Add a new department to organize your team.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Department Name *</Label>
                <Input 
                  id="name"
                  value={newDepartment.name}
                  onChange={(e) => setNewDepartment({...newDepartment, name: e.target.value})}
                  placeholder="e.g., Customer Success"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description"
                  value={newDepartment.description}
                  onChange={(e) => setNewDepartment({...newDepartment, description: e.target.value})}
                  placeholder="Brief description of the department's role..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={createDepartmentMutation.isPending}
              >
                {createDepartmentMutation.isPending ? "Creating..." : "Create Department"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((department) => (
          <Card key={department.id}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="flex items-center">
                  <Building2 className="mr-2 h-4 w-4" />
                  {department.name}
                </CardTitle>
                <Badge variant={department.isActive ? "default" : "secondary"}>
                  {department.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {department.description && (
                  <p className="text-sm text-muted-foreground">
                    {department.description}
                  </p>
                )}
                <div className="flex items-center text-sm text-muted-foreground">
                  <Users className="mr-1 h-3 w-3" />
                  Members: {getMemberCount(department.id)}
                </div>
                <div className="text-xs text-muted-foreground">
                  Created: {new Date(department.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => openEditDialog(department)}
                >
                  <Edit className="mr-1 h-3 w-3" />
                  Edit
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => openMembersSheet(department)}
                >
                  <Eye className="mr-1 h-3 w-3" />
                  Members
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {departments.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-8 text-center">
              <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Departments</h3>
              <p className="text-muted-foreground mb-4">
                Create your first department to organize your team.
              </p>
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Department
                  </Button>
                </DialogTrigger>
              </Dialog>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Department Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Department</DialogTitle>
            <DialogDescription>
              Update the department information.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Department Name *</Label>
              <Input 
                id="edit-name"
                value={editDepartment.name}
                onChange={(e) => setEditDepartment({...editDepartment, name: e.target.value})}
                placeholder="e.g., Customer Success"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea 
                id="edit-description"
                value={editDepartment.description}
                onChange={(e) => setEditDepartment({...editDepartment, description: e.target.value})}
                placeholder="Brief description of the department's role..."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleEditSubmit}
              disabled={updateDepartmentMutation.isPending}
            >
              {updateDepartmentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Members Sheet */}
      <Sheet open={membersOpen} onOpenChange={setMembersOpen}>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle className="flex items-center">
              <Building2 className="mr-2 h-5 w-5" />
              {selectedDepartment?.name} Members
            </SheetTitle>
            <SheetDescription>
              View all members in this department
            </SheetDescription>
          </SheetHeader>
          
          <div className="mt-6">
            {selectedDepartment ? (
              <>
                <div className="mb-4 p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Total Members:</span>
                    <Badge variant="outline">
                      {getMemberCount(selectedDepartment.id)}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-4">
                  {getDepartmentMembers(selectedDepartment.id).length > 0 ? (
                    getDepartmentMembers(selectedDepartment.id).map((user) => (
                      <Card key={user.id}>
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-blue-100 text-blue-800 font-medium">
                                {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium truncate">
                                  {user.firstName} {user.lastName}
                                </p>
                                <Badge variant={getRoleBadgeVariant(user.role)} className="ml-2">
                                  <Crown className="h-3 w-3 mr-1" />
                                  {getRoleLabel(user.role)}
                                </Badge>
                              </div>
                              <div className="flex items-center space-x-4 mt-1">
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <Mail className="h-3 w-3 mr-1" />
                                  {user.email}
                                </div>
                                {user.phone && (
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <Phone className="h-3 w-3 mr-1" />
                                    {user.phone}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-sm font-medium text-muted-foreground mb-1">
                        No Members
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        This department doesn't have any members yet.
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}