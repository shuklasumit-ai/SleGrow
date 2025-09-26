import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Plus, Edit, Trash2, MapPin, Settings, Save, Target, AlertTriangle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Link } from 'react-router-dom';

interface ManualPhase {
  id: number;
  phaseId: number;
  requiredPointsToPass: number;
  isActive: boolean;
  phase: {
    id: number;
    name: string;
    code: string;
    color: string;
  };
}

interface ManualStageRequirement {
  id: number;
  manualPhaseId: number;
  leadStageId: number;
  requirementType: string;
  requiredPoints: number;
  requiresActivityCompletion: boolean;
  isActive: boolean;
  leadStage?: {
    id: number;
    name: string;
    code: string;
    description: string;
    color: string;
  };
}

interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
}

export const ManualStageConfiguration: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingRequirement, setEditingRequirement] = useState<ManualStageRequirement | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<number | null>(null);
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>('all');

  // Fetch system configuration
  const { data: systemConfig, isLoading: systemConfigLoading } = useQuery<{
    id: number;
    phaseUsageMode: string;
    isActive: boolean;
    description: string;
  }>({
    queryKey: ['/api/lead-progression/system-config'],
    refetchOnWindowFocus: false,
  });

  // Fetch manual progression phases for selection (only if not stages_only mode)
  const { data: manualPhases = [], isLoading: phasesLoading } = useQuery<ManualPhase[]>({
    queryKey: ['/api/manual-progression/phases'],
    enabled: systemConfig?.phaseUsageMode !== 'stages_only',
  });

  // Fetch available lead stages
  const { data: leadStages = [], isLoading: stagesLoading } = useQuery<LeadStage[]>({
    queryKey: ['/api/lead-stages'],
  });

  // Fetch stage requirements
  const { data: stageRequirements = [], isLoading: requirementsLoading } = useQuery<ManualStageRequirement[]>({
    queryKey: ['/api/manual-progression/stage-requirements'],
  });

  const isLoading = systemConfigLoading || phasesLoading || stagesLoading || requirementsLoading;

  // Helper function to get stage requirements count for a phase
  const getStageRequirementsForPhase = (phaseId: number) => {
    return stageRequirements.filter(req => req.manualPhaseId === phaseId).length;
  };

  // Form state
  const [formData, setFormData] = useState({
    manualPhaseId: '',
    leadStageId: '',
    requirementType: 'points',
    requiredPoints: 50,
    requiresActivityCompletion: false,
    selectedActivityIds: [] as number[],
    isActive: true,
  });

  // Initialize form when editing
  React.useEffect(() => {
    if (editingRequirement) {
      setFormData({
        manualPhaseId: editingRequirement.manualPhaseId.toString(),
        leadStageId: editingRequirement.leadStageId.toString(),
        requirementType: editingRequirement.requirementType,
        requiredPoints: editingRequirement.requiredPoints,
        requiresActivityCompletion: editingRequirement.requiresActivityCompletion,
        selectedActivityIds: [],
        isActive: editingRequirement.isActive,
      });
    } else {
      setFormData({
        manualPhaseId: '',
        leadStageId: '',
        requirementType: 'points',
        requiredPoints: 50,
        requiresActivityCompletion: false,
        selectedActivityIds: [],
        isActive: true,
      });
    }
  }, [editingRequirement]);

  // Create/Update requirement mutation
  const saveRequirement = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!data.manualPhaseId || !data.leadStageId) {
        throw new Error('Please select both phase and stage');
      }

      const payload = {
        manualPhaseId: parseInt(data.manualPhaseId),
        leadStageId: parseInt(data.leadStageId),
        requirementType: data.requirementType,
        requiredPoints: data.requiredPoints,
        requiresActivityCompletion: data.requiresActivityCompletion,
        isActive: data.isActive,
      };

      if (editingRequirement) {
        return apiRequest(`/api/manual-progression/stage-requirements/${editingRequirement.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        return apiRequest('/api/manual-progression/stage-requirements', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stage-requirements'] });
      setIsCreateDialogOpen(false);
      setEditingRequirement(null);
      setFormData({
        manualPhaseId: '',
        leadStageId: '',
        requirementType: 'points',
        requiredPoints: 50,
        requiresActivityCompletion: false,
        selectedActivityIds: [],
        isActive: true,
      });
      toast({
        title: "Success",
        description: editingRequirement 
          ? "Stage requirement updated successfully" 
          : "Stage requirement created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save stage requirement",
        variant: "destructive",
      });
    },
  });

  // Delete requirement mutation
  const deleteRequirement = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/manual-progression/stage-requirements/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/stage-requirements'] });
      setDeleteConfirmOpen(null);
      toast({
        title: "Success",
        description: "Stage requirement deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete stage requirement",
        variant: "destructive",
      });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveRequirement.mutate(formData);
  };

  const handleEdit = (requirement: ManualStageRequirement) => {
    setEditingRequirement(requirement);
    setIsCreateDialogOpen(true);
  };

  // Group requirements by phase
  const groupedRequirements = stageRequirements.reduce((acc, req) => {
    const phaseId = req.manualPhaseId;
    if (!acc[phaseId]) {
      acc[phaseId] = [];
    }
    acc[phaseId].push(req);
    return acc;
  }, {} as Record<number, ManualStageRequirement[]>);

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

  // Check system configuration
  if (!systemConfig) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold">Manual Stage Configuration</h2>
            <p className="text-muted-foreground">System configuration not found</p>
          </div>
        </div>
      </div>
    );
  }

  // Handle stages-only mode
  if (systemConfig.phaseUsageMode === 'stages_only') {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <Target className="h-16 w-16 mx-auto text-blue-500" />
              <h2 className="text-2xl font-bold">Stage-Only Progression Mode</h2>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-blue-600">Stage-Only</span> progression
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h4 className="font-semibold mb-3 text-left">How it works:</h4>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Manual stage configuration is not applicable when using stages without phases
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Stage requirements are managed directly at the stage level instead of phase-based workflows
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Simplified workflow focused on direct stage progression without phase-based requirements
                </li>
              </ul>
              
              <div className="mt-6 pt-4 border-t">
                <Link to="/lead-phase-settings">
                  <button className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
                    <Settings className="h-4 w-4" />
                    Change Configuration
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filter manual phases based on system configuration
  let filteredManualPhases = manualPhases;
  if (systemConfig.phaseUsageMode === 'system_default') {
    filteredManualPhases = manualPhases.filter(manualPhase => 
      ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(manualPhase.phase?.code || '')
    );
  } else if (systemConfig.phaseUsageMode === 'custom_phases') {
    filteredManualPhases = manualPhases.filter(manualPhase => 
      !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(manualPhase.phase?.code || '')
    );
  }

  // Handle no phases available - match Configured Flow exactly
  if (!systemConfig || filteredManualPhases.length === 0) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <AlertTriangle className="h-16 w-16 mx-auto text-yellow-500" />
              <h2 className="text-2xl font-bold">No Phases Available</h2>
              <p className="text-lg text-muted-foreground">
                {systemConfig?.phaseUsageMode === 'custom_phases' 
                  ? 'Create custom phases first before configuring stages'
                  : 'System configuration required before stage configuration'}
              </p>
            </div>
            
            <Button variant="outline" size="lg" asChild>
              <a href="/lead-phase-settings" className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Go to Phase Settings
              </a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Stage Configuration</h2>
          <p className="text-muted-foreground">Configure stage requirements and point thresholds for manual progression workflow</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Stage Requirement
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                {editingRequirement ? 'Edit Stage Requirement' : 'Add Stage Requirement'}
              </DialogTitle>
              <DialogDescription>
                Configure requirements for advancing to specific stages in manual flow.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phaseSelect">Manual Phase</Label>
                  <Select 
                    value={formData.manualPhaseId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, manualPhaseId: value }))}
                    disabled={!!editingRequirement}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose phase..." />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredManualPhases.map((phase) => (
                        <SelectItem key={phase.id} value={phase.id.toString()}>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: phase.phase?.color || '#3B82F6' }}
                            />
                            {phase.phase?.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stageSelect">Lead Stage</Label>
                  <Select 
                    value={formData.leadStageId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, leadStageId: value }))}
                    disabled={!!editingRequirement}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose stage..." />
                    </SelectTrigger>
                    <SelectContent>
                      {leadStages.map((stage) => (
                        <SelectItem key={stage.id} value={stage.id.toString()}>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: stage.color || '#3B82F6' }}
                            />
                            {stage.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="requirementType">Requirement Type</Label>
                <Select 
                  value={formData.requirementType} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, requirementType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="points">Points Threshold</SelectItem>
                    <SelectItem value="activity">Activity Completion</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.requirementType === 'points' && (
                <div className="space-y-2">
                  <Label htmlFor="requiredPoints">Required Points</Label>
                  <Input
                    id="requiredPoints"
                    type="number"
                    min="0"
                    value={formData.requiredPoints}
                    onChange={(e) => setFormData(prev => ({ ...prev, requiredPoints: parseInt(e.target.value) || 0 }))}
                    placeholder="Enter required points"
                  />
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label className="text-base">Active Requirement</Label>
                  <p className="text-sm text-muted-foreground">Enable this requirement for stage advancement</p>
                </div>
                <Switch
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateDialogOpen(false);
                    setEditingRequirement(null);
                    setFormData({
                      manualPhaseId: '',
                      leadStageId: '',
                      requirementType: 'points',
                      requiredPoints: 50,
                      requiresActivityCompletion: false,
                      selectedActivityIds: [],
                      isActive: true,
                    });
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={saveRequirement.isPending}
                >
                  {saveRequirement.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingRequirement ? 'Update' : 'Create'} Requirement
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Phase Filter */}
      <div className="flex gap-2 flex-wrap">
        <Button
          variant={selectedPhaseId === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedPhaseId('all')}
        >
          All Phases
        </Button>
        {filteredManualPhases.map((phase) => (
          <Button
            key={phase.id}
            variant={selectedPhaseId === phase.id.toString() ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedPhaseId(phase.id.toString())}
          >
            {phase.phase?.name} [{getStageRequirementsForPhase(phase.id)}]
          </Button>
        ))}
      </div>

      {/* Stage Requirements by Phase */}
      <div className="space-y-6">
        {stageRequirements.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10">
              <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Stage Requirements</h3>
              <p className="text-muted-foreground text-center mb-4">
                Create stage requirements to define advancement criteria for manual progression.
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Requirement
              </Button>
            </CardContent>
          </Card>
        ) : selectedPhaseId === 'all' ? (
          filteredManualPhases.map((phase) => {
            const phaseRequirements = stageRequirements.filter(req => req.manualPhaseId === phase.id);
            if (phaseRequirements.length === 0) return null;
            
            return (
              <div key={phase.id}>
                <div className="flex items-center gap-3 mb-4">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: phase.phase?.color || '#6366f1' }}
                  />
                  <h3 className="text-lg font-semibold">{phase.phase?.name}</h3>
                  <Badge variant="secondary" className="text-xs">
                    {phaseRequirements.length} requirements
                  </Badge>
                </div>
                <div className="grid gap-4">
                  {phaseRequirements.map((requirement) => (
                    <Card key={requirement.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div 
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: requirement.leadStage?.color || '#3B82F6' }}
                              />
                              <h4 className="font-semibold">{requirement.leadStage?.name}</h4>
                              <Badge variant="outline" className="text-xs">
                                {requirement.requirementType === 'points' 
                                  ? `${requirement.requiredPoints} points` 
                                  : 'Activity completion'
                                }
                              </Badge>
                              {requirement.isActive ? (
                                <Badge variant="default" className="text-xs">Active</Badge>
                              ) : (
                                <Badge variant="secondary" className="text-xs">Inactive</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {requirement.requirementType === 'points' 
                                ? `Stage requires ${requirement.requiredPoints} points to advance`
                                : 'Activity completion required for stage advancement'
                              }
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(requirement)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Stage Requirement</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete the requirement for "{requirement.leadStage?.name}"? 
                                    This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteRequirement.mutate(requirement.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                    disabled={deleteRequirement.isPending}
                                  >
                                    {deleteRequirement.isPending ? 'Deleting...' : 'Delete'}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="grid gap-4">
            {stageRequirements
              .filter(req => req.manualPhaseId.toString() === selectedPhaseId)
              .map((requirement) => (
                <Card key={requirement.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div 
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: requirement.leadStage?.color || '#3B82F6' }}
                          />
                          <h4 className="font-semibold">{requirement.leadStage?.name}</h4>
                          <Badge variant="outline" className="text-xs">
                            {requirement.requirementType === 'points' 
                              ? `${requirement.requiredPoints} points` 
                              : 'Activity completion'
                            }
                          </Badge>
                          {requirement.isActive ? (
                            <Badge variant="default" className="text-xs">Active</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">Inactive</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {requirement.requirementType === 'points' 
                            ? `Stage requires ${requirement.requiredPoints} points to advance`
                            : 'Activity completion required for stage advancement'
                          }
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(requirement)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Stage Requirement</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete the requirement for "{requirement.leadStage?.name}"? 
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteRequirement.mutate(requirement.id)}
                                className="bg-red-600 hover:bg-red-700"
                                disabled={deleteRequirement.isPending}
                              >
                                {deleteRequirement.isPending ? 'Deleting...' : 'Delete'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};