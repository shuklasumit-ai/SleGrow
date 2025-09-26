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
  ArrowRight,
  Filter,
  Calendar,
  Palette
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
import { AccountStageForm } from "./AccountStageForm";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";

type AccountStage = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  color: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
};

export function AccountStagesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingAccountStage, setEditingAccountStage] = useState<AccountStage | null>(null);
  
  const queryClient = useQueryClient();

  // Fetch account stages with search
  const { data: accountStages = [], isLoading, error } = useQuery({
    queryKey: ["/api/account-stages", searchTerm],
    queryFn: () => apiRequest(`/api/account-stages${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`),
  });

  // Fetch account stage statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/account-stages/stats"],
  });

  // Delete account stage mutation
  const deleteAccountStageMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/account-stages/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/account-stages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/account-stages/stats"] });
      toast.success("Account stage deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete account stage");
    },
  });

  const handleDelete = async (accountStage: AccountStage) => {
    deleteAccountStageMutation.mutate(accountStage.id);
  };

  const handleEdit = (accountStage: AccountStage) => {
    setEditingAccountStage(accountStage);
  };

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ["/api/account-stages"] });
    queryClient.invalidateQueries({ queryKey: ["/api/account-stages/stats"] });
  };

  const handleEditSuccess = () => {
    setEditingAccountStage(null);
    queryClient.invalidateQueries({ queryKey: ["/api/account-stages"] });
    queryClient.invalidateQueries({ queryKey: ["/api/account-stages/stats"] });
  };

  // Sort account stages
  const sortedAccountStages = [...accountStages].sort((a, b) => {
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
            Failed to load account stages. Please try again.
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
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 flex-shrink-0" />
              Account Stages
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
              Define stages in account lifecycle (Lead, Prospect, Opportunity, Customer, Lost)
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-brand-blue hover:bg-brand-blue/90 w-full sm:w-auto flex-shrink-0">
                <Plus className="h-4 w-4 mr-2" />
                Add Account Stage
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Account Stage</DialogTitle>
                <DialogDescription>
                  Add a new account stage. The code will be generated automatically.
                </DialogDescription>
              </DialogHeader>
              <AccountStageForm onSuccess={handleCreateSuccess} />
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
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Total Account Stages</p>
                    <p className="text-xl sm:text-2xl font-bold text-brand-blue">{stats.total}</p>
                  </div>
                  <ArrowRight className="h-6 w-6 sm:h-8 sm:w-8 text-brand-blue/60 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Active Stages</p>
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
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Inactive Stages</p>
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
          <CardTitle className="text-base sm:text-lg">Manage Account Stages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search account stages..."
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
                  <TableHead className="w-[100px]">Color</TableHead>
                  <TableHead className="hidden sm:table-cell">Description</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead className="w-[120px]">Created</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-6">
                      Loading account stages...
                    </TableCell>
                  </TableRow>
                ) : sortedAccountStages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-6">
                      {searchTerm ? "No account stages found matching your search." : "No account stages found. Create your first account stage to get started."}
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedAccountStages.map((accountStage) => (
                    <TableRow key={accountStage.id} className="hover:bg-gray-50/50">
                      <TableCell className="font-medium">{accountStage.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {accountStage.code}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-4 h-4 rounded-full border"
                            style={{ backgroundColor: accountStage.color }}
                          />
                          <span className="text-xs font-mono">{accountStage.color}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-gray-600">
                        {accountStage.description || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={accountStage.isActive ? "default" : "secondary"}
                          className={accountStage.isActive ? "bg-green-100 text-green-800" : ""}
                        >
                          {accountStage.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(accountStage.createdAt).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(accountStage)}
                            className="text-blue-600 hover:text-blue-700 h-7 w-7 sm:h-8 sm:w-8 p-0"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-red-600 hover:text-red-700 h-7 w-7 sm:h-8 sm:w-8 p-0"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Account Stage</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{accountStage.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(accountStage)}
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

      {/* Edit Account Stage Dialog */}
      <Dialog open={!!editingAccountStage} onOpenChange={(open) => !open && setEditingAccountStage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Account Stage</DialogTitle>
            <DialogDescription>
              Update the account stage information below.
            </DialogDescription>
          </DialogHeader>
          <AccountStageForm accountStage={editingAccountStage || undefined} onSuccess={handleEditSuccess} />
        </DialogContent>
      </Dialog>
    </div>
  );
}