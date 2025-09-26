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
import { Plus, Edit, Trash2, Target, MoveUp, MoveDown, AlertTriangle, Star } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';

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

interface PhaseManagementProps {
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

export function PhaseManagement({ phases: propPhases }: PhaseManagementProps) {
  const [editingPhase, setEditingPhase] = useState<LeadProgressionPhase | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deletePhase, setDeletePhase] = useState<LeadProgressionPhase | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const queryClient = useQueryClient();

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
      minPointsToAdvance: null,
      isActive: true,
    },
  });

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

  const updatePhaseMutation = useMutation({
    mutationFn: async (data: PhaseFormData & { id: number }) => {
      return apiRequest(`/api/lead-progression/phases/${data.id}`, {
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

  const deletePhaseMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/lead-progression/phases/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lead-progression/phases'] });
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

  const handleEdit = (phase: LeadProgressionPhase) => {
    setEditingPhase(phase);
    form.reset({
      name: phase.name,
      code: phase.code,
      description: phase.description || '',
      color: phase.color || '#3B82F6',
      minPointsToAdvance: phase.minPointsToAdvance,
      isActive: phase.isActive ?? true,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (phase: LeadProgressionPhase) => {
    setDeletePhase(phase);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (deletePhase) {
      deletePhaseMutation.mutate(deletePhase.id);
      setIsDeleteDialogOpen(false);
      setDeletePhase(null);
    }
  };

  const onSubmit = (data: PhaseFormData) => {
    if (editingPhase) {
      updatePhaseMutation.mutate({ ...data, id: editingPhase.id });
    } else {
      createPhaseMutation.mutate(data);
    }
  };

  const sortedPhases = [...phases].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  if (phasesLoading && !propPhases) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">Loading phases...</div>
      </div>
    );
  }

  // Separate system phases from custom phases
  const systemPhases = sortedPhases.filter(phase => ['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code));
  const customPhases = sortedPhases.filter(phase => !['DISCOVERY', 'PROSPECT', 'NURTURE', 'NEGOTIATION', 'CLOSURE'].includes(phase.code));

  return (
    <div className="space-y-8">
      {/* System Phases Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h3 className="text-xl font-semibold">System Phases</h3>
          <Badge variant="secondary" className="text-xs">5 Predefined Phases</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          These are the built-in system phases that come with the system. They cannot be deleted but can be configured.
        </p>
        
        {systemPhases.length > 0 ? (
          <div className="flex flex-col gap-4">
            {systemPhases.map((phase) => (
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
                    <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                      System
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
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No system phases available</p>
          </div>
        )}
      </div>

      {/* Custom Phases Section */}
      <div id="custom-phases-section" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-semibold">Custom Phases</h3>
            <Badge variant="secondary" className="text-xs">{customPhases.length} Custom</Badge>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingPhase(null);
                form.reset();
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Custom Phase
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>
                  {editingPhase ? 'Edit Phase' : 'Create New Phase'}
                </DialogTitle>
                <DialogDescription>
                  {editingPhase 
                    ? 'Update the phase details below.' 
                    : 'Add a new phase to your lead progression pipeline.'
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
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Discovery" {...field} />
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
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input placeholder="DISCOVERY" {...field} />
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
                            placeholder="Phase description..." 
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
                            <div className="flex gap-2">
                              <Input type="color" {...field} className="w-12 h-10 p-1" />
                              <Input {...field} placeholder="#3B82F6" />
                            </div>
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
                          <FormLabel>Min Points to Advance</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="100"
                              {...field}
                              value={field.value || ''}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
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
                          <FormLabel>Active</FormLabel>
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
                      {editingPhase ? 'Update' : 'Create'} Phase
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
        
        <p className="text-sm text-muted-foreground">
          Create your own phases to customize the lead progression workflow. Custom phases can be fully managed by you.
        </p>
        
        {customPhases.length > 0 ? (
          <div className="flex flex-col gap-4">
            {customPhases.map((phase) => (
              <Card 
                key={phase.id} 
                className="relative" 
                style={{ borderLeft: `4px solid ${phase.color || '#8B5CF6'}` }}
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
                    <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                      Custom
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
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(phase)}
                        className="h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No custom phases created yet</p>
            <p className="text-xs mt-1">Click "Add Custom Phase" to create your first custom phase</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <DialogTitle className="text-left">Delete Phase?</DialogTitle>
                <DialogDescription className="text-left">
                  This action cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          
          <div className="py-4">
            <div className="rounded-md bg-red-50 border border-red-200 p-4">
              <p className="text-sm text-red-800">
                <strong>"{deletePhase?.name}"</strong> phase will be permanently deleted along with:
              </p>
              <ul className="mt-2 text-sm text-red-700 list-disc list-inside space-y-1">
                <li>All associated activities and progression rules</li>
                <li>All stage mappings and point requirements</li>
                <li>Any historical progression data using this phase</li>
              </ul>
            </div>
          </div>

          <DialogFooter className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={deletePhaseMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={confirmDelete}
              disabled={deletePhaseMutation.isPending}
            >
              {deletePhaseMutation.isPending ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Phase
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}