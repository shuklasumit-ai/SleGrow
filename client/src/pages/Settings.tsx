
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  User, 
  Building, 
  Lock, 
  Mail, 
  Bell, 
  Link, 
  Plus,
  MoreHorizontal,
  Edit3,
  Phone,
  Crown,
  Save,
  Shield
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

export default function Settings() {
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id] });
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
  return (
    <AppLayout title="Settings">
      <div className="max-w-6xl mx-auto">
        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="profile" className="flex items-center">
              <User className="mr-2 h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="company" className="flex items-center">
              <Building className="mr-2 h-4 w-4" />
              Company
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center">
              <Lock className="mr-2 h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center">
              <Bell className="mr-2 h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="integrations" className="flex items-center">
              <Link className="mr-2 h-4 w-4" />
              Integrations
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile">
            <div className="space-y-6">
              {isLoadingUser ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <div className="text-muted-foreground">Loading profile...</div>
                  </CardContent>
                </Card>
              ) : userDetails ? (
                <>
                  {/* Profile Header */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-lg font-bold text-blue-800">
                              {userDetails.firstName?.charAt(0)}{userDetails.lastName?.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <CardTitle className="text-xl">
                              {userDetails.firstName} {userDetails.lastName}
                            </CardTitle>
                            <CardDescription className="flex items-center space-x-2">
                              <Mail className="h-4 w-4" />
                              <span>{userDetails.email}</span>
                            </CardDescription>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant={getRoleBadgeVariant(userDetails.role)}>
                                <Crown className="h-3 w-3 mr-1" />
                                {getRoleLabel(userDetails.role)}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant={isEditing ? "outline" : "default"}
                          onClick={() => setIsEditing(!isEditing)}
                        >
                          <Edit3 className="h-4 w-4 mr-2" />
                          {isEditing ? "Cancel" : "Edit Profile"}
                        </Button>
                      </div>
                    </CardHeader>
                  </Card>

                  {/* Edit Profile Form */}
                  {isEditing ? (
                    <Card>
                      <CardHeader>
                        <CardTitle>Edit Profile</CardTitle>
                        <CardDescription>
                          Update your personal information. Email field is read-only.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <FormField
                                control={form.control}
                                name="firstName"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>First Name</FormLabel>
                                    <FormControl>
                                      <Input {...field} />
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
                                      <Input {...field} />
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
                                    <Input {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input 
                                value={userDetails.email} 
                                disabled 
                                className="bg-muted"
                              />
                              <div className="text-sm text-muted-foreground">
                                Email cannot be changed. Contact administrator for email changes.
                              </div>
                            </div>

                            <FormField
                              control={form.control}
                              name="phone"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Phone Number</FormLabel>
                                  <FormControl>
                                    <Input {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <FormField
                                control={form.control}
                                name="departmentId"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Department</FormLabel>
                                    <Select 
                                      onValueChange={(value) => field.onChange(value ? parseInt(value) : undefined)}
                                      value={field.value?.toString()}
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select department" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        {departments.map((dept) => (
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
                                    <FormLabel>Manager</FormLabel>
                                    <Select 
                                      onValueChange={(value) => field.onChange(value ? parseInt(value) : undefined)}
                                      value={field.value?.toString()}
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select manager" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        {allUsers
                                          .filter(user => user.id !== userDetails.id)
                                          .map((user) => (
                                            <SelectItem key={user.id} value={user.id.toString()}>
                                              {user.firstName} {user.lastName}
                                            </SelectItem>
                                          ))}
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <div className="flex justify-end space-x-2">
                              <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => setIsEditing(false)}
                              >
                                Cancel
                              </Button>
                              <Button 
                                type="submit" 
                                disabled={updateProfileMutation.isPending}
                              >
                                <Save className="h-4 w-4 mr-2" />
                                {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </CardContent>
                    </Card>
                  ) : (
                    /* Profile Display */
                    <Card>
                      <CardHeader>
                        <CardTitle>Personal Information</CardTitle>
                        <CardDescription>
                          Your current profile information.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <div className="text-sm font-medium text-gray-700">First Name</div>
                            <div className="text-sm text-gray-900">{userDetails.firstName || "Not set"}</div>
                          </div>
                          <div className="space-y-2">
                            <div className="text-sm font-medium text-gray-700">Last Name</div>
                            <div className="text-sm text-gray-900">{userDetails.lastName || "Not set"}</div>
                          </div>
                        </div>

                        <Separator />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <div className="text-sm font-medium text-gray-700">Username</div>
                            <div className="text-sm text-gray-900">{userDetails.username}</div>
                          </div>
                          <div className="space-y-2">
                            <div className="text-sm font-medium text-gray-700">Email</div>
                            <div className="text-sm text-gray-900 flex items-center">
                              <Mail className="h-3 w-3 mr-1" />
                              {userDetails.email}
                            </div>
                          </div>
                        </div>

                        <Separator />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <div className="text-sm font-medium text-gray-700">Phone</div>
                            <div className="text-sm text-gray-900 flex items-center">
                              <Phone className="h-3 w-3 mr-1" />
                              {userDetails.phone || "Not set"}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="text-sm font-medium text-gray-700">Department</div>
                            <div className="text-sm text-gray-900 flex items-center">
                              <Building className="h-3 w-3 mr-1" />
                              {userDetails.department?.name || "Not assigned"}
                            </div>
                          </div>
                        </div>

                        <Separator />

                        <div className="space-y-2">
                          <div className="text-sm font-medium text-gray-700">Manager</div>
                          <div className="text-sm text-gray-900 flex items-center">
                            <User className="h-3 w-3 mr-1" />
                            {userDetails.manager 
                              ? `${userDetails.manager.firstName} ${userDetails.manager.lastName}`
                              : "No manager assigned"
                            }
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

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
                </>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <div className="text-muted-foreground">Failed to load profile</div>
                  </CardContent>
                </Card>
              )}
              
              <Card>
                <CardHeader>
                  <CardTitle>Preferences</CardTitle>
                  <CardDescription>Manage your account preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select defaultValue="america_new_york">
                      <SelectTrigger id="timezone">
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="america_new_york">America/New York (EST)</SelectItem>
                          <SelectItem value="america_chicago">America/Chicago (CST)</SelectItem>
                          <SelectItem value="america_denver">America/Denver (MST)</SelectItem>
                          <SelectItem value="america_los_angeles">America/Los Angeles (PST)</SelectItem>
                          <SelectItem value="europe_london">Europe/London (GMT)</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select defaultValue="en">
                      <SelectTrigger id="language">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                        <SelectItem value="zh">Chinese</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button>Save Preferences</Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="company">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Company Information</CardTitle>
                  <CardDescription>Update your company details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-4">
                      <div className="h-20 w-20 rounded-lg bg-gray-200 flex items-center justify-center text-2xl font-bold">
                        AC
                      </div>
                      <Button variant="outline">Change Logo</Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company-name">Company Name</Label>
                    <Input id="company-name" defaultValue="Acme Corporation" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company-website">Website</Label>
                    <Input id="company-website" defaultValue="https://acme.example.com" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company-industry">Industry</Label>
                    <Select defaultValue="technology">
                      <SelectTrigger id="company-industry">
                        <SelectValue placeholder="Select industry" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="technology">Technology</SelectItem>
                        <SelectItem value="finance">Finance</SelectItem>
                        <SelectItem value="healthcare">Healthcare</SelectItem>
                        <SelectItem value="education">Education</SelectItem>
                        <SelectItem value="retail">Retail</SelectItem>
                        <SelectItem value="manufacturing">Manufacturing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company-size">Company Size</Label>
                    <Select defaultValue="50_99">
                      <SelectTrigger id="company-size">
                        <SelectValue placeholder="Select company size" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1_9">1-9 employees</SelectItem>
                        <SelectItem value="10_49">10-49 employees</SelectItem>
                        <SelectItem value="50_99">50-99 employees</SelectItem>
                        <SelectItem value="100_499">100-499 employees</SelectItem>
                        <SelectItem value="500_999">500-999 employees</SelectItem>
                        <SelectItem value="1000_plus">1000+ employees</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button>Save Company Info</Button>
                </CardFooter>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle>Team Members</CardTitle>
                    <CardDescription>Manage your team access</CardDescription>
                  </div>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Member
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 border rounded-md">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-brand-blue text-white rounded-full flex items-center justify-center text-sm font-medium">
                          JD
                        </div>
                        <div>
                          <div className="font-medium">John Doe</div>
                          <div className="text-sm text-muted-foreground">john.doe@example.com</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge>Admin</Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Edit</DropdownMenuItem>
                            <DropdownMenuItem>Remove</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 border rounded-md">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-brand-blue text-white rounded-full flex items-center justify-center text-sm font-medium">
                          JS
                        </div>
                        <div>
                          <div className="font-medium">Jane Smith</div>
                          <div className="text-sm text-muted-foreground">jane.smith@example.com</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge>Manager</Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Edit</DropdownMenuItem>
                            <DropdownMenuItem>Remove</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 border rounded-md">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-brand-blue text-white rounded-full flex items-center justify-center text-sm font-medium">
                          RD
                        </div>
                        <div>
                          <div className="font-medium">Robert Davis</div>
                          <div className="text-sm text-muted-foreground">robert.davis@example.com</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge>Sales Rep</Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Edit</DropdownMenuItem>
                            <DropdownMenuItem>Remove</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="security">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                  <CardDescription>Update your password</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Current Password</Label>
                    <Input id="current-password" type="password" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input id="new-password" type="password" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <Input id="confirm-password" type="password" />
                  </div>
                </CardContent>
                <CardFooter>
                  <Button>Update Password</Button>
                </CardFooter>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Two-Factor Authentication</CardTitle>
                  <CardDescription>Add an extra layer of security to your account</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="font-medium">Authenticator App</div>
                      <div className="text-sm text-muted-foreground">
                        Use an authenticator app to generate verification codes
                      </div>
                    </div>
                    <Switch />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="font-medium">SMS Authentication</div>
                      <div className="text-sm text-muted-foreground">
                        Receive verification codes via SMS
                      </div>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="font-medium">Email Authentication</div>
                      <div className="text-sm text-muted-foreground">
                        Receive verification codes via email
                      </div>
                    </div>
                    <Switch />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Sessions</CardTitle>
                  <CardDescription>Manage your active sessions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 border rounded-md bg-muted/50">
                      <div>
                        <div className="font-medium">Current Session</div>
                        <div className="text-sm text-muted-foreground">
                          Windows 11 • Chrome • New York, USA
                        </div>
                      </div>
                      <Badge variant="outline" className="ml-auto">Active</Badge>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 border rounded-md">
                      <div>
                        <div className="font-medium">Mobile App</div>
                        <div className="text-sm text-muted-foreground">
                          iOS 16 • LeadNexus Mobile • New York, USA
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="ml-auto">
                        Sign Out
                      </Button>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 border rounded-md">
                      <div>
                        <div className="font-medium">Laptop</div>
                        <div className="text-sm text-muted-foreground">
                          macOS • Firefox • Boston, USA
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="ml-auto">
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button variant="outline">Sign Out All Other Sessions</Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Manage how you receive notifications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-medium mb-3">Email Notifications</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Lead Assignments</div>
                          <div className="text-sm text-muted-foreground">
                            When a lead is assigned to you
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Quote Updates</div>
                          <div className="text-sm text-muted-foreground">
                            When a quote is viewed or accepted
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Task Reminders</div>
                          <div className="text-sm text-muted-foreground">
                            For upcoming and overdue tasks
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">System Updates</div>
                          <div className="text-sm text-muted-foreground">
                            New features and maintenance notifications
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Marketing Emails</div>
                          <div className="text-sm text-muted-foreground">
                            Product updates and promotional content
                          </div>
                        </div>
                        <Switch />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium mb-3">In-App Notifications</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Lead Activity</div>
                          <div className="text-sm text-muted-foreground">
                            When leads interact with quotes or emails
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Team Messages</div>
                          <div className="text-sm text-muted-foreground">
                            When team members mention you
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Task Due Dates</div>
                          <div className="text-sm text-muted-foreground">
                            When tasks are approaching deadlines
                          </div>
                        </div>
                        <Switch defaultChecked />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium mb-3">Notification Schedule</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Do Not Disturb</div>
                          <div className="text-sm text-muted-foreground">
                            Pause all notifications during certain hours
                          </div>
                        </div>
                        <Switch />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="dnd-from">From</Label>
                          <Select disabled defaultValue="20:00">
                            <SelectTrigger id="dnd-from">
                              <SelectValue placeholder="Select time" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="18:00">6:00 PM</SelectItem>
                              <SelectItem value="19:00">7:00 PM</SelectItem>
                              <SelectItem value="20:00">8:00 PM</SelectItem>
                              <SelectItem value="21:00">9:00 PM</SelectItem>
                              <SelectItem value="22:00">10:00 PM</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="dnd-to">To</Label>
                          <Select disabled defaultValue="08:00">
                            <SelectTrigger id="dnd-to">
                              <SelectValue placeholder="Select time" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="06:00">6:00 AM</SelectItem>
                              <SelectItem value="07:00">7:00 AM</SelectItem>
                              <SelectItem value="08:00">8:00 AM</SelectItem>
                              <SelectItem value="09:00">9:00 AM</SelectItem>
                              <SelectItem value="10:00">10:00 AM</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button>Save Notification Preferences</Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="integrations">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Connected Applications</CardTitle>
                  <CardDescription>Manage your connected applications and services</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center p-4 border rounded-md">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 rounded bg-blue-100 flex items-center justify-center text-blue-600">
                        <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-medium">Google Calendar</div>
                        <div className="text-sm text-muted-foreground">
                          Sync meetings and appointments
                        </div>
                      </div>
                    </div>
                    <div>
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Connected</Badge>
                      <Button variant="ghost" size="sm" className="ml-2">
                        Configure
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center p-4 border rounded-md">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 rounded bg-blue-100 flex items-center justify-center text-blue-600">
                        <Mail className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="font-medium">Gmail</div>
                        <div className="text-sm text-muted-foreground">
                          Track and send emails
                        </div>
                      </div>
                    </div>
                    <div>
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Connected</Badge>
                      <Button variant="ghost" size="sm" className="ml-2">
                        Configure
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center p-4 border rounded-md">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 rounded bg-gray-100 flex items-center justify-center text-gray-600">
                        <Building className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="font-medium">Salesforce</div>
                        <div className="text-sm text-muted-foreground">
                          Sync CRM data
                        </div>
                      </div>
                    </div>
                    <div>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center p-4 border rounded-md">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 rounded bg-gray-100 flex items-center justify-center text-gray-600">
                        <Edit3 className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="font-medium">DocuSign</div>
                        <div className="text-sm text-muted-foreground">
                          Electronic document signing
                        </div>
                      </div>
                    </div>
                    <div>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>API Access</CardTitle>
                  <CardDescription>Manage your API keys and access tokens</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="api-key">API Key</Label>
                    <div className="flex">
                      <Input id="api-key" value="••••••••••••••••••••••••••••••" readOnly className="flex-1 rounded-r-none" />
                      <Button variant="outline" className="rounded-l-none">
                        Copy
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      This key is used to authenticate API requests from your applications
                    </p>
                  </div>
                  
                  <div className="pt-4">
                    <h3 className="font-medium mb-3">Active Tokens</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 border rounded-md">
                        <div>
                          <div className="font-medium">Mobile App</div>
                          <div className="text-sm text-muted-foreground">
                            Created on Apr 5, 2025
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" className="text-red-500">
                          Revoke
                        </Button>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 border rounded-md">
                        <div>
                          <div className="font-medium">Website Integration</div>
                          <div className="text-sm text-muted-foreground">
                            Created on Mar 20, 2025
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" className="text-red-500">
                          Revoke
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button>Generate New API Key</Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>
          

        </Tabs>
      </div>
    </AppLayout>
  );
}
