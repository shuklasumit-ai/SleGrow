import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import {
  Target,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Save,
  Settings
} from 'lucide-react';

interface ManualPhase {
  id: number;
  phaseId: number;
  requiredPointsToPass: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string | null;
  phase: {
    id: number;
    name: string;
    code: string;
    description: string;
    color: string;
    sortOrder: number;
  };
}

export const ManualPhaseManagement: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<ManualPhase | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<number | null>(null);

  const queryClient = useQueryClient();

  // Fetch manual progression phases
  const { data: phases = [], isLoading: phasesLoading } = useQuery<ManualPhase[]>({
    queryKey: ['/api/manual-progression/phases'],
  });

  // Fetch available phases from configured flow
  const { data: availablePhases = [], isLoading: availablePhasesLoading } = useQuery({
    queryKey: ['/api/lead-progression/phases'],
  });

  const isLoading = phasesLoading || availablePhasesLoading;

  // Form state
  const [formData, setFormData] = useState({
    phaseId: '',
    requiredPointsToPass: 100,
    isActive: true,
  });

  // Initialize form when editing
  React.useEffect(() => {
    if (editingPhase) {
      setFormData({
        phaseId: editingPhase.phaseId.toString(),
        requiredPointsToPass: editingPhase.requiredPointsToPass,
        isActive: editingPhase.isActive,
      });
    } else {
      setFormData({
        phaseId: '',
        requiredPointsToPass: 100,
        isActive: true,
      });
    }
  }, [editingPhase]);

  // Create/Update phase mutation
  const savePhase = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!data.phaseId) throw new Error('Please select a phase');

      const payload = {
        phaseId: parseInt(data.phaseId),
        requiredPointsToPass: data.requiredPointsToPass,
        isActive: data.isActive,
        sortOrder: parseInt(data.phaseId), // Use phase ID as sort order for now
      };

      if (editingPhase) {
        return apiRequest(`/api/manual-progression/phases/${editingPhase.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        return apiRequest('/api/manual-progression/phases', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/phases'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stats'] });
      setIsCreateDialogOpen(false);
      setEditingPhase(null);
      setFormData({ phaseId: '', requiredPointsToPass: 100, isActive: true });
      toast({
        title: "Success",
        description: `Phase ${editingPhase ? 'updated' : 'created'} successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save phase",
        variant: "destructive",
      });
    },
  });

  // Delete phase mutation
  const deletePhase = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/manual-progression/phases/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/phases'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stats'] });
      setDeleteConfirmOpen(null);
      toast({
        title: "Success",
        description: "Phase deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete phase",
        variant: "destructive",
      });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    savePhase.mutate(formData);
  };

  const handleEdit = (phase: ManualPhase) => {
    setEditingPhase(phase);
    setIsCreateDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-brand-blue flex items-center gap-2">
            <Target className="h-6 w-6" />
            Manual Phase Points Configuration
          </h2>
          <p className="text-gray-600 mt-1">
            Configure minimum points required for phase advancement in manual progression workflow.
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-brand-blue hover:bg-brand-blue/90">
              <Plus className="h-4 w-4 mr-2" />
              Add Phase Configuration
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                {editingPhase ? 'Edit Phase Configuration' : 'Add Phase Configuration'}
              </DialogTitle>
              <DialogDescription>
                Configure point requirements for phase advancement in manual flow.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phaseSelect">Select Phase</Label>
                <Select 
                  value={formData.phaseId} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, phaseId: value }))}
                  disabled={!!editingPhase}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a phase..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availablePhases.map((phase: any) => (
                      <SelectItem key={phase.id} value={phase.id.toString()}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: phase.color || '#3B82F6' }}
                          />
                          {phase.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="requiredPoints">Required Points to Pass</Label>
                <Input
                  id="requiredPoints"
                  type="number"
                  min="1"
                  value={formData.requiredPointsToPass}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    requiredPointsToPass: parseInt(e.target.value) || 0 
                  }))}
                  placeholder="Enter minimum points required"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateDialogOpen(false);
                    setEditingPhase(null);
                    setFormData({ phaseId: '', requiredPointsToPass: 100, isActive: true });
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={savePhase.isPending}
                  className="bg-brand-blue hover:bg-brand-blue/90"
                >
                  {savePhase.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingPhase ? 'Update' : 'Create'} Configuration
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Manual Phase Configurations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Phase Point Requirements
          </CardTitle>
          <CardDescription>
            Current point requirements for each phase in manual progression workflow.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {phases.length === 0 ? (
            <div className="text-center py-12">
              <Target className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Phase Configurations</h3>
              <p className="text-gray-600 mb-4">Get started by adding phase point requirements for manual progression.</p>
              <Button
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-brand-blue hover:bg-brand-blue/90"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add First Configuration
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {phases.map((phase) => (
                <div
                  key={phase.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50/50"
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: phase.phase?.color || '#3B82F6' }}
                    />
                    <div>
                      <h4 className="font-medium text-gray-900">{phase.phase?.name}</h4>
                      <p className="text-sm text-gray-600">{phase.phase?.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-lg font-semibold text-brand-blue">
                        {phase.requiredPointsToPass} pts
                      </div>
                      <div className="text-xs text-gray-500">Required to pass</div>
                    </div>
                    <Badge variant={phase.isActive ? "default" : "secondary"}>
                      {phase.isActive ? (
                        <>
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Active
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Inactive
                        </>
                      )}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(phase)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog 
                        open={deleteConfirmOpen === phase.id} 
                        onOpenChange={(open) => setDeleteConfirmOpen(open ? phase.id : null)}
                      >
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Phase Configuration</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete the configuration for "{phase.phase?.name}"? 
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deletePhase.mutate(phase.id)}
                              className="bg-red-600 hover:bg-red-700"
                              disabled={deletePhase.isPending}
                            >
                              {deletePhase.isPending ? 'Deleting...' : 'Delete'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};