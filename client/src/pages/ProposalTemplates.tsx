import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, BarChart3, Layout, Image, AlertCircle, CheckCircle, Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';

export default function ProposalTemplates() {
  const [activeTab, setActiveTab] = useState('cover_page');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch proposal template statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/proposals/templates/statistics'],
    queryFn: async () => {
      const response = await fetch('/api/proposals/templates/statistics');
      if (!response.ok) throw new Error('Failed to fetch statistics');
      return response.json();
    }
  });

  // Fetch all templates
  const { data: allTemplates } = useQuery({
    queryKey: ['/api/proposals/templates'],
    queryFn: async () => {
      const response = await fetch('/api/proposals/templates?isActive=all');
      if (!response.ok) throw new Error('Failed to fetch templates');
      return response.json();
    }
  });

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: async (templateId: number) => {
      const response = await fetch(`/api/proposals/templates/${templateId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete template');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Template deleted successfully",
        description: "The proposal template has been permanently deleted.",
      });
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['/api/proposals/templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/proposals/templates/statistics'] });
    },
    onError: (error) => {
      toast({
        title: "Error deleting template",
        description: "Failed to delete the template. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleDeleteTemplate = (templateId: number) => {
    deleteTemplateMutation.mutate(templateId);
  };

  // Group templates by component type
  const templatesByType = React.useMemo(() => {
    if (!allTemplates) return {};
    
    const grouped: Record<string, any[]> = {
      cover_page: [],
      executive_summary: [],
      product_specification: [],
      special_conditions: [],
      conclusion_page: []
    };

    allTemplates.forEach((template: any) => {
      // Use actual templateType from database
      const templateType = template.templateType || template.template_type || 'cover_page';
      if (grouped[templateType]) {
        grouped[templateType].push({
          ...template,
          componentType: templateType
        });
      }
    });

    return grouped;
  }, [allTemplates]);

  const componentTypes = [
    {
      type: 'cover_page',
      label: 'Cover Page',
      description: 'Professional cover pages with branding and client information',
      icon: Layout,
      color: 'bg-blue-500',
      count: stats?.coverPages || 0
    },
    {
      type: 'executive_summary',
      label: 'Executive Summary',
      description: 'Compelling summaries with key proposal highlights',
      icon: FileText,
      color: 'bg-green-500',
      count: stats?.executiveSummaries || 0
    },
    {
      type: 'product_specification',
      label: 'Product Specification',
      description: 'Detailed product and service specifications',
      icon: BarChart3,
      color: 'bg-purple-500',
      count: stats?.productSpecs || 0
    },
    {
      type: 'special_conditions',
      label: 'Special Conditions',
      description: 'Terms, conditions, and legal requirements',
      icon: AlertCircle,
      color: 'bg-orange-500',
      count: stats?.specialConditions || 0
    },
    {
      type: 'conclusion_page',
      label: 'Conclusion Page',
      description: 'Call-to-action and next steps',
      icon: CheckCircle,
      color: 'bg-teal-500',
      count: stats?.conclusionPages || 0
    }
  ];

  return (
    <AppLayout title="Proposal Templates">
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Proposal Templates</h1>
            <p className="text-gray-600">Create and manage professional proposal template components</p>
          </div>
          <div className="flex gap-3 mt-4 md:mt-0">
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <Link to="/proposal-templates/create">
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Link>
            </Button>
          </div>
        </div>

        {/* Help Message */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="h-6 w-6 bg-blue-100 rounded-full flex items-center justify-center">
                <AlertCircle className="h-4 w-4 text-blue-600" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-blue-800 mb-1">Template Building Guide</h3>
              <p className="text-sm text-blue-700">
                Proposal templates are organized into 5 component types. Each component can be designed with professional 
                grid-based layouts, custom styling, and dynamic content fields. Create reusable templates for different 
                industries and proposal types.
              </p>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Templates</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.total || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Templates</p>
                <p className="text-2xl font-bold text-green-600">{stats?.active || 0}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Draft Templates</p>
                <p className="text-2xl font-bold text-orange-600">{stats?.draft || 0}</p>
              </div>
              <Layout className="h-8 w-8 text-orange-600" />
            </div>
          </Card>
        </div>

        {/* Component Types Vertical Tabs */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Template Component Types</h2>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} orientation="vertical" className="flex gap-6">
            {/* Vertical Tab List */}
            <TabsList className="flex flex-col h-fit w-64 p-1">
              {componentTypes.map((component) => {
                const IconComponent = component.icon;
                const templatesCount = templatesByType[component.type]?.length || 0;
                return (
                  <TabsTrigger
                    key={component.type}
                    value={component.type}
                    className="w-full justify-start p-4 h-auto data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700"
                  >
                    <div className="flex items-center space-x-3 w-full">
                      <div className={`p-2 rounded-lg ${component.color}`}>
                        <IconComponent className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="font-medium">{component.label}</div>
                        <div className="text-xs text-gray-500">{templatesCount} templates</div>
                      </div>
                      <Badge variant="secondary" className="ml-auto">
                        {templatesCount}
                      </Badge>
                    </div>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {/* Tab Content Areas */}
            <div className="flex-1">
              {componentTypes.map((component) => (
                <TabsContent key={component.type} value={component.type} className="mt-0">
                  <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{component.label} Templates</h3>
                        <p className="text-sm text-gray-600">{component.description}</p>
                      </div>
                      <Button asChild>
                        <Link to={`/proposal-templates/create?type=${component.type}`}>
                          <Plus className="h-4 w-4 mr-2" />
                          Create {component.label}
                        </Link>
                      </Button>
                    </div>

                    {/* Templates Table */}
                    {templatesByType[component.type] && templatesByType[component.type].length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Template Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Industry</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Last Updated</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {templatesByType[component.type].map((template: any) => (
                            <TableRow key={template.id}>
                              <TableCell className="font-medium">{template.name}</TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {component.label}
                                </Badge>
                              </TableCell>
                              <TableCell>{template.industry || 'General'}</TableCell>
                              <TableCell>
                                <Badge variant={template.is_active ? "default" : "secondary"}>
                                  {template.is_active ? "Active" : "Draft"}
                                </Badge>
                              </TableCell>
                              <TableCell>{new Date(template.updated_at).toLocaleDateString()}</TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <Button size="sm" variant="outline" asChild>
                                    <Link to={`/proposal-templates/${template.id}/preview`}>
                                      <Eye className="h-3 w-3" />
                                    </Link>
                                  </Button>
                                  <Button size="sm" variant="outline" asChild>
                                    <Link to={`/proposal-templates/${template.id}/edit`}>
                                      <Edit className="h-3 w-3" />
                                    </Link>
                                  </Button>
                                  <ConfirmationDialog
                                    trigger={
                                      <Button 
                                        size="sm" 
                                        variant="outline" 
                                        className="text-red-600 hover:text-red-700"
                                        disabled={deleteTemplateMutation.isPending}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    }
                                    title="Delete Proposal Template?"
                                    description={`Are you sure you want to delete "${template.name}"? This action cannot be undone.`}
                                    consequences={[
                                      'The template and all its components',
                                      'Any proposals created using this template will remain unchanged',
                                      'Template usage statistics and history'
                                    ]}
                                    onConfirm={() => handleDeleteTemplate(template.id)}
                                    isLoading={deleteTemplateMutation.isPending}
                                    destructive={true}
                                  />
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <div className="text-center py-12">
                        <div className="mx-auto w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                          <component.icon className="h-6 w-6 text-gray-400" />
                        </div>
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                          No {component.label} Templates
                        </h4>
                        <p className="text-gray-600 mb-6">
                          Create your first {component.label.toLowerCase()} template to get started.
                        </p>
                        <Button asChild>
                          <Link to={`/proposal-templates/create?type=${component.type}`}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create {component.label}
                          </Link>
                        </Button>
                      </div>
                    )}
                  </Card>
                </TabsContent>
              ))}
            </div>
          </Tabs>
        </div>


      </div>
    </AppLayout>
  );
}