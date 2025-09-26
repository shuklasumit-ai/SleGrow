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
  Target,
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
import { LeadStageForm } from "./LeadStageForm";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import type { LeadStage } from "@shared/schema";

export function LeadStagesManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingLeadStage, setEditingLeadStage] = useState<LeadStage | null>(null);
  
  const queryClient = useQueryClient();

  // Fetch lead stages with search
  const { data: leadStages = [], isLoading, error } = useQuery({
    queryKey: ["/api/lead-stages", searchTerm],
    queryFn: () => apiRequest(`/api/lead-stages${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`),
  });

  // Fetch lead stage statistics
  const { data: stats } = useQuery<{
    total: number;
    active: number;
    inactive: number;
  }>({
    queryKey: ["/api/lead-stages/stats"],
  });

  // Delete lead stage mutation
  const deleteLeadStageMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/lead-stages/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-stages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-stages/stats"] });
      toast.success("Lead stage deleted successfully");
    },
    onError: (error: any) => {
      console.error("Delete error:", error);
      toast.error("Failed to delete lead stage");
    },
  });

  // Create lead stage mutation
  const createLeadStageMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/lead-stages", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-stages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-stages/stats"] });
      setIsCreateDialogOpen(false);
      toast.success("Lead stage created successfully");
    },
    onError: (error: any) => {
      console.error("Create error:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      
      // Handle specific error types
      if (error?.message && error.message.includes("already exists")) {
        toast.error(`Name conflict: ${error.message}`);
      } else if (error?.message && error.message.includes("Only one begin stage")) {
        toast.error(`Begin stage conflict: ${error.message}`);
      } else if (error?.message) {
        toast.error(`Creation failed: ${error.message}`);
      } else if (error?.details) {
        toast.error(`Validation error: ${JSON.stringify(error.details)}`);
      } else {
        toast.error("Failed to create lead stage. Please check the console for details.");
      }
    },
  });

  // Update lead stage mutation
  const updateLeadStageMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => 
      apiRequest(`/api/lead-stages/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-stages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-stages/stats"] });
      setEditingLeadStage(null);
      toast.success("Lead stage updated successfully");
    },
    onError: (error: any) => {
      console.error("Update error:", error);
      toast.error("Failed to update lead stage");
    },
  });

  const handleDelete = (id: number) => {
    deleteLeadStageMutation.mutate(id);
  };

  const handleCreate = (data: any) => {
    console.log("Creating lead stage with data:", JSON.stringify(data, null, 2));
    createLeadStageMutation.mutate(data);
  };

  const handleUpdate = (data: any) => {
    if (editingLeadStage) {
      updateLeadStageMutation.mutate({ id: editingLeadStage.id, data });
    }
  };

  // Sort lead stages by sort order (progression sequence)
  const sortedLeadStages = [...leadStages].sort((a, b) => {
    const direction = sortOrder === "asc" ? 1 : -1;
    const orderA = a.sortOrder || 0;
    const orderB = b.sortOrder || 0;
    return direction * (orderA - orderB);
  });

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Error loading lead stages. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-brand-blue flex items-center gap-2">
            <Target className="h-6 w-6" />
            Lead Stages
          </h1>
          <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
            Manage lead lifecycle stages for tracking progression and conversion
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateDialogOpen(true)}
          className="bg-brand-blue hover:bg-brand-blue/90 w-full sm:w-auto flex-shrink-0"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Lead Stage
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Target className="h-4 w-4 text-brand-blue" />
              Total Lead Stages
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-brand-blue">
              {stats?.total || 0}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              Active Lead Stages
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats?.active || 0}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
              Inactive Lead Stages
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">
              {stats?.inactive || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Management Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Manage Lead Stages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search and Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search lead stages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 text-sm"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className="flex items-center gap-2"
            >
              {sortOrder === "asc" ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
              {sortOrder === "asc" ? "First to Last" : "Last to First"}
            </Button>
          </div>

          {/* Lead Stages Table - Full width with proper responsive handling */}
          <div className="w-full overflow-hidden rounded-md border">
            <div className="overflow-x-auto">
              <Table className="w-full min-w-[500px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[20%] min-w-[100px]">Name</TableHead>
                    <TableHead className="w-[12%] min-w-[80px]">Code</TableHead>
                    <TableHead className="w-[25%] min-w-[140px] hidden sm:table-cell">Description</TableHead>
                    <TableHead className="w-[8%] min-w-[70px]">Status</TableHead>
                    <TableHead className="w-[8%] min-w-[60px]">Order</TableHead>
                    <TableHead className="w-[10%] min-w-[70px] hidden md:table-cell">Begin</TableHead>
                    <TableHead className="w-[10%] min-w-[70px] hidden md:table-cell">End</TableHead>
                    <TableHead className="w-[12%] min-w-[80px] hidden lg:table-cell">Created</TableHead>
                    <TableHead className="text-right w-[15%] min-w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      Loading lead stages...
                    </TableCell>
                  </TableRow>
                ) : sortedLeadStages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center text-sm">
                      {searchTerm ? "No lead stages found matching your search." : "No lead stages found. Create your first lead stage to get started."}
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedLeadStages.map((leadStage) => (
                    <TableRow key={leadStage.id}>
                      <TableCell className="font-medium text-xs sm:text-sm py-2 sm:py-3">
                        <div className="flex items-center gap-2 break-words pr-2">
                          <div 
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: leadStage.color || "#3b82f6" }}
                          />
                          {leadStage.name}
                        </div>
                      </TableCell>
                      <TableCell className="py-2 sm:py-3">
                        <Badge variant="secondary" className="font-mono text-xs px-2 py-0.5">
                          {leadStage.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm py-2 sm:py-3 hidden sm:table-cell">
                        <div className="break-words pr-2 max-w-[200px]">
                          {leadStage.description || "—"}
                        </div>
                      </TableCell>
                      <TableCell className="py-2 sm:py-3">
                        <Badge variant={leadStage.isActive ? "default" : "secondary"} className="text-xs px-2 py-0.5">
                          {leadStage.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm py-2 sm:py-3">
                        {leadStage.sortOrder || 0}
                      </TableCell>
                      <TableCell className="hidden md:table-cell py-2 sm:py-3">
                        {leadStage.isBeginStage ? (
                          <Badge variant="default" className="text-xs px-2 py-0.5 bg-green-100 text-green-800 border-green-200">
                            Begin
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell py-2 sm:py-3">
                        {leadStage.isEndStage ? (
                          <Badge variant="default" className="text-xs px-2 py-0.5 bg-red-100 text-red-800 border-red-200">
                            End
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell py-2 sm:py-3">
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3" />
                          <span className="whitespace-nowrap">
                            {leadStage.createdAt 
                              ? new Date(leadStage.createdAt).toLocaleDateString() 
                              : "—"
                            }
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right py-2 sm:py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingLeadStage(leadStage)}
                            className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 h-7 w-7 sm:h-8 sm:w-8 p-0">
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Lead Stage</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{leadStage.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(leadStage.id)}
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
          </div>
        </CardContent>
      </Card>

      {/* Create Lead Stage Dialog */}
      <LeadStageForm
        isOpen={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSubmit={handleCreate}
        isLoading={createLeadStageMutation.isPending}
      />

      {/* Edit Lead Stage Dialog */}
      <LeadStageForm
        leadStage={editingLeadStage || undefined}
        isOpen={!!editingLeadStage}
        onOpenChange={(open) => !open && setEditingLeadStage(null)}
        onSubmit={handleUpdate}
        isLoading={updateLeadStageMutation.isPending}
      />
    </div>
  );
}