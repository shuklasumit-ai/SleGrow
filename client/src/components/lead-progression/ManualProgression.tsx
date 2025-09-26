import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import {
  Settings,
  Plus,
  Edit,
  Trash2,
  Target,
  Activity,
  Zap,
  CheckCircle2,
  Clock,
  AlertCircle,
  Save,
  Users,
  TrendingUp,
  Star
} from 'lucide-react';

interface ManualProgressionConfig {
  id: number;
  isEnabled: boolean;
  name: string;
  description: string | null;
  defaultPointsPerActivity: number;
  minPointsToAdvancePhase: number;
  allowCustomStagePoints: boolean;
  requireApprovalForAdvancement: boolean;
  createdBy: number;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string | null;
}

interface ManualProgressionPhase {
  id: number;
  name: string;
  code: string;
  description: string | null;
  requiredPoints: number;
  sortOrder: number;
  color: string | null;
  isActive: boolean;
}

interface ManualProgressionStageRequirement {
  id: number;
  manualPhaseId: number;
  leadStageId: number;
  requiredPoints: number;
  isRequired: boolean;
}

interface ManualProgressionActivityScoring {
  id: number;
  activityTypeId: number;
  pointsPerActivity: number;
  isActive: boolean;
  activityType?: {
    name: string;
    code: string;
  };
}

export const ManualProgression: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<ManualProgressionPhase | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<{ type: string; id: number } | null>(null);

  const queryClient = useQueryClient();

  // Fetch manual progression configuration
  const { data: config, isLoading: configLoading } = useQuery<ManualProgressionConfig>({
    queryKey: ['/api/manual-progression/config'],
  });

  // Fetch manual progression phases
  const { data: phases = [], isLoading: phasesLoading } = useQuery<ManualProgressionPhase[]>({
    queryKey: ['/api/manual-progression/phases'],
  });

  // Fetch stage requirements
  const { data: stageRequirements = [], isLoading: requirementsLoading } = useQuery<ManualProgressionStageRequirement[]>({
    queryKey: ['/api/manual-progression/stage-requirements'],
  });

  // Fetch activity scoring
  const { data: activityScoring = [], isLoading: scoringLoading } = useQuery<ManualProgressionActivityScoring[]>({
    queryKey: ['/api/manual-progression/activity-scoring'],
  });

  // Fetch available phases and stages
  const { data: availablePhases = [] } = useQuery({
    queryKey: ['/api/manual-progression/available-phases'],
  });

  const { data: availableStages = [] } = useQuery({
    queryKey: ['/api/manual-progression/available-stages'],
  });

  const { data: availableActivityTypes = [] } = useQuery({
    queryKey: ['/api/manual-progression/available-activity-types'],
  });

  // Fetch statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/manual-progression/stats'],
  });

  const isLoading = configLoading || phasesLoading || requirementsLoading || scoringLoading;

  // Configuration form state
  const [configForm, setConfigForm] = useState({
    isEnabled: false,
    name: '',
    description: '',
    defaultPointsPerActivity: 10,
    minPointsToAdvancePhase: 100,
    allowCustomStagePoints: true,
    requireApprovalForAdvancement: false,
  });

  // Phase form state
  const [phaseForm, setPhaseForm] = useState({
    name: '',
    code: '',
    description: '',
    requiredPoints: 100,
    sortOrder: 1,
    color: '#3B82F6',
    isActive: true,
  });

  // Initialize form data when config is loaded
  React.useEffect(() => {
    if (config) {
      setConfigForm({
        isEnabled: config.isEnabled,
        name: config.name,
        description: config.description || '',
        defaultPointsPerActivity: config.defaultPointsPerActivity,
        minPointsToAdvancePhase: config.minPointsToAdvancePhase,
        allowCustomStagePoints: config.allowCustomStagePoints,
        requireApprovalForAdvancement: config.requireApprovalForAdvancement,
      });
    }
  }, [config]);

  // Save configuration mutation
  const saveConfigMutation = useMutation({
    mutationFn: async (data: typeof configForm) => {
      return apiRequest('/api/manual-progression/config', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/config'] });
      setIsConfigDialogOpen(false);
      toast({
        title: "Success",
        description: "Manual progression configuration saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save configuration",
        variant: "destructive",
      });
    },
  });

  // Create/Update phase mutation
  const savePhase = useMutation({
    mutationFn: async (data: typeof phaseForm) => {
      const url = editingPhase
        ? `/api/manual-progression/phases/${editingPhase.id}`
        : '/api/manual-progression/phases';
      const method = editingPhase ? 'PUT' : 'POST';

      return apiRequest(url, {
        method,
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/phases'] });
      setEditingPhase(null);
      setPhaseForm({
        name: '',
        code: '',
        description: '',
        requiredPoints: 100,
        sortOrder: 1,
        color: '#3B82F6',
        isActive: true,
      });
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

  const handleSaveConfig = () => {
    saveConfigMutation.mutate(configForm);
  };

  const handleSavePhase = (e: React.FormEvent) => {
    e.preventDefault();
    savePhase.mutate(phaseForm);
  };

  const handleEditPhase = (phase: ManualProgressionPhase) => {
    setEditingPhase(phase);
    setPhaseForm({
      name: phase.name,
      code: phase.code,
      description: phase.description || '',
      requiredPoints: phase.requiredPoints,
      sortOrder: phase.sortOrder,
      color: phase.color || '#3B82F6',
      isActive: phase.isActive,
    });
  };

  const handleDeletePhase = (id: number) => {
    setDeleteConfirmOpen({ type: 'phase', id });
  };

  const confirmDelete = () => {
    if (deleteConfirmOpen?.type === 'phase') {
      deletePhase.mutate(deleteConfirmOpen.id);
    }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            {config?.isEnabled ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-yellow-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {config?.isEnabled ? 'Active' : 'Inactive'}
            </div>
            <p className="text-xs text-muted-foreground">
              Manual progression system
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Manual Phases</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{phases.length}</div>
            <p className="text-xs text-muted-foreground">
              Configured phases
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Activity Types</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activityScoring.length}</div>
            <p className="text-xs text-muted-foreground">
              Scored activities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads Tracked</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(stats as any)?.totalLeadsTracked || 0}</div>
            <p className="text-xs text-muted-foreground">
              In manual progression
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Configuration Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Manual Progression Configuration
          </CardTitle>
          <CardDescription>
            Configure the manual lead progression workflow settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          {config ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">System Name</Label>
                  <p className="text-sm text-muted-foreground">{config.name}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <Badge variant={config.isEnabled ? 'default' : 'secondary'}>
                    {config.isEnabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium">Default Points per Activity</Label>
                  <p className="text-sm text-muted-foreground">{config.defaultPointsPerActivity}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Min Points to Advance Phase</Label>
                  <p className="text-sm text-muted-foreground">{config.minPointsToAdvancePhase}</p>
                </div>
              </div>
              {config.description && (
                <div>
                  <Label className="text-sm font-medium">Description</Label>
                  <p className="text-sm text-muted-foreground">{config.description}</p>
                </div>
              )}
              <Button onClick={() => setIsConfigDialogOpen(true)} className="w-fit">
                <Edit className="h-4 w-4 mr-2" />
                Edit Configuration
              </Button>
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Configuration Found</h3>
              <p className="text-muted-foreground mb-4">
                Set up the manual progression system to get started
              </p>
              <Button onClick={() => setIsConfigDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Configuration
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderPhases = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Manual Progression Phases</h3>
          <p className="text-sm text-muted-foreground">
            Configure phases for the manual progression workflow
          </p>
        </div>
        <Button onClick={() => setEditingPhase({} as any)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Phase
        </Button>
      </div>

      <div className="grid gap-4">
        {phases.map((phase) => (
          <Card key={phase.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: phase.color || '#3B82F6' }}
                  />
                  <div>
                    <h4 className="font-medium">{phase.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {phase.description || 'No description'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {phase.requiredPoints} points required
                  </Badge>
                  <Badge variant={phase.isActive ? 'default' : 'secondary'}>
                    {phase.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditPhase(phase)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeletePhase(phase.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {phases.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Phases Configured</h3>
              <p className="text-muted-foreground mb-4">
                Create your first manual progression phase to get started
              </p>
              <Button onClick={() => setEditingPhase({} as any)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Phase
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading manual progression configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Manual Lead Progression</h2>
          <p className="text-muted-foreground">
            Simplified workflow where users can freely add activities with automatic point calculation
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="phases">Phases</TabsTrigger>
          <TabsTrigger value="scoring">Activity Scoring</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          {renderOverview()}
        </TabsContent>

        <TabsContent value="phases">
          {renderPhases()}
        </TabsContent>

        <TabsContent value="scoring">
          <Card>
            <CardHeader>
              <CardTitle>Activity Scoring Configuration</CardTitle>
              <CardDescription>
                Configure how many points each activity type awards
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Activity scoring configuration coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Configuration Dialog */}
      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {config ? 'Edit' : 'Create'} Manual Progression Configuration
            </DialogTitle>
            <DialogDescription>
              Configure the manual lead progression workflow settings
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">System Name</Label>
                <Input
                  id="name"
                  value={configForm.name}
                  onChange={(e) => setConfigForm({ ...configForm, name: e.target.value })}
                  placeholder="Manual Lead Progression"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="enabled">Enable System</Label>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enabled"
                    checked={configForm.isEnabled}
                    onCheckedChange={(checked) => setConfigForm({ ...configForm, isEnabled: checked })}
                  />
                  <Label htmlFor="enabled" className="text-sm">
                    {configForm.isEnabled ? 'Enabled' : 'Disabled'}
                  </Label>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={configForm.description}
                onChange={(e) => setConfigForm({ ...configForm, description: e.target.value })}
                placeholder="Describe the manual progression workflow..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="defaultPoints">Default Points per Activity</Label>
                <Input
                  id="defaultPoints"
                  type="number"
                  value={configForm.defaultPointsPerActivity}
                  onChange={(e) => setConfigForm({ ...configForm, defaultPointsPerActivity: parseInt(e.target.value) || 10 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minPoints">Min Points to Advance Phase</Label>
                <Input
                  id="minPoints"
                  type="number"
                  value={configForm.minPointsToAdvancePhase}
                  onChange={(e) => setConfigForm({ ...configForm, minPointsToAdvancePhase: parseInt(e.target.value) || 100 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="customStagePoints"
                  checked={configForm.allowCustomStagePoints}
                  onCheckedChange={(checked) => setConfigForm({ ...configForm, allowCustomStagePoints: checked })}
                />
                <Label htmlFor="customStagePoints" className="text-sm">
                  Allow Custom Stage Points
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="requireApproval"
                  checked={configForm.requireApprovalForAdvancement}
                  onCheckedChange={(checked) => setConfigForm({ ...configForm, requireApprovalForAdvancement: checked })}
                />
                <Label htmlFor="requireApproval" className="text-sm">
                  Require Approval for Advancement
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfigDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveConfig} disabled={saveConfigMutation.isPending}>
              <Save className="h-4 w-4 mr-2" />
              {saveConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Phase Form Dialog */}
      <Dialog open={!!editingPhase} onOpenChange={(open) => !open && setEditingPhase(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingPhase?.id ? 'Edit' : 'Create'} Manual Progression Phase
            </DialogTitle>
            <DialogDescription>
              Configure a phase for the manual progression workflow
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePhase} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phaseName">Phase Name</Label>
                <Input
                  id="phaseName"
                  value={phaseForm.name}
                  onChange={(e) => setPhaseForm({ ...phaseForm, name: e.target.value })}
                  placeholder="Discovery"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phaseCode">Phase Code</Label>
                <Input
                  id="phaseCode"
                  value={phaseForm.code}
                  onChange={(e) => setPhaseForm({ ...phaseForm, code: e.target.value.toUpperCase() })}
                  placeholder="DISCOVERY"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phaseDescription">Description</Label>
              <Textarea
                id="phaseDescription"
                value={phaseForm.description}
                onChange={(e) => setPhaseForm({ ...phaseForm, description: e.target.value })}
                placeholder="Describe this phase..."
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="requiredPoints">Required Points</Label>
                <Input
                  id="requiredPoints"
                  type="number"
                  value={phaseForm.requiredPoints}
                  onChange={(e) => setPhaseForm({ ...phaseForm, requiredPoints: parseInt(e.target.value) || 100 })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sortOrder">Sort Order</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={phaseForm.sortOrder}
                  onChange={(e) => setPhaseForm({ ...phaseForm, sortOrder: parseInt(e.target.value) || 1 })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <Input
                  id="color"
                  type="color"
                  value={phaseForm.color}
                  onChange={(e) => setPhaseForm({ ...phaseForm, color: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="phaseActive"
                checked={phaseForm.isActive}
                onCheckedChange={(checked) => setPhaseForm({ ...phaseForm, isActive: checked })}
              />
              <Label htmlFor="phaseActive" className="text-sm">
                Active Phase
              </Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingPhase(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savePhase.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {savePhase.isPending ? 'Saving...' : 'Save Phase'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmOpen} onOpenChange={() => setDeleteConfirmOpen(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this phase? This action cannot be undone and will affect all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};