import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import {
  Plus,
  Settings,
  Target,
  Trash2,
  Edit,
  ArrowRight,
  Trophy,
  AlertTriangle,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { RequiredActivitiesDialog } from './RequiredActivitiesDialog';

interface PhaseStageMapping {
  id: number;
  phaseId: number;
  leadStageId: number;
  minPointsToStage: number;
  sortOrder: number;
  isActive: boolean;
  phase: {
    id: number;
    name: string;
    code: string;
    description: string;
    color: string;
    sortOrder: number;
  };
  leadStage: {
    id: number;
    name: string;
    code: string;
    description: string;
    color: string;
    sortOrder: number;
    isBeginStage: boolean;
    isEndStage: boolean;
    requiredActivities?: number[];
  };
}

interface AvailableStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  sortOrder: number;
  isBeginStage: boolean;
  isEndStage: boolean;
  isActive: boolean;
  requiredActivities?: number[];
  mapping?: {
    id: number;
    sortOrder: number;
    isActive: boolean;
  };
}

export function PhaseStageConfiguration() {
  const [selectedPhase, setSelectedPhase] = useState<number | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedMapping, setSelectedMapping] = useState<PhaseStageMapping | null>(null);
  const [deleteMapping, setDeleteMapping] = useState<PhaseStageMapping | null>(null);
  const [refreshKey, setRefreshKey] = useState(0); // Force refresh trigger
  const [isRequiredActivitiesDialogOpen, setIsRequiredActivitiesDialogOpen] = useState(false);
  const [selectedStageForActivities, setSelectedStageForActivities] = useState<any>(null);
  const [newStageData, setNewStageData] = useState({
    stageId: '',
    minPointsToStage: 0,
    sortOrder: 0
  });
  const [selectedRequiredActivities, setSelectedRequiredActivities] = useState<number[]>([]);

  // Fetch system configuration
  const { data: systemConfig } = useQuery<{
    id: number;
    phaseUsageMode: string;
    isActive: boolean;
    description: string;
  }>({
    queryKey: ['/api/lead-progression/system-config'],
    refetchOnWindowFocus: false,
  });

  // Fetch phases
  const { data: allPhases = [] } = useQuery({
    queryKey: ['/api/lead-progression/phases'],
  });

  // Filter phases based on system configuration
  const phases = React.useMemo(() => {
    if (!systemConfig || !allPhases) return [];
    
    const mode = systemConfig.phaseUsageMode;
    
    if (mode === 'system_default') {
      return allPhases.filter(phase => 
        ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
      );
    } else if (mode === 'custom_phases') {
      return allPhases.filter(phase => 
        !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
      );
    } else {
      return []; // stages_only mode shows no phases
    }
  }, [systemConfig, allPhases]);

  // Fetch all phase-stage mappings for counting
  const { data: allMappings = [] } = useQuery({
    queryKey: ['/api/lead-progression/phase-stages', refreshKey],
    queryFn: () => apiRequest('/api/lead-progression/phase-stages'),
  });

  // Fetch phase-stage mappings for selected phase
  const { data: mappings = [], isLoading: mappingsLoading } = useQuery({
    queryKey: ['/api/lead-progression/phase-stages', selectedPhase, refreshKey],
    queryFn: () => apiRequest(`/api/lead-progression/phase-stages${selectedPhase ? `?phaseId=${selectedPhase}` : ''}`),
  });

  // Fetch available stages for selected phase
  const { data: availableStages = [] } = useQuery({
    queryKey: ['/api/lead-progression/phases', selectedPhase, 'available-stages', refreshKey],
    queryFn: () => apiRequest(`/api/lead-progression/phases/${selectedPhase}/available-stages`),
    enabled: !!selectedPhase,
  });

  // Fetch activities for the selected phase (for required activities functionality)
  const { data: phaseActivities = [] } = useQuery({
    queryKey: ['/api/lead-progression/activities', selectedPhase],
    queryFn: () => apiRequest(`/api/lead-progression/activities?phaseId=${selectedPhase}`),
    enabled: !!selectedPhase,
  });

  // Add stage to phase mutation
  const addStageMutation = useMutation({
    mutationFn: async (data: { phaseId: number; stageId: number; minPointsToStage: number; sortOrder: number }) => {
      return apiRequest(`/api/lead-progression/phases/${data.phaseId}/stages/${data.stageId}`, {
        method: 'POST',
        body: JSON.stringify({
          minPointsToStage: data.minPointsToStage,
          sortOrder: data.sortOrder
        })
      });
    },
    onSuccess: () => {
      // Force refresh by updating the refresh key
      setRefreshKey(prev => prev + 1);
      
      // Reset handled in handleAddStage now
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to add stage to phase', variant: "destructive" });
    },
  });

  // Update mapping mutation
  const updateMappingMutation = useMutation({
    mutationFn: async (data: { id: number; minPointsToStage: number; sortOrder: number }) => {
      return apiRequest(`/api/lead-progression/phase-stages/${data.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          minPointsToStage: data.minPointsToStage,
          sortOrder: data.sortOrder
        })
      });
    },
    onSuccess: () => {
      // Force refresh by updating the refresh key
      setRefreshKey(prev => prev + 1);
      
      setIsEditDialogOpen(false);
      setSelectedMapping(null);
      toast({ title: "Success", description: "Stage configuration updated successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to update stage configuration', variant: "destructive" });
    },
  });

  // Remove stage from phase mutation
  const removeStageMutation = useMutation({
    mutationFn: async (data: { phaseId: number; stageId: number }) => {
      return apiRequest(`/api/lead-progression/phases/${data.phaseId}/stages/${data.stageId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      // Force refresh by updating the refresh key
      setRefreshKey(prev => prev + 1);
      
      setDeleteMapping(null);
      toast({ title: "Success", description: "Stage removed from phase successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || 'Failed to remove stage from phase', variant: "destructive" });
    },
  });

  const handleAddStage = async () => {
    if (!selectedPhase || !newStageData.stageId) {
      toast({ title: "Error", description: "Please select a phase and stage", variant: "destructive" });
      return;
    }

    try {
      // First add the stage to the phase
      await addStageMutation.mutateAsync({
        phaseId: selectedPhase,
        stageId: parseInt(newStageData.stageId),
        minPointsToStage: newStageData.minPointsToStage,
        sortOrder: newStageData.sortOrder
      });

      // Then update required activities if any are selected
      if (selectedRequiredActivities.length > 0) {
        await apiRequest(`/api/lead-stages/${newStageData.stageId}/required-activities`, {
          method: 'PUT',
          body: JSON.stringify({ requiredActivities: selectedRequiredActivities }),
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Reset the form
      setNewStageData({ stageId: '', minPointsToStage: 0, sortOrder: 0 });
      setSelectedRequiredActivities([]);
      setIsAddDialogOpen(false);
      setRefreshKey(prev => prev + 1);
      
      toast({ 
        title: "Success", 
        description: selectedRequiredActivities.length > 0 
          ? `Stage added with ${selectedRequiredActivities.length} required activities`
          : "Stage added to phase successfully"
      });
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || 'Failed to add stage', variant: "destructive" });
    }
  };

  const handleUpdateMapping = () => {
    if (!selectedMapping) return;

    updateMappingMutation.mutate({
      id: selectedMapping.id,
      minPointsToStage: selectedMapping.minPointsToStage,
      sortOrder: selectedMapping.sortOrder
    });
  };

  const handleRemoveStage = () => {
    if (!deleteMapping) return;

    removeStageMutation.mutate({
      phaseId: deleteMapping.phaseId,
      stageId: deleteMapping.leadStageId
    });
  };

  const getUnmappedStages = (): AvailableStage[] => {
    return availableStages.filter((stage: AvailableStage) => !stage.mapping?.isActive);
  };

  const getCurrentPhaseMappings = (): PhaseStageMapping[] => {
    return selectedPhase 
      ? mappings.filter((mapping: PhaseStageMapping) => mapping.phaseId === selectedPhase)
      : [];
  };

  const getStageCountForPhase = (phaseId: number): number => {
    return (allMappings as PhaseStageMapping[]).filter((mapping: PhaseStageMapping) => mapping.phaseId === phaseId).length;
  };

  // Handle stages_only mode
  if (systemConfig?.phaseUsageMode === 'stages_only') {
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
              <h3 className="font-semibold mb-3 text-left">Why you're seeing this:</h3>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Phase-stage configuration is not applicable in Stage-Only mode
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Leads progress directly through stages without phase grouping
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Individual stage scoring and activity management is handled separately
                </li>
              </ul>
            </div>
            
            <Button variant="outline" size="lg" asChild>
              <a href="/lead-phase-settings?tab=system-config" className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Change Configuration Mode
              </a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Handle no phases available
  if (!systemConfig || phases.length === 0) {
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
          <p className="text-muted-foreground">Configure which lead stages are available in each phase and their scoring thresholds</p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)} disabled={!selectedPhase}>
          <Plus className="h-4 w-4 mr-2" />
          Add Stage
        </Button>
      </div>

      {/* Phase Filter */}
      <div className="flex gap-2 flex-wrap">
        <Button
          variant={selectedPhase === null ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedPhase(null)}
        >
          All Phases
        </Button>
        {(phases as any[]).map((phase: any) => (
          <Button
            key={phase.id}
            variant={selectedPhase === phase.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedPhase(phase.id)}
          >
            {phase.name} [{getStageCountForPhase(phase.id)}]
          </Button>
        ))}
      </div>

      {/* Stages by Phase */}
      <div className="space-y-6">
        {selectedPhase === null ? (
          (phases as any[]).map((phase: any) => (
            <div key={phase.id}>
              <div className="flex items-center gap-3 mb-4">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: phase.color || '#6366f1' }}
                />
                <h3 className="text-lg font-semibold">{phase.name}</h3>
                <Badge variant="secondary" className="text-xs">
                  {getStageCountForPhase(phase.id)} stages
                </Badge>
              </div>
              <div className="grid gap-4">
                {(allMappings as PhaseStageMapping[])
                  .filter((mapping: PhaseStageMapping) => mapping.phaseId === phase.id)
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((mapping) => (
                  <Card key={mapping.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div 
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: mapping.leadStage.color }}
                            />
                            <h4 className="font-semibold">{mapping.leadStage.name}</h4>
                            <Badge variant="outline" className="text-xs">
                              {mapping.minPointsToStage} points
                            </Badge>
                            {mapping.leadStage.isBeginStage && (
                              <Badge variant="secondary" className="text-xs">Begin</Badge>
                            )}
                            {mapping.leadStage.isEndStage && (
                              <Badge variant="secondary" className="text-xs">End</Badge>
                            )}
                            {mapping.leadStage.requiredActivities && mapping.leadStage.requiredActivities.length > 0 && (
                              <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                                {mapping.leadStage.requiredActivities.length} Required
                              </Badge>
                            )}
                          </div>
                          {mapping.leadStage.description && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {mapping.leadStage.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedStageForActivities(mapping.leadStage);
                              setIsRequiredActivitiesDialogOpen(true);
                            }}
                            title="Manage required activities"
                          >
                            <Activity className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedMapping(mapping);
                              setIsEditDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteMapping(mapping)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {getStageCountForPhase(phase.id) === 0 && (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-8">
                      <Target className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">No stages configured for this phase</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          ))
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: (phases as any[]).find(p => p.id === selectedPhase)?.color || '#6366f1' }}
              />
              <h3 className="text-lg font-semibold">
                {(phases as any[]).find(p => p.id === selectedPhase)?.name}
              </h3>
              <Badge variant="secondary" className="text-xs">
                {getCurrentPhaseMappings().length} stages
              </Badge>
            </div>
            <div className="grid gap-4">
              {getCurrentPhaseMappings()
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((mapping) => (
                <Card key={mapping.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div 
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: mapping.leadStage.color }}
                          />
                          <h4 className="font-semibold">{mapping.leadStage.name}</h4>
                          <Badge variant="outline" className="text-xs">
                            {mapping.minPointsToStage} points
                          </Badge>
                          {mapping.leadStage.isBeginStage && (
                            <Badge variant="secondary" className="text-xs">Begin</Badge>
                          )}
                          {mapping.leadStage.isEndStage && (
                            <Badge variant="secondary" className="text-xs">End</Badge>
                          )}
                          {mapping.leadStage.requiredActivities && mapping.leadStage.requiredActivities.length > 0 && (
                            <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                              {mapping.leadStage.requiredActivities.length} Required
                            </Badge>
                          )}
                        </div>
                        {mapping.leadStage.description && (
                          <p className="text-sm text-muted-foreground mb-2">
                            {mapping.leadStage.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedStageForActivities(mapping.leadStage);
                            setIsRequiredActivitiesDialogOpen(true);
                          }}
                          title="Manage required activities"
                        >
                          <Activity className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedMapping(mapping);
                            setIsEditDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteMapping(mapping)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {getCurrentPhaseMappings().length === 0 && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-8">
                    <Target className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">No stages configured for this phase</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Stage Dialog */}
      <Dialog 
        open={isAddDialogOpen} 
        onOpenChange={(open) => {
          setIsAddDialogOpen(open);
          if (!open) {
            // Reset form when dialog closes
            setNewStageData({ stageId: '', minPointsToStage: 0, sortOrder: 0 });
            setSelectedRequiredActivities([]);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Stage to Phase</DialogTitle>
            <DialogDescription>
              Configure the scoring threshold and order for this stage
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="stageSelect">Select Lead Stage</Label>
              <Select 
                value={newStageData.stageId} 
                onValueChange={(value) => setNewStageData(prev => ({
                  ...prev,
                  stageId: value
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a lead stage to add" />
                </SelectTrigger>
                <SelectContent>
                  {getUnmappedStages().map((stage) => (
                    <SelectItem key={stage.id} value={stage.id.toString()}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: stage.color }}
                        />
                        {stage.name}
                        {stage.isBeginStage && <Badge variant="secondary" className="text-xs ml-2">Begin</Badge>}
                        {stage.isEndStage && <Badge variant="secondary" className="text-xs ml-2">End</Badge>}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                Available lead stages that can be added to this phase
              </p>
            </div>
            <div>
              <Label htmlFor="minPointsToStage">Minimum Points Required</Label>
              <Input
                id="minPointsToStage"
                type="number"
                value={newStageData.minPointsToStage}
                onChange={(e) => setNewStageData(prev => ({
                  ...prev,
                  minPointsToStage: parseInt(e.target.value) || 0
                }))}
                placeholder="0"
              />
              <p className="text-xs text-gray-500 mt-1">
                Points needed to achieve this stage
              </p>
            </div>
            <div>
              <Label htmlFor="sortOrder">Display Order</Label>
              <Input
                id="sortOrder"
                type="number"
                value={newStageData.sortOrder}
                onChange={(e) => setNewStageData(prev => ({
                  ...prev,
                  sortOrder: parseInt(e.target.value) || 0
                }))}
                placeholder="0"
              />
              <p className="text-xs text-gray-500 mt-1">
                Order in which stages appear
              </p>
            </div>
            
            {/* Required Activities Section */}
            {phaseActivities.length > 0 && (
              <div>
                <Label className="text-sm font-medium">Required Activities (Optional)</Label>
                <div className="mt-2 p-3 border rounded-lg bg-gray-50">
                  <p className="text-xs text-gray-600 mb-3">
                    Select activities that must be completed before advancing to this stage
                  </p>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {phaseActivities.map((activity: any) => (
                      <div key={activity.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`activity-${activity.id}`}
                          checked={selectedRequiredActivities.includes(activity.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedRequiredActivities(prev => [...prev, activity.id]);
                            } else {
                              setSelectedRequiredActivities(prev => prev.filter(id => id !== activity.id));
                            }
                          }}
                        />
                        <Label 
                          htmlFor={`activity-${activity.id}`}
                          className="text-xs font-normal cursor-pointer flex-1"
                        >
                          {activity.name}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {phaseActivities.length === 0 && selectedPhase && (
              <div className="p-3 border rounded-lg bg-yellow-50 border-yellow-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  <p className="text-xs text-yellow-700">
                    No activities available in this phase. Add activities first to set requirements.
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddStage}
              disabled={addStageMutation.isPending || !newStageData.stageId}
            >
              {addStageMutation.isPending ? 'Adding...' : 'Add Stage'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Mapping Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Stage Configuration</DialogTitle>
            <DialogDescription>
              Update the scoring threshold and order for this stage
            </DialogDescription>
          </DialogHeader>
          {selectedMapping && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="editMinPointsToStage">Minimum Points Required</Label>
                <Input
                  id="editMinPointsToStage"
                  type="number"
                  value={selectedMapping.minPointsToStage}
                  onChange={(e) => setSelectedMapping(prev => prev ? {
                    ...prev,
                    minPointsToStage: parseInt(e.target.value) || 0
                  } : null)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="editSortOrder">Display Order</Label>
                <Input
                  id="editSortOrder"
                  type="number"
                  value={selectedMapping.sortOrder}
                  onChange={(e) => setSelectedMapping(prev => prev ? {
                    ...prev,
                    sortOrder: parseInt(e.target.value) || 0
                  } : null)}
                  placeholder="0"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateMapping}
              disabled={updateMappingMutation.isPending}
            >
              {updateMappingMutation.isPending ? 'Updating...' : 'Update Configuration'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteMapping} onOpenChange={() => setDeleteMapping(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Stage from Phase</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{deleteMapping?.leadStage.name}" from this phase? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleRemoveStage}
              disabled={removeStageMutation.isPending}
            >
              {removeStageMutation.isPending ? 'Removing...' : 'Remove Stage'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Required Activities Dialog */}
      <RequiredActivitiesDialog
        open={isRequiredActivitiesDialogOpen}
        onOpenChange={setIsRequiredActivitiesDialogOpen}
        stage={selectedStageForActivities}
        phaseId={selectedPhase || 0}
      />
    </div>
  );
}