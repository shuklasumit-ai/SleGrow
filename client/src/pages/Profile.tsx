import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { User, Mail, Phone, Building, Crown, Save, Edit3 } from "lucide-react";
import type { User as UserType, Department } from "./users/types";

const profileUpdateSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  phone: z.string().optional(),
  departmentId: z.number().optional(),
  managerId: z.number().optional(),
});

type ProfileUpdateData = z.infer<typeof profileUpdateSchema>;

export default function Profile() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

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

  // Fetch user details
  const { data: userDetails, isLoading: isLoadingUser } = useQuery({
    queryKey: ["/api/users", currentUser?.id],
    queryFn: async () => {
      const response = await fetch(`/api/users/${currentUser?.id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch user details");
      }
      return response.json();
    },
    enabled: !!currentUser?.id,
  });

  // Fetch departments
  const { data: departments = [] } = useQuery({
    queryKey: ["/api/departments"],
  });

  // Fetch all users for manager selection
  const { data: allUsers = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const form = useForm<ProfileUpdateData>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      firstName: userDetails?.firstName || "",
      lastName: userDetails?.lastName || "",
      username: userDetails?.username || "",
      phone: userDetails?.phone || "",
      departmentId: userDetails?.departmentId || undefined,
      managerId: userDetails?.managerId || undefined,
    },
  });

  // Reset form when user details change
  useEffect(() => {
    if (userDetails) {
      form.reset({
        firstName: userDetails.firstName || "",
        lastName: userDetails.lastName || "",
        username: userDetails.username || "",
        phone: userDetails.phone || "",
        departmentId: userDetails.departmentId || undefined,
        managerId: userDetails.managerId || undefined,
      });
    }
  }, [userDetails, form]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileUpdateData) => {
      const response = await fetch(`/api/users/${currentUser?.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update profile");
      }
      
      return response.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id] });
      
      // Update the token with new username if it changed
      if (updatedUser.username !== currentUser?.username) {
        const newToken = Buffer.from(JSON.stringify({
          ...currentUser,
          username: updatedUser.username,
        })).toString('base64');
        localStorage.setItem("token", newToken);
      }
      
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileUpdateData) => {
    updateProfileMutation.mutate(data);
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

  // Filter potential managers (exclude self and those with lower hierarchy)
  const potentialManagers = allUsers.filter((u: UserType) => {
    if (!userDetails) return false;
    if (u.id === userDetails.id) return false; // Can't be manager of self
    
    // Only show users with higher or equal roles as potential managers
    const roleHierarchy = {
      "admin": 4,
      "executive_member": 3,
      "sales_manager": 2,
      "sales_person": 1
    };
    
    return roleHierarchy[u.role as keyof typeof roleHierarchy] >= roleHierarchy[userDetails.role as keyof typeof roleHierarchy];
  });

  if (isLoadingUser) {
    return (
      <AppLayout title="My Profile">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      </AppLayout>
    );
  }

  if (!userDetails) {
    return (
      <AppLayout title="My Profile">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">Unable to load profile information</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="My Profile">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-xl font-bold text-blue-800">
                    {userDetails.firstName?.charAt(0)}{userDetails.lastName?.charAt(0)}
                  </span>
                </div>
                <div>
                  <CardTitle className="text-2xl">
                    {userDetails.firstName} {userDetails.lastName}
                  </CardTitle>
                  <CardDescription className="flex items-center space-x-4 mt-2">
                    <div className="flex items-center space-x-1">
                      <Mail className="h-4 w-4" />
                      <span>{userDetails.email}</span>
                    </div>
                    {userDetails.phone && (
                      <div className="flex items-center space-x-1">
                        <Phone className="h-4 w-4" />
                        <span>{userDetails.phone}</span>
                      </div>
                    )}
                  </CardDescription>
                  <div className="flex items-center space-x-2 mt-2">
                    <Badge variant={getRoleBadgeVariant(userDetails.role)}>
                      <Crown className="h-3 w-3 mr-1" />
                      {getRoleLabel(userDetails.role)}
                    </Badge>
                    <Badge variant="outline">
                      {userDetails.status.replace("_", " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                    </Badge>
                  </div>
                </div>
              </div>
              <Button
                onClick={() => setIsEditing(!isEditing)}
                variant={isEditing ? "outline" : "default"}
              >
                <Edit3 className="h-4 w-4 mr-2" />
                {isEditing ? "Cancel" : "Edit Profile"}
              </Button>
            </div>
          </CardHeader>
        </Card>

        {/* Profile Form */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              {isEditing 
                ? "Update your personal and organizational information. Note: Email address cannot be changed."
                : "Your current profile information."
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-blue-600" />
                    <h3 className="font-semibold">Personal Information</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input {...field} disabled={!isEditing} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Email Address</label>
                      <Input 
                        value={userDetails.email} 
                        disabled 
                        className="bg-gray-50"
                      />
                      <p className="text-xs text-gray-500">Email address cannot be changed</p>
                    </div>

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} placeholder="Enter phone number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <Separator />

                {/* Organizational Information */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Building className="h-4 w-4 text-blue-600" />
                    <h3 className="font-semibold">Organizational Information</h3>
                  </div>

                  <FormField
                    control={form.control}
                    name="departmentId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select 
                          onValueChange={(value) => field.onChange(value === "none" ? undefined : Number(value))} 
                          value={field.value?.toString() || "none"}
                          disabled={!isEditing}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select department" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">No department</SelectItem>
                            {departments.map((dept: Department) => (
                              <SelectItem key={dept.id} value={dept.id.toString()}>
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="managerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Manager (Optional)</FormLabel>
                        <Select 
                          onValueChange={(value) => field.onChange(value === "none" ? undefined : Number(value))} 
                          value={field.value?.toString() || "none"}
                          disabled={!isEditing}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select manager" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">
                              <span className="text-muted-foreground">No manager</span>
                            </SelectItem>
                            {potentialManagers.map((manager: UserType) => (
                              <SelectItem key={manager.id} value={manager.id.toString()}>
                                <div className="flex items-center space-x-2">
                                  <span>{manager.firstName} {manager.lastName}</span>
                                  <Badge variant="outline" className="text-xs">
                                    {getRoleLabel(manager.role)}
                                  </Badge>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {isEditing && (
                  <>
                    <Separator />
                    <div className="flex justify-end space-x-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={updateProfileMutation.isPending}>
                        <Save className="h-4 w-4 mr-2" />
                        {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>
              Read-only account details and system information.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-700">User ID</div>
                <div className="text-sm text-gray-900">#{userDetails.id}</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-700">Account Status</div>
                <div>
                  <Badge variant="outline">
                    {userDetails.status.replace("_", " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-700">Member Since</div>
                <div className="text-sm text-gray-900">
                  {new Date(userDetails.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-700">Last Login</div>
                <div className="text-sm text-gray-900">
                  {userDetails.lastLogin 
                    ? new Date(userDetails.lastLogin).toLocaleDateString()
                    : "Never"
                  }
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}