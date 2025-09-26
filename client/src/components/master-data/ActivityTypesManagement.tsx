import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Activity,
  Filter,
  SortAsc,
  SortDesc,
  Calendar,
  User
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ActivityTypeForm } from "./ActivityTypeForm";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import type { ActivityType } from "@shared/schema";

export function ActivityTypesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingActivityType, setEditingActivityType] = useState<ActivityType | null>(null);
  
  const queryClient = useQueryClient();

  // Fetch activity types with search
  const { data: activityTypes = [], isLoading, error } = useQuery({
    queryKey: ["/api/activity-types", searchTerm],
    queryFn: () => apiRequest(`/api/activity-types${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`),
  });

  // Fetch activity type statistics
  const { data: stats } = useQuery<{
    total: number;
    active: number;
    inactive: number;
    system: number;
    user: number;
  }>({
    queryKey: ["/api/activity-types/stats"],
  });

  // Delete activity type mutation
  const deleteActivityTypeMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/activity-types/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activity-types"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-types/stats"] });
      toast.success("Activity type deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete activity type");
    },
  });

  const handleDelete = (activityType: ActivityType) => {
    deleteActivityTypeMutation.mutate(activityType.id);
  };

  const handleEdit = (activityType: ActivityType) => {
    setEditingActivityType(activityType);
  };

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ["/api/activity-types"] });
    queryClient.invalidateQueries({ queryKey: ["/api/activity-types/stats"] });
  };

  const handleEditSuccess = () => {
    setEditingActivityType(null);
    queryClient.invalidateQueries({ queryKey: ["/api/activity-types"] });
    queryClient.invalidateQueries({ queryKey: ["/api/activity-types/stats"] });
  };

  // Sort activity types
  const sortedActivityTypes = [...activityTypes].sort((a, b) => {
    const dateA = new Date(a.createdAt || '').getTime();
    const dateB = new Date(b.createdAt || '').getTime();
    return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
  });

  const toggleSort = () => {
    setSortOrder(prev => prev === "desc" ? "asc" : "desc");
  };

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            Failed to load activity types. Please try again.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      {/* Header and Stats */}
      <div className="flex flex-col gap-3 sm:gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-brand-blue flex items-center gap-2">
              <Activity className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 flex-shrink-0" />
              Activity Types
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
              Define and manage activity categories that will be used in activity tracking
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-brand-blue hover:bg-brand-blue/90 w-full sm:w-auto flex-shrink-0">
                <Plus className="h-4 w-4 mr-2" />
                Add Activity Type
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Activity Type</DialogTitle>
                <DialogDescription>
                  Add a new activity type. The code will be generated automatically.
                </DialogDescription>
              </DialogHeader>
              <ActivityTypeForm onSuccess={handleCreateSuccess} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Total Types</p>
                    <p className="text-xl sm:text-2xl font-bold text-brand-blue">{stats.total}</p>
                  </div>
                  <Activity className="h-6 w-6 sm:h-8 sm:w-8 text-brand-blue/60 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">System Types</p>
                    <p className="text-xl sm:text-2xl font-bold text-blue-600">{stats.system}</p>
                  </div>
                  <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">User Types</p>
                    <p className="text-xl sm:text-2xl font-bold text-purple-600">{stats.user}</p>
                  </div>
                  <User className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600/60 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Active</p>
                    <p className="text-xl sm:text-2xl font-bold text-green-600">{stats.active}</p>
                  </div>
                  <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Inactive</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-500">{stats.inactive}</p>
                  </div>
                  <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-gray-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Search and Controls */}
      <Card className="w-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">Manage Activity Types</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search activity types..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 text-sm"
              />
            </div>
            <div className="flex gap-2 sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSort}
                className="flex items-center gap-2 text-xs sm:text-sm"
              >
                <Filter className="h-3 w-3 sm:h-4 sm:w-4" />
                {sortOrder === "desc" ? "Newest" : "Oldest"}
                {sortOrder === "desc" ? (
                  <SortDesc className="h-3 w-3 sm:h-4 sm:w-4" />
                ) : (
                  <SortAsc className="h-3 w-3 sm:h-4 sm:w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="rounded-lg border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              {isLoading ? (
              <div className="p-6">
                <div className="animate-pulse space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-4 bg-gray-200 rounded w-full"></div>
                  ))}
                </div>
              </div>
            ) : sortedActivityTypes.length === 0 ? (
              <div className="p-8 text-center">
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm ? "No activity types found" : "No activity types yet"}
                </h3>
                <p className="text-gray-600 mb-4">
                  {searchTerm 
                    ? `No activity types match "${searchTerm}". Try a different search term.`
                    : "Get started by creating your first activity type."
                  }
                </p>
                {!searchTerm && (
                  <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-brand-blue hover:bg-brand-blue/90">
                        <Plus className="h-4 w-4 mr-2" />
                        Create Activity Type
                      </Button>
                    </DialogTrigger>
                  </Dialog>
                )}
              </div>
            ) : (
              <Table className="min-w-full">
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-gray-100">
                    <TableHead className="font-medium text-gray-900 min-w-[120px]">Name</TableHead>
                    <TableHead className="font-medium text-gray-900 min-w-[100px]">Code</TableHead>
                    <TableHead className="font-medium text-gray-900 min-w-[80px]">Type</TableHead>
                    <TableHead className="font-medium text-gray-900 min-w-[150px] hidden sm:table-cell">Description</TableHead>
                    <TableHead className="font-medium text-gray-900 min-w-[80px]">Status</TableHead>
                    <TableHead className="font-medium text-gray-900 min-w-[100px] hidden md:table-cell">Created</TableHead>
                    <TableHead className="font-medium text-gray-900 text-right min-w-[120px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedActivityTypes.map((activityType: ActivityType) => (
                    <TableRow key={activityType.id} className="hover:bg-gray-50/50">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: activityType.color || '#3b82f6' }}
                          />
                          <span className="truncate">{activityType.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs font-mono">
                          {activityType.code}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={activityType.isSystemDefined ? "default" : "outline"}
                          className={`text-xs ${activityType.isSystemDefined ? 'bg-blue-100 text-blue-800' : 'text-gray-600'}`}
                        >
                          {activityType.isSystemDefined ? "System" : "User"}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs hidden sm:table-cell">
                        <div className="truncate text-gray-600">
                          {activityType.description || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={activityType.isActive ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {activityType.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-500 hidden md:table-cell">
                        <div className="flex items-center gap-1 text-xs">
                          <Calendar className="h-3 w-3" />
                          {activityType.createdAt ? new Date(activityType.createdAt).toLocaleDateString() : "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1 min-w-[120px]">
                          {activityType.isSystemDefined ? (
                            <div className="flex items-center gap-1 text-xs text-gray-400">
                              <span className="hidden sm:inline">System Defined</span>
                              <span className="sm:hidden">System</span>
                            </div>
                          ) : (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(activityType)}
                                className="h-8 w-8 p-0 text-gray-500 hover:text-brand-blue"
                                title="Edit Activity Type"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="delete-button h-8 w-8 p-0"
                                    title="Delete Activity Type"
                                  >
                                    <Trash2 className="h-4 w-4 delete-icon" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Activity Type</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{activityType.name}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(activityType)}
                                      variant="destructive"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit dialog */}
      <Dialog open={!!editingActivityType} onOpenChange={() => setEditingActivityType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Activity Type</DialogTitle>
            <DialogDescription>
              Update the activity type information. The code cannot be changed.
            </DialogDescription>
          </DialogHeader>
          {editingActivityType && (
            <ActivityTypeForm 
              activityType={editingActivityType} 
              onSuccess={handleEditSuccess} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}