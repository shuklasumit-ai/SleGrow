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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Link } from 'wouter';
import {
  Zap,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Save,
  Settings,
  Award,
  Activity,
  ArrowRight
} from 'lucide-react';

interface ManualActionResult {
  id: number;
  activityId: number;
  name: string;
  description: string | null;
  points: number;
  resultType: 'process' | 'outcome';
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string | null;
  activity: {
    id: number;
    name: string;
    activityType: {
      name: string;
      color: string;
    };
  };
}

interface ManualActivity {
  id: number;
  name: string;
  activityType: {
    name: string;
    color: string;
  };
}

export const ManualActionResults: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingResult, setEditingResult] = useState<ManualActionResult | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<number | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string>('all');

  const queryClient = useQueryClient();

  // Fetch system configuration
  const { data: systemConfig, isLoading: configLoading } = useQuery({
    queryKey: ['/api/lead-progression/system-config'],
  });

  // Fetch manual action results
  const { data: actionResults = [], isLoading: resultsLoading } = useQuery<ManualActionResult[]>({
    queryKey: ['/api/manual-progression/action-results'],
  });

  // Fetch manual activities
  const { data: activities = [], isLoading: activitiesLoading } = useQuery<ManualActivity[]>({
    queryKey: ['/api/manual-progression/activities'],
  });

  const isLoading = resultsLoading || activitiesLoading || configLoading;

  // Show empty state when no manual activities are configured
  const hasManualActivities = activities.length > 0;

  // Form state
  const [formData, setFormData] = useState({
    activityId: '',
    name: '',
    description: '',
    points: 5,
    resultType: 'process' as 'process' | 'outcome',
    isActive: true,
  });

  // Initialize form when editing
  React.useEffect(() => {
    if (editingResult) {
      setFormData({
        activityId: editingResult.activityId.toString(),
        name: editingResult.name,
        description: editingResult.description || '',
        points: editingResult.points,
        resultType: editingResult.resultType,
        isActive: editingResult.isActive,
      });
    } else {
      setFormData({
        activityId: '',
        name: '',
        description: '',
        points: 5,
        resultType: 'process',
        isActive: true,
      });
    }
  }, [editingResult]);

  // Create/Update action result mutation
  const saveActionResult = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!data.activityId || !data.name) {
        throw new Error('Please provide activity and action result name');
      }

      const payload = {
        activityId: parseInt(data.activityId),
        name: data.name,
        description: data.description || null,
        points: data.points,
        resultType: data.resultType,
        isActive: data.isActive,
        sortOrder: actionResults.length + 1,
      };

      if (editingResult) {
        return apiRequest(`/api/manual-progression/action-results/${editingResult.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        return apiRequest('/api/manual-progression/action-results', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/action-results'] });
      setIsCreateDialogOpen(false);
      setEditingResult(null);
      setFormData({
        activityId: '',
        name: '',
        description: '',
        points: 5,
        resultType: 'process',
        isActive: true,
      });
      toast({
        title: "Success",
        description: `Action result ${editingResult ? 'updated' : 'created'} successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save action result",
        variant: "destructive",
      });
    },
  });

  // Delete action result mutation
  const deleteActionResult = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/manual-progression/action-results/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/action-results'] });
      setDeleteConfirmOpen(null);
      toast({
        title: "Success",
        description: "Action result deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete action result",
        variant: "destructive",
      });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveActionResult.mutate(formData);
  };

  const handleEdit = (result: ManualActionResult) => {
    setEditingResult(result);
    setIsCreateDialogOpen(true);
  };

  // Filter results by selected activity
  const filteredResults = selectedActivityId && selectedActivityId !== 'all'
    ? actionResults.filter(result => result.activityId.toString() === selectedActivityId)
    : actionResults;

  // Group results by activity
  const resultsByActivity = actionResults.reduce((acc, result) => {
    const activityId = result.activityId;
    if (!acc[activityId]) {
      acc[activityId] = [];
    }
    acc[activityId].push(result);
    return acc;
  }, {} as Record<number, ManualActionResult[]>);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Manual Action Results Configuration</h2>
                <p className="text-sm text-muted-foreground">Define action results and point values for manual progression activities</p>
              </div>
            </div>
          </div>
        </div>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  // Handle stages-only mode
  if (systemConfig?.phaseUsageMode === 'stages_only') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Manual Action Results Configuration</h2>
                <p className="text-sm text-muted-foreground">Define action results and point values for manual progression activities</p>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Stage-Only Mode Card */}
        <div className="text-center py-12 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20 rounded-lg border">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-3">
              <Zap className="h-16 w-16 mx-auto text-orange-500" />
              <h3 className="text-2xl font-bold">Stage-Only Progression Mode</h3>
              <p className="text-lg text-muted-foreground">
                Your system is configured for <span className="font-semibold text-orange-600">Stage-Only</span> progression
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border shadow-sm">
              <h4 className="font-semibold mb-3 text-left">How it works:</h4>
              <ul className="text-left space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  Manual action results are not applicable when using stages without phases
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  Action results are managed directly at the stage level instead of activity-based workflows
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  Simplified workflow focused on direct stage progression without complex action scoring systems
                </li>
              </ul>
              
              <div className="mt-6 pt-4 border-t">
                <Link href="/lead-phase-settings">
                  <button className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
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

  // Show empty state when no manual activities are configured
  if (!hasManualActivities) {
    return (
      <div className="space-y-6">
        {/* Professional Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Manual Action Results Configuration</h2>
                <p className="text-sm text-muted-foreground">Define action results and point values for manual progression activities</p>
              </div>
            </div>
          </div>
        </div>

        {/* Empty State */}
        <Card>
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                <Activity className="h-6 w-6 text-gray-400" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">No Manual Activities Configured</h3>
                <p className="text-gray-500 mt-1">
                  Action results can only be configured after manual progression activities are created.
                </p>
              </div>
              <div className="flex justify-center">
                <Link 
                  to="/setup/lead-progression"
                  className="inline-flex items-center px-4 py-2 bg-brand-blue text-white text-sm font-medium rounded-md hover:bg-brand-blue/90"
                >
                  Configure Activities First
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Professional Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Manual Action Results Configuration</h2>
              <p className="text-sm text-muted-foreground">Define action results and point values for manual progression activities</p>
            </div>
          </div>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-brand-blue hover:bg-brand-blue/90">
              <Plus className="h-4 w-4 mr-2" />
              Add Action Result
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                {editingResult ? 'Edit Action Result' : 'Add Action Result'}
              </DialogTitle>
              <DialogDescription>
                Configure possible outcomes and their point values for manual activities.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="activity">Activity</Label>
                  <Select 
                    value={formData.activityId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, activityId: value }))}
                    disabled={!!editingResult}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose activity..." />
                    </SelectTrigger>
                    <SelectContent>
                      {activities.map((activity) => (
                        <SelectItem key={activity.id} value={activity.id.toString()}>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: activity.activityType?.color || '#3B82F6' }}
                            />
                            {activity.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="resultType">Result Type</Label>
                  <Select 
                    value={formData.resultType} 
                    onValueChange={(value: 'process' | 'outcome') => setFormData(prev => ({ ...prev, resultType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="process">Process Action</SelectItem>
                      <SelectItem value="outcome">Outcome Action</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Action Result Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter action result name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe what this action result represents"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="points">Points Value</Label>
                  <Input
                    id="points"
                    type="number"
                    min="0"
                    value={formData.points}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      points: parseInt(e.target.value) || 0 
                    }))}
                    placeholder="Point value"
                  />
                </div>

                <div className="space-y-2 flex items-end">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                    />
                    <Label htmlFor="isActive">Active</Label>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateDialogOpen(false);
                    setEditingResult(null);
                    setFormData({
                      activityId: '',
                      name: '',
                      description: '',
                      points: 5,
                      resultType: 'process',
                      isActive: true,
                    });
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={saveActionResult.isPending}
                  className="bg-brand-blue hover:bg-brand-blue/90"
                >
                  {saveActionResult.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingResult ? 'Update' : 'Create'} Result
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Activity Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Filter by Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Select value={selectedActivityId} onValueChange={setSelectedActivityId}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="All activities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Activities</SelectItem>
                {activities.map((activity) => (
                  <SelectItem key={activity.id} value={activity.id.toString()}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: activity.activityType?.color || '#3B82F6' }}
                      />
                      {activity.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedActivityId && selectedActivityId !== 'all' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSelectedActivityId('all')}
              >
                Clear Filter
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Action Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Action Results Library
          </CardTitle>
          <CardDescription>
            Available action results and their point values for manual progression activities.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredResults.length === 0 ? (
            <div className="text-center py-12">
              <Zap className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Action Results</h3>
              <p className="text-gray-600 mb-4">
                {selectedActivityId && selectedActivityId !== 'all' ? 'No results found for selected activity.' : 'Get started by adding action results for manual progression activities.'}
              </p>
              <Button
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-brand-blue hover:bg-brand-blue/90"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add First Result
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredResults.map((result) => (
                <div
                  key={result.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50/50"
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: result.activity?.activityType?.color || '#3B82F6' }}
                    />
                    <div>
                      <h4 className="font-medium text-gray-900">{result.name}</h4>
                      <p className="text-sm text-gray-600">{result.description || 'No description'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {result.activity?.name}
                        </Badge>
                        <Badge 
                          variant={result.resultType === 'process' ? 'default' : 'secondary'} 
                          className="text-xs"
                        >
                          {result.resultType === 'process' ? (
                            <>
                              <Settings className="h-3 w-3 mr-1" />
                              Process
                            </>
                          ) : (
                            <>
                              <Award className="h-3 w-3 mr-1" />
                              Outcome
                            </>
                          )}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-lg font-semibold text-brand-blue">
                        {result.points} pts
                      </div>
                      <div className="text-xs text-gray-500">Point value</div>
                    </div>
                    <Badge variant={result.isActive ? "default" : "secondary"}>
                      {result.isActive ? (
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
                        onClick={() => handleEdit(result)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog 
                        open={deleteConfirmOpen === result.id} 
                        onOpenChange={(open) => setDeleteConfirmOpen(open ? result.id : null)}
                      >
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Action Result</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete the action result "{result.name}"? 
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteActionResult.mutate(result.id)}
                              className="bg-red-600 hover:bg-red-700"
                              disabled={deleteActionResult.isPending}
                            >
                              {deleteActionResult.isPending ? 'Deleting...' : 'Delete'}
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