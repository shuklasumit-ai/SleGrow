import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Plus, Search, Filter, Edit, Trash2, FileText, Settings, Eye, Power, PowerOff } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { TemplatePreviewDialog } from '../components/activity-templates/TemplatePreviewDialog';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface ActivityTemplate {
  id: number;
  name: string;
  description: string;
  activityTypeId: number;
  isDefault: boolean;
  isSystem: boolean;
  isActive: boolean;
  templateData: {
    fields: Array<{
      id: string;
      type: string;
      label: string;
      required: boolean;
      options?: string[];
    }>;
  };
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  activityType: {
    id: number;
    name: string;
    color: string;
    icon: string;
  };
  actionCount: number;
  totalPoints: number;
}

interface ActivityTemplateStats {
  total: number;
  active: number;
  inactive: number;
  defaults: number;
}

export function ActivityTemplates() {
  const [searchTerm, setSearchTerm] = useState('');
  const [previewTemplate, setPreviewTemplate] = useState<ActivityTemplate | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch activity templates
  const { data: templates = [], isLoading } = useQuery<ActivityTemplate[]>({
    queryKey: ['/api/activity-templates'],
    queryFn: () => apiRequest('/api/activity-templates')
  });

  // Fetch statistics
  const { data: stats } = useQuery<ActivityTemplateStats>({
    queryKey: ['/api/activity-templates/stats/overview'],
    queryFn: () => apiRequest('/api/activity-templates/stats/overview')
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/activity-templates/${id}`, {
      method: 'DELETE'
    }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['/api/activity-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-templates/stats/overview'] });
      toast({
        title: "Template permanently deleted",
        description: `"${response.deletedTemplate}" has been permanently removed from the database.`
      });
    },
    onError: () => {
      toast({
        title: "Deletion Failed",
        description: "Failed to permanently delete activity template. Please try again.",
        variant: "destructive"
      });
    }
  });

  const filteredTemplates = templates.filter(template =>
    template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.activityType.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id);
  };

  const handleToggleStatus = async (templateId: number, currentStatus: boolean) => {
    try {
      await apiRequest(`/api/activity-templates/${templateId}/toggle-status`, {
        method: 'PATCH'
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/activity-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-templates/stats/overview'] });
      
      toast({
        title: "Success",
        description: `Template ${currentStatus ? 'deactivated' : 'activated'} successfully`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update template status",
        variant: "destructive"
      });
    }
  };

  return (
    <AppLayout title="Activity Templates">
      <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand-blue" />
            <div>
              <h1 className="text-brand-blue font-semibold">Activity Templates</h1>
              <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
                Create and manage customizable templates for different activity types
              </p>
            </div>
          </div>
          <Button 
            onClick={() => navigate('/activity-templates/create')}
            className="bg-brand-blue hover:bg-brand-blue/90 w-full sm:w-auto flex-shrink-0"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <FileText className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Total Templates</p>
                    <p className="text-xl font-semibold">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Active Templates</p>
                    <p className="text-xl font-semibold">{stats.active}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-gray-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Inactive Templates</p>
                    <p className="text-xl font-semibold">{stats.inactive}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center">
                    <Settings className="h-4 w-4 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Default Templates</p>
                    <p className="text-xl font-semibold">{stats.defaults}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Management Section */}
        <Card>
          <CardHeader>
            <CardTitle>Manage Activity Templates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search templates..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 text-sm"
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>

            {/* Templates List */}
            {isLoading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading templates...</p>
              </div>
            ) : filteredTemplates.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  {searchTerm ? 'No templates match your search' : 'No activity templates found'}
                </p>
                <Button 
                  onClick={() => navigate('/activity-templates/create')}
                  className="mt-4"
                  variant="outline"
                >
                  Create your first template
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTemplates.map((template) => (
                  <Card key={template.id} className="hover:bg-gray-50/50">
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-medium">{template.name}</h3>
                            <Badge 
                              style={{ backgroundColor: template.activityType.color + '20', color: template.activityType.color }}
                              className="text-xs"
                            >
                              {template.activityType.name}
                            </Badge>
                            {template.isSystem && (
                              <Badge className="text-xs bg-purple-100 text-purple-700 border-purple-200">
                                System
                              </Badge>
                            )}
                            {template.isDefault && (
                              <Badge variant="secondary" className="text-xs">
                                Default
                              </Badge>
                            )}
                            <Badge 
                              variant={template.isActive ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {template.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">{template.description}</p>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>
                              {(() => {
                                const templateData = template.templateData as any;
                                if (templateData?.sections) {
                                  // New format - count fields across all sections and rows
                                  const totalFields = templateData.sections.reduce((total: number, section: any) => 
                                    total + section.rows.reduce((rowTotal: number, row: any) => rowTotal + row.fields.length, 0), 0
                                  );
                                  return `${totalFields} fields`;
                                } else if (templateData?.fields) {
                                  // Legacy format
                                  return `${templateData.fields.length} fields`;
                                }
                                return '0 fields';
                              })()}
                            </span>
                            <span className="flex items-center gap-1">
                              <Badge variant="outline" className="text-xs px-2 py-0">
                                {template.actionCount || 0} actions
                              </Badge>
                            </span>
                            <span className="flex items-center gap-1">
                              <Badge variant="outline" className="text-xs px-2 py-0 bg-blue-50 text-blue-700">
                                {template.totalPoints || 0} pts
                              </Badge>
                            </span>
                            <span>Created {new Date(template.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewTemplate(template)}
                            title="Preview Template"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(template.id, template.isActive)}
                            title={template.isActive ? "Deactivate Template" : "Activate Template"}
                          >
                            {template.isActive ? (
                              <PowerOff className="h-4 w-4 text-orange-500" />
                            ) : (
                              <Power className="h-4 w-4 text-green-500" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/activity-templates/${template.id}/edit`)}
                            title="Edit Template"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {!template.isSystem && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" title="Permanently Delete Template">
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="max-w-lg">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="flex items-center gap-2 text-red-600">
                                    <Trash2 className="h-5 w-5" />
                                    Permanently Delete Activity Template
                                  </AlertDialogTitle>
                                  <AlertDialogDescription className="space-y-3">
                                    <p className="font-medium">
                                      Are you sure you want to permanently delete "{template.name}"?
                                    </p>
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                      <p className="text-sm text-red-800 font-medium">⚠️ WARNING: This action will:</p>
                                      <ul className="text-sm text-red-700 mt-2 space-y-1 list-disc list-inside">
                                        <li>Permanently remove the template from the database</li>
                                        <li>Delete all template configuration and field definitions</li>
                                        <li>This action CANNOT be undone</li>
                                      </ul>
                                    </div>
                                    <p className="text-sm text-gray-600">
                                      If you want to temporarily disable this template instead, use the activate/deactivate button.
                                    </p>
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction 
                                    onClick={() => deleteMutation.mutate(template.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Permanently Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Preview Template Dialog */}
      {previewTemplate && (
        <TemplatePreviewDialog
          open={!!previewTemplate}
          onOpenChange={(open: boolean) => !open && setPreviewTemplate(null)}
          template={{
            name: previewTemplate.name,
            description: previewTemplate.description,
            sections: (() => {
              const templateData = previewTemplate.templateData as any;
              console.log('🔍 DEBUG: ActivityTemplates.tsx Preview - Template Data:', templateData);
              if (templateData?.sections) {
                console.log('🔍 DEBUG: Using existing sections format');
                return templateData.sections;
              } else if (templateData?.fields) {
                console.log('🔍 DEBUG: Converting fields to sections format - Fields count:', templateData.fields.length);
                // Convert fields to proper 2-column layout like the builder does
                const fieldsPerRow = 2;
                const rows: any[] = [];
                
                for (let i = 0; i < templateData.fields.length; i += fieldsPerRow) {
                  const rowFields = templateData.fields.slice(i, i + fieldsPerRow);
                  rows.push({
                    id: `row-${Math.floor(i / fieldsPerRow) + 1}`,
                    columnLayout: rowFields.length,
                    fields: rowFields
                  });
                }

                const section = {
                  id: 'main-section',
                  name: 'Template Fields',
                  description: '',
                  hasTopSeparator: false,
                  hasBottomSeparator: false,
                  rows
                };
                console.log('🔍 DEBUG: Created section with rows:', rows.length);
                return [section];
              }
              return [];
            })()
          }}
        />
      )}
    </AppLayout>
  );
}