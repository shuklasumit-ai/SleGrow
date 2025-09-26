import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Edit, Trash2, Target, MoveUp, MoveDown, AlertTriangle, Star, ExternalLink, Info, Settings } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';

interface LeadProgressionPhase {
  id: number;
  name: string;
  code: string;
  description: string | null;
  sortOrder: number | null;
  color: string | null;
  minPointsToAdvance: number | null;
  isActive: boolean | null;
  createdBy: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

interface FilteredPhaseManagementProps {
  phases?: LeadProgressionPhase[];
}

const phaseFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required').regex(/^[A-Z_]+$/, 'Code must be uppercase letters and underscores only'),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color').optional(),
  minPointsToAdvance: z.number().min(0, 'Points must be positive').nullable(),
  isActive: z.boolean().default(true),
});

type PhaseFormData = z.infer<typeof phaseFormSchema>;

export function FilteredPhaseManagement({ phases: propPhases }: FilteredPhaseManagementProps) {
  const [editingPhase, setEditingPhase] = useState<LeadProgressionPhase | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deletePhase, setDeletePhase] = useState<LeadProgressionPhase | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const queryClient = useQueryClient();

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

  // Fetch phases if not provided as props
  const { data: fetchedPhases, isLoading: phasesLoading } = useQuery<LeadProgressionPhase[]>({
    queryKey: ['/api/lead-progression/phases'],
    enabled: !propPhases,
    refetchOnWindowFocus: false,
  });

  // Use prop phases or fetched phases
  const phases = propPhases || fetchedPhases || [];

  // Fetch starting phase to show which phase is the starting phase
  const { data: startingPhase } = useQuery<{ id: number; name: string } | null>({
    queryKey: ['/api/lead-progression/starting-phase'],
    refetchOnWindowFocus: false,
  });

  const form = useForm<PhaseFormData>({
    resolver: zodResolver(phaseFormSchema),
    defaultValues: {
      name: '',
      code: '',
      description: '',
      color: '#3B82F6',
      minPointsToAdvance: 50,
      isActive: true,
    },
  });

  // Create phase mutation
  const createPhaseMutation = useMutation({
    mutationFn: async (data: PhaseFormData) => {
      return apiRequest('/api/lead-progression/phases', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phases'] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Phase created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create phase",
        variant: "destructive",
      });
    },
  });

  // Update phase mutation
  const updatePhaseMutation = useMutation({
    mutationFn: async (data: PhaseFormData) => {
      if (!editingPhase) throw new Error('No phase selected for editing');
      return apiRequest(`/api/lead-progression/phases/${editingPhase.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phases'] });
      setIsDialogOpen(false);
      setEditingPhase(null);
      form.reset();
      toast({
        title: "Success",
        description: "Phase updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update phase",
        variant: "destructive",
      });
    },
  });

  // Delete phase mutation
  const deletePhaseMutation = useMutation({
    mutationFn: async (phaseId: number) => {
      return apiRequest(`/api/lead-progression/phases/${phaseId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phases'] });
      setIsDeleteDialogOpen(false);
      setDeletePhase(null);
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

  const handleCreate = () => {
    setEditingPhase(null);
    form.reset({
      name: '',
      code: '',
      description: '',
      color: '#3B82F6',
      minPointsToAdvance: 50,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  const handleEdit = (phase: LeadProgressionPhase) => {
    setEditingPhase(phase);
    form.reset({
      name: phase.name,
      code: phase.code,
      description: phase.description || '',
      color: phase.color || '#3B82F6',
      minPointsToAdvance: phase.minPointsToAdvance,
      isActive: phase.isActive || false,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (phase: LeadProgressionPhase) => {
    setDeletePhase(phase);
    setIsDeleteDialogOpen(true);
  };

  const onSubmit = (data: PhaseFormData) => {
    if (editingPhase) {
      updatePhaseMutation.mutate(data);
    } else {
      createPhaseMutation.mutate(data);
    }
  };

  const confirmDelete = () => {
    if (deletePhase) {
      deletePhaseMutation.mutate(deletePhase.id);
    }
  };

  if (systemConfigLoading || phasesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading phase configuration...</div>
      </div>
    );
  }

  // Check if system is configured for stage-only mode
  if (systemConfig?.phaseUsageMode === 'stages_only') {
    return (
      <div className="space-y-6">
        {/* Professional Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Phase Management</h2>
                <p className="text-sm text-muted-foreground">Configure and manage lead progression phases</p>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Stage-Only Mode Card */}
        <div className="text-center py-12 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <Target className="h-16 w-16 mx-auto text-blue-500" />
              <h3 className="text-2xl font-bold">Stage-Only Progression Mode</h3>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-blue-600">Stage-Only</span> progression
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h4 className="font-semibold mb-3 text-left">How it works:</h4>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Phases are not used in this configuration mode
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Lead progression is managed using stages only, without phase-based organization
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold">•</span>
                  Simplified workflow focused on direct stage progression
                </li>
              </ul>
              
              <div className="mt-6 pt-4 border-t">
                <button 
                  onClick={() => {
                    const url = new URL('/lead-phase-settings', window.location.origin);
                    url.searchParams.set('tab', 'system-config');
                    window.location.href = url.toString();
                  }}
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  Change Configuration
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filter phases based on system configuration
  let filteredPhases: LeadProgressionPhase[] = [];
  let sectionTitle = '';
  let sectionDescription = '';
  let canCreatePhase = false;

  // Use exact database value for comparison
  const phaseMode = systemConfig?.phaseUsageMode;
  
  if (phaseMode === 'system_default') {
    // Show only system phases
    filteredPhases = phases.filter(phase => 
      ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
    sectionTitle = 'System Default Phases';
    sectionDescription = 'These are the built-in system phases. They cannot be deleted but can be configured.';
    canCreatePhase = false;
  } else if (phaseMode === 'custom_phases') {
    // Show only custom phases
    filteredPhases = phases.filter(phase => 
      !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code)
    );
    sectionTitle = 'Custom Phases';
    sectionDescription = 'Create and manage your own phases to customize the lead progression workflow.';
    canCreatePhase = true;
  }

  // Sort phases by sort order
  const sortedPhases = [...filteredPhases].sort((a, b) => {
    const aOrder = a.sortOrder ?? 999;
    const bOrder = b.sortOrder ?? 999;
    return aOrder - bOrder;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">
            {sectionTitle}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {sectionDescription}
          </p>
        </div>
        {canCreatePhase && (
          <Button onClick={handleCreate} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create Phase
          </Button>
        )}
      </div>

      {/* Phase Cards */}
      {sortedPhases.length > 0 ? (
        <div className="flex flex-col gap-4">
          {sortedPhases.map((phase) => (
            <Card 
              key={phase.id} 
              className="relative" 
              style={{ borderLeft: `4px solid ${phase.color || '#3B82F6'}` }}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: phase.color || '#3B82F6' }}
                    />
                    <h4 className="font-medium">{phase.name}</h4>
                    {startingPhase && startingPhase.id === phase.id && (
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-green-600 fill-green-600" />
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                          Starting Phase
                        </Badge>
                      </div>
                    )}
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${
                      systemConfig?.phaseUsageMode === 'SYSTEM_DEFAULT' 
                        ? 'bg-blue-50 text-blue-700 border-blue-200' 
                        : 'bg-purple-50 text-purple-700 border-purple-200'
                    }`}
                  >
                    {systemConfig?.phaseUsageMode === 'SYSTEM_DEFAULT' ? 'System' : 'Custom'}
                  </Badge>
                </div>
                
                {phase.description && (
                  <p className="text-sm text-muted-foreground mb-3">{phase.description}</p>
                )}
                
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Points: {phase.minPointsToAdvance || 0}</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(phase)}
                      className="h-7 px-2"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    {canCreatePhase && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(phase)}
                        className="h-7 px-2 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-center py-12 bg-muted/30 rounded-lg border-2 border-dashed border-muted-foreground/30">
            <Target className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="text-xl font-semibold mb-3">
              {canCreatePhase ? 'No Custom Phases Created Yet' : 'No System Phases Available'}
            </h3>
            <div className="max-w-md mx-auto space-y-3 text-muted-foreground">
              {canCreatePhase ? (
                <>
                  <p>
                    Your system is configured for <strong className="text-foreground">Custom Phases</strong> mode, 
                    but no custom phases have been created yet.
                  </p>
                  <p>
                    Custom phases allow you to define your own lead progression workflow 
                    tailored to your business process.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Your system is configured for <strong className="text-foreground">System Default Phases</strong> mode, 
                    but the 5 built-in system phases are not currently available.
                  </p>
                  <p>
                    System phases (Discovery, Prospect, Nurture, Negotiation, Closure) should be automatically initialized. 
                    Please check your system configuration.
                  </p>
                </>
              )}
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              {canCreatePhase ? (
                <>
                  <Button onClick={handleCreate} size="lg" className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Create Your First Custom Phase
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <Link to="/lead-phase-settings?tab=phase-management" className="flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Go to Phase Settings
                    </Link>
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="lg" asChild>
                  <Link to="/lead-phase-settings?tab=phase-management" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Check System Configuration
                  </Link>
                </Button>
              )}
            </div>
          </div>
          
          {canCreatePhase && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">Getting Started with Custom Phases</p>
                  <ul className="text-sm space-y-1 ml-4 list-disc">
                    <li>Create phases that match your sales process (e.g., "Initial Contact", "Demo Scheduled", "Proposal Sent")</li>
                    <li>Set point requirements for each phase to control progression</li>
                    <li>Assign colors to visually distinguish phases in your workflow</li>
                    <li>Configure activities and actions within each phase</li>
                  </ul>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Create/Edit Phase Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingPhase ? 'Edit Phase' : 'Create New Phase'}
            </DialogTitle>
            <DialogDescription>
              {editingPhase 
                ? 'Update the phase details below.' 
                : 'Create a new phase for your lead progression workflow.'
              }
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phase Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Discovery Phase" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phase Code</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., DISCOVERY" {...field} />
                    </FormControl>
                    <FormDescription>
                      Unique identifier (uppercase letters and underscores only)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe this phase..." 
                        className="resize-none" 
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <FormControl>
                        <Input 
                          type="color" 
                          className="h-10 w-full"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="minPointsToAdvance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Points to Advance</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="50" 
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Active Phase</FormLabel>
                      <FormDescription>
                        Enable this phase for use in lead progression
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createPhaseMutation.isPending || updatePhaseMutation.isPending}
                >
                  {createPhaseMutation.isPending || updatePhaseMutation.isPending 
                    ? 'Saving...' 
                    : editingPhase 
                      ? 'Update Phase' 
                      : 'Create Phase'
                  }
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Delete Phase
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the phase "{deletePhase?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start">
              <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 mr-3" />
              <div className="text-sm text-red-700 dark:text-red-300">
                <p className="font-medium mb-1">This will permanently:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Remove the phase from all lead progression workflows</li>
                  <li>Delete all associated phase configuration data</li>
                  <li>Remove phase assignments from existing leads</li>
                </ul>
                <p className="mt-2 font-medium">This action is irreversible.</p>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="destructive"
              onClick={confirmDelete}
              disabled={deletePhaseMutation.isPending}
            >
              {deletePhaseMutation.isPending ? 'Deleting...' : 'Delete Phase'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}