import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, Settings, Plus, UserPlus, History, MoreHorizontal, Edit2, Trash2, UserMinus, Crown, Calendar, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { format } from "date-fns";

// Form schemas
const createTeamSchema = z.object({
  name: z.string().min(1, "Team name is required"),
  description: z.string().optional(),
});

const addMemberSchema = z.object({
  userId: z.string().min(1, "Please select a user"),
  role: z.enum(["member", "admin"]).default("member"),
});

type CreateTeamData = z.infer<typeof createTeamSchema>;
type AddMemberData = z.infer<typeof addMemberSchema>;

interface Team {
  id: number;
  name: string;
  description?: string;
  ownerId: number;
  isActive: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

interface TeamMember {
  id: number;
  teamId: number;
  userId: number;
  role: string;
  addedBy: number;
  addedAt: string;
  isActive: boolean;
  user: {
    id: number;
    firstName?: string;
    lastName?: string;
    email: string;
    role: string;
  };
}

interface User {
  id: number;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
}

interface TeamMembershipLog {
  id: number;
  teamId: number;
  userId: number;
  action: string;
  previousRole: string | null;
  newRole: string | null;
  performedBy: number;
  notes: string | null;
  createdAt: string;
}

export default function Teams() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [teamHistoryDialogOpen, setTeamHistoryDialogOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedTeamForMembers, setSelectedTeamForMembers] = useState<number | null>(null);
  const [selectedTeamForHistory, setSelectedTeamForHistory] = useState<number | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<Team | null>(null);

  // Queries
  const { data: teams = [], isLoading: teamsLoading } = useQuery<Team[]>({
    queryKey: ['/api/teams'],
  });

  const { data: teamStats } = useQuery<{ totalTeams: number; totalMembers: number; activeTeams: number }>({
    queryKey: ['/api/teams/stats'],
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['/api/users'],
  });

  const { data: teamMembers = [] } = useQuery<TeamMember[]>({
    queryKey: [`/api/teams/${selectedTeamForMembers}/members`],
    enabled: !!selectedTeamForMembers,
  });

  const { data: teamHistory = [] } = useQuery<TeamMembershipLog[]>({
    queryKey: [`/api/teams/${selectedTeamForHistory}/logs`],
    enabled: !!selectedTeamForHistory,
  });

  // Forms
  const createForm = useForm<CreateTeamData>({
    resolver: zodResolver(createTeamSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const editForm = useForm<CreateTeamData>({
    resolver: zodResolver(createTeamSchema),
  });

  const addMemberForm = useForm<AddMemberData>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      role: "member",
    },
  });

  // Mutations
  const createTeamMutation = useMutation({
    mutationFn: async (data: CreateTeamData) => {
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create team');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams'] });
      queryClient.invalidateQueries({ queryKey: ['/api/teams/stats'] });
      setCreateDialogOpen(false);
      createForm.reset();
      toast({
        title: "Success",
        description: "Team created successfully",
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

  const updateTeamMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: CreateTeamData }) => {
      const response = await fetch(`/api/teams/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update team');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams'] });
      setEditDialogOpen(false);
      setSelectedTeam(null);
      toast({
        title: "Success",
        description: "Team updated successfully",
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

  const deleteTeamMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/teams/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete team');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams'] });
      queryClient.invalidateQueries({ queryKey: ['/api/teams/stats'] });
      setShowDeleteDialog(false);
      setTeamToDelete(null);
      toast({
        title: "Success",
        description: "Team deleted successfully",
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

  const addMemberMutation = useMutation({
    mutationFn: async ({ teamId, data }: { teamId: number; data: { userId: number; role: string } }) => {
      const response = await fetch(`/api/teams/${teamId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add team member');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/teams/${selectedTeamForMembers}/members`] });
      queryClient.invalidateQueries({ queryKey: ['/api/teams/stats'] });
      setAddMemberDialogOpen(false);
      addMemberForm.reset();
      toast({
        title: "Success",
        description: "Team member added successfully",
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

  const removeMemberMutation = useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: number; userId: number }) => {
      const response = await fetch(`/api/teams/${teamId}/members/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to remove team member');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/teams/${selectedTeamForMembers}/members`] });
      queryClient.invalidateQueries({ queryKey: ['/api/teams/stats'] });
      toast({
        title: "Success",
        description: "Team member removed successfully",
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

  const onCreateSubmit = (data: CreateTeamData) => {
    createTeamMutation.mutate(data);
  };

  const onEditSubmit = (data: CreateTeamData) => {
    if (selectedTeam) {
      updateTeamMutation.mutate({ id: selectedTeam.id, data });
    }
  };

  const onAddMemberSubmit = (data: AddMemberData) => {
    if (selectedTeamForMembers) {
      addMemberMutation.mutate({
        teamId: selectedTeamForMembers,
        data: { userId: parseInt(data.userId), role: data.role }
      });
    }
  };

  const handleEditTeam = (team: Team) => {
    setSelectedTeam(team);
    editForm.reset({
      name: team.name,
      description: team.description || "",
    });
    setEditDialogOpen(true);
  };

  const handleDeleteTeam = (team: Team) => {
    setTeamToDelete(team);
    setShowDeleteDialog(true);
  };

  const handleRemoveMember = (teamId: number, userId: number) => {
    removeMemberMutation.mutate({ teamId, userId });
  };

  const handleViewTeamHistory = (teamId: number, teamName: string) => {
    setSelectedTeamForHistory(teamId);
    setSelectedTeam({ id: teamId, name: teamName } as Team);
    setTeamHistoryDialogOpen(true);
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-800';
      case 'admin':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'added':
        return 'text-green-600';
      case 'removed':
        return 'text-red-600';
      case 'role_changed':
        return 'text-blue-600';
      default:
        return 'text-gray-600';
    }
  };

  const getUserInitials = (firstName?: string, lastName?: string, email?: string) => {
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    if (email) {
      return email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const formatAction = (action: string) => {
    switch (action) {
      case 'added':
        return 'Added to team';
      case 'removed':
        return 'Removed from team';
      case 'role_changed':
        return 'Role changed';
      default:
        return action;
    }
  };



  const availableUsers = users.filter(user => 
    !teamMembers.some(member => 
      (member.user && member.user.id === user.id) || member.userId === user.id
    )
  );

  return (
    <AppLayout title="Team Management">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <Building2 className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold">Team Management</h1>
          </div>
          
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Team
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Team</DialogTitle>
                <DialogDescription>
                  Create a new team to organize your members and manage projects.
                </DialogDescription>
              </DialogHeader>
              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                  <FormField
                    control={createForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Team Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter team name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter team description" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="submit" disabled={createTeamMutation.isPending}>
                      {createTeamMutation.isPending ? 'Creating...' : 'Create Team'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Teams</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{teamStats?.totalTeams || 0}</div>
              <p className="text-xs text-muted-foreground">
                Active teams in organization
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Team Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{teamStats?.totalMembers || 0}</div>
              <p className="text-xs text-muted-foreground">
                Total members across teams
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Teams</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{teamStats?.activeTeams || 0}</div>
              <p className="text-xs text-muted-foreground">
                Currently active teams
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Teams Table */}
        <Card>
          <CardHeader>
            <CardTitle>Teams</CardTitle>
            <CardDescription>
              Manage your organization's teams and their members.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {teamsLoading ? (
              <div className="text-center py-8">Loading teams...</div>
            ) : teams.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No Teams Yet</h3>
                <p className="text-gray-500 mb-6">
                  Get started by creating your first team to organize your members.
                </p>
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Team
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Team Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teams.map((team: Team) => (
                    <TableRow key={team.id}>
                      <TableCell className="font-medium">{team.name}</TableCell>
                      <TableCell>{team.description || '-'}</TableCell>
                      <TableCell>
                        <Sheet>
                          <SheetTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedTeamForMembers(team.id)}
                            >
                              <Users className="h-4 w-4 mr-2" />
                              View Members
                            </Button>
                          </SheetTrigger>
                          <SheetContent className="w-[800px] sm:w-[540px]">
                            <SheetHeader>
                              <SheetTitle>{team.name} - Members</SheetTitle>
                              <SheetDescription>
                                Manage team members and their roles.
                              </SheetDescription>
                            </SheetHeader>
                            <div className="mt-6 space-y-4">
                              <div className="flex justify-between items-center">
                                <h4 className="text-sm font-medium">Team Members</h4>
                                <Dialog open={addMemberDialogOpen} onOpenChange={setAddMemberDialogOpen}>
                                  <DialogTrigger asChild>
                                    <Button size="sm">
                                      <UserPlus className="h-4 w-4 mr-2" />
                                      Add Member
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent>
                                    <DialogHeader>
                                      <DialogTitle>Add Team Member</DialogTitle>
                                      <DialogDescription>
                                        Add a new member to {team.name}.
                                      </DialogDescription>
                                    </DialogHeader>
                                    <Form {...addMemberForm}>
                                      <form onSubmit={addMemberForm.handleSubmit(onAddMemberSubmit)} className="space-y-4">
                                        <FormField
                                          control={addMemberForm.control}
                                          name="userId"
                                          render={({ field }) => (
                                            <FormItem>
                                              <FormLabel>Select User</FormLabel>
                                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                  <SelectTrigger>
                                                    <SelectValue placeholder="Choose a user" />
                                                  </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                  {availableUsers.map((user) => (
                                                    <SelectItem key={user.id} value={user.id.toString()}>
                                                      {user.firstName && user.lastName 
                                                        ? `${user.firstName} ${user.lastName} (${user.email})`
                                                        : user.email
                                                      }
                                                    </SelectItem>
                                                  ))}
                                                </SelectContent>
                                              </Select>
                                              <FormMessage />
                                            </FormItem>
                                          )}
                                        />
                                        <FormField
                                          control={addMemberForm.control}
                                          name="role"
                                          render={({ field }) => (
                                            <FormItem>
                                              <FormLabel>Role</FormLabel>
                                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                  <SelectTrigger>
                                                    <SelectValue />
                                                  </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                  <SelectItem value="member">Member</SelectItem>
                                                  <SelectItem value="admin">Admin</SelectItem>
                                                </SelectContent>
                                              </Select>
                                              <FormMessage />
                                            </FormItem>
                                          )}
                                        />
                                        <DialogFooter>
                                          <Button type="submit" disabled={addMemberMutation.isPending}>
                                            {addMemberMutation.isPending ? 'Adding...' : 'Add Member'}
                                          </Button>
                                        </DialogFooter>
                                      </form>
                                    </Form>
                                  </DialogContent>
                                </Dialog>
                              </div>
                              
                              <div className="space-y-3">
                                {teamMembers.map((member) => (
                                  <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                                    <div className="flex items-center space-x-3">
                                      <Avatar>
                                        <AvatarFallback>
                                          {member.user ? getUserInitials(member.user.firstName, member.user.lastName, member.user.email) : 'U'}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div>
                                        <p className="font-medium">
                                          {member.user?.firstName && member.user?.lastName 
                                            ? `${member.user.firstName} ${member.user.lastName}`
                                            : member.user?.email || 'Unknown User'
                                          }
                                        </p>
                                        <p className="text-sm text-muted-foreground">{member.user?.email || 'No email'}</p>
                                      </div>
                                      <Badge className={getRoleColor(member.role)}>
                                        {member.role === 'owner' && <Crown className="h-3 w-3 mr-1" />}
                                        {member.role}
                                      </Badge>
                                    </div>
                                    {member.role !== 'owner' && member.user && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleRemoveMember(selectedTeamForMembers!, member.user.id)}
                                      >
                                        <UserMinus className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </SheetContent>
                        </Sheet>
                      </TableCell>
                      <TableCell>
                        {format(new Date(team.createdAt), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditTeam(team)}>
                              <Edit2 className="h-4 w-4 mr-2" />
                              Edit Team
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleViewTeamHistory(team.id, team.name)}>
                              <History className="h-4 w-4 mr-2" />
                              View History
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteTeam(team)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Team
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Edit Team Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Team</DialogTitle>
              <DialogDescription>
                Update team information and settings.
              </DialogDescription>
            </DialogHeader>
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Team Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter team name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Enter team description" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={updateTeamMutation.isPending}>
                    {updateTeamMutation.isPending ? 'Updating...' : 'Update Team'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Team History Sheet */}
        <Sheet open={teamHistoryDialogOpen} onOpenChange={setTeamHistoryDialogOpen}>
          <SheetContent className="w-[90vw] sm:w-[800px] max-w-none flex flex-col">
            <SheetHeader className="border-b pb-4 mb-4 flex-shrink-0">
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-sm">
                  <History className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1">
                  <SheetTitle className="text-lg font-semibold text-gray-900 mb-0.5">
                    {selectedTeam?.name}
                  </SheetTitle>
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <Building2 className="h-3 w-3" />
                    <span>Team Member Activity Log</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="bg-blue-50 px-2 py-1 rounded-full">
                    <span className="text-xs font-medium text-blue-700">
                      {teamHistory.length} {teamHistory.length === 1 ? 'Entry' : 'Entries'}
                    </span>
                  </div>
                </div>
              </div>
              <SheetDescription className="text-sm text-gray-600 leading-relaxed">
                Complete audit trail of member management activities for this team.
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto pr-2 -mr-2">
              <div className="space-y-3">
                {teamHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="p-3 bg-gray-50 rounded-full mx-auto w-fit mb-3">
                      <History className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-700 mb-1">No Activity History</h3>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto">
                      Member activities will appear here as they happen.
                    </p>
                  </div>
                ) : (
                  teamHistory.map((log) => {
                    const performer = users.find(u => u.id === log.performedBy);
                    const targetUser = users.find(u => u.id === log.userId);
                    
                    return (
                      <div key={log.id} className="border border-gray-200 rounded-xl p-4 bg-white hover:shadow-sm transition-shadow">
                        <div className="flex items-start space-x-4">
                          <div className={`p-2 rounded-full flex-shrink-0 ${
                            log.action === 'added' ? 'bg-green-100' :
                            log.action === 'removed' ? 'bg-red-100' :
                            'bg-blue-100'
                          }`}>
                            <User className={`h-4 w-4 ${getActionColor(log.action)}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-1">
                                  <Badge className={`text-xs px-2 py-1 ${
                                    log.action === 'added' ? 'bg-green-500 hover:bg-green-600' :
                                    log.action === 'removed' ? 'bg-red-500 hover:bg-red-600' :
                                    'bg-blue-500 hover:bg-blue-600'
                                  }`}>
                                    {formatAction(log.action)}
                                  </Badge>
                                  {log.newRole && (
                                    <Badge variant="outline" className="text-xs bg-gray-50">
                                      {log.newRole}
                                    </Badge>
                                  )}
                                </div>
                                <h4 className="font-medium text-gray-900 text-sm leading-tight">
                                  {targetUser ? (
                                    targetUser.firstName && targetUser.lastName 
                                      ? `${targetUser.firstName} ${targetUser.lastName}`
                                      : targetUser.email
                                  ) : 'Unknown User'}
                                </h4>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {format(new Date(log.createdAt), 'MMM dd, yyyy • hh:mm a')}
                                </p>
                              </div>
                            </div>
                            
                            {log.previousRole && log.newRole && (
                              <div className="bg-blue-50 rounded-lg p-2 mb-2">
                                <div className="flex items-center space-x-2 text-xs">
                                  <span className="text-gray-600">Role changed:</span>
                                  <Badge variant="outline" className="bg-white text-xs">{log.previousRole}</Badge>
                                  <span className="text-gray-400">→</span>
                                  <Badge variant="outline" className="bg-blue-100 text-blue-700 text-xs">{log.newRole}</Badge>
                                </div>
                              </div>
                            )}
                            
                            {log.notes && (
                              <div className="bg-gray-50 rounded-lg p-2 mb-2">
                                <p className="text-xs text-gray-700">
                                  <span className="font-medium text-gray-500">Note:</span> {log.notes}
                                </p>
                              </div>
                            )}
                            
                            {performer && (
                              <div className="flex items-center space-x-1 text-xs text-gray-500 pt-1 border-t border-gray-100">
                                <User className="h-3 w-3" />
                                <span>
                                  Performed by <span className="font-medium text-gray-700">
                                    {performer.firstName && performer.lastName 
                                      ? `${performer.firstName} ${performer.lastName}`
                                      : performer.email
                                    }
                                  </span>
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the team
                "{teamToDelete?.name}" and remove all its members.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (teamToDelete) {
                    deleteTeamMutation.mutate(teamToDelete.id);
                  }
                }}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete Team
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}