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
  Factory,
  Filter,
  Calendar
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
import { IndustryForm } from "./IndustryForm";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";

type Industry = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
};

export function IndustriesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingIndustry, setEditingIndustry] = useState<Industry | null>(null);
  
  const queryClient = useQueryClient();

  // Fetch industries with search
  const { data: industries = [], isLoading, error } = useQuery({
    queryKey: ["/api/industries", searchTerm],
    queryFn: () => apiRequest(`/api/industries${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`),
  });

  // Fetch industry statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/industries/stats"],
  });

  // Delete industry mutation
  const deleteIndustryMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/industries/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/industries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/industries/stats"] });
      toast.success("Industry deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete industry");
    },
  });

  const handleDelete = async (industry: Industry) => {
    deleteIndustryMutation.mutate(industry.id);
  };

  const handleEdit = (industry: Industry) => {
    setEditingIndustry(industry);
  };

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ["/api/industries"] });
    queryClient.invalidateQueries({ queryKey: ["/api/industries/stats"] });
  };

  const handleEditSuccess = () => {
    setEditingIndustry(null);
    queryClient.invalidateQueries({ queryKey: ["/api/industries"] });
    queryClient.invalidateQueries({ queryKey: ["/api/industries/stats"] });
  };

  // Sort industries
  const sortedIndustries = [...industries].sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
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
            Failed to load industries. Please try again.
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
              <Factory className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 flex-shrink-0" />
              Industries
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
              Manage industry classifications for account categorization
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-brand-blue hover:bg-brand-blue/90 w-full sm:w-auto flex-shrink-0">
                <Plus className="h-4 w-4 mr-2" />
                Add Industry
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Industry</DialogTitle>
                <DialogDescription>
                  Add a new industry. The code will be generated automatically.
                </DialogDescription>
              </DialogHeader>
              <IndustryForm onSuccess={handleCreateSuccess} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Total Industries</p>
                    <p className="text-xl sm:text-2xl font-bold text-brand-blue">{stats.total}</p>
                  </div>
                  <Factory className="h-6 w-6 sm:h-8 sm:w-8 text-brand-blue/60 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Active Industries</p>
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
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Inactive Industries</p>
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
          <CardTitle className="text-base sm:text-lg">Manage Industries</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search industries..."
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
                className="gap-2"
              >
                <Filter className="h-4 w-4" />
                {sortOrder === "desc" ? "Newest" : "Oldest"}
              </Button>
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-gray-50/50">
                  <TableHead>Name</TableHead>
                  <TableHead className="w-[100px]">Code</TableHead>
                  <TableHead className="hidden sm:table-cell">Description</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead className="w-[120px]">Created</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6">
                      Loading industries...
                    </TableCell>
                  </TableRow>
                ) : sortedIndustries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6">
                      {searchTerm ? "No industries found matching your search." : "No industries found. Create your first industry to get started."}
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedIndustries.map((industry) => (
                    <TableRow key={industry.id} className="hover:bg-gray-50/50">
                      <TableCell className="font-medium">{industry.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {industry.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-gray-600">
                        {industry.description || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={industry.isActive ? "default" : "secondary"}
                          className={industry.isActive ? "bg-green-100 text-green-800" : ""}
                        >
                          {industry.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(industry.createdAt).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(industry)}
                            className="text-blue-600 hover:text-blue-700 h-7 w-7 sm:h-8 sm:w-8 p-0"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="delete-button h-7 w-7 sm:h-8 sm:w-8 p-0"
                              >
                                <Trash2 className="h-3 w-3 delete-icon" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Industry</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{industry.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(industry)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Industry Dialog */}
      <Dialog open={!!editingIndustry} onOpenChange={(open) => !open && setEditingIndustry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Industry</DialogTitle>
            <DialogDescription>
              Update the industry information below.
            </DialogDescription>
          </DialogHeader>
          <IndustryForm industry={editingIndustry || undefined} onSuccess={handleEditSuccess} />
        </DialogContent>
      </Dialog>
    </div>
  );
}