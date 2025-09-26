import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Eye, Grid3X3, FileText, Target, Settings, FileCheck, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AppLayout } from '@/components/layout/AppLayout';
import TemplateBuilder from '@/components/proposal/TemplateBuilder';
import TemplatePreview from '@/components/proposal/TemplatePreview';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function EditProposalTemplate() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isComponentTypesCollapsed, setIsComponentTypesCollapsed] = useState(true); // Always collapsed for editing
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateBuilderRef = useRef<any>(null);

  // Fetch existing template data
  const { data: template, isLoading: templateLoading } = useQuery({
    queryKey: ['/api/proposals/templates', id],
    queryFn: async () => {
      const response = await fetch(`/api/proposals/templates/${id}`);
      if (!response.ok) throw new Error('Failed to fetch template');
      return response.json();
    },
    enabled: !!id
  });

  // Component type is fixed when editing (comes from template data)
  const selectedComponentType = template?.templateType || 'cover_page';

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      console.log('Updating template data:', templateData);
      
      // Sanitize the data to prevent payload issues
      const sanitizedData = {
        ...templateData,
        // Truncate very long text content to prevent payload issues
        gridSections: templateData.gridSections?.map((section: any) => ({
          ...section,
          content: section.content?.content ? 
            { ...section.content, content: section.content.content.substring(0, 10000) } : 
            section.content
        })) || []
      };
      
      const response = await fetch(`/api/proposals/templates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData)
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error('Server response:', response.status, errorData);
        throw new Error(`Failed to update template: ${response.status} - ${errorData}`);
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Template updated successfully",
        description: "Your proposal template has been saved with all changes.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/proposals/templates'] });
      navigate('/proposal-templates');
    },
    onError: (error) => {
      console.error('Template update error:', error);
      toast({
        title: "Error updating template",
        description: error.message || "Failed to save changes. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Component types for dropdown when collapsed
  const componentTypes = [
    { type: 'cover_page', label: 'Cover Page', icon: FileText, color: 'bg-blue-600' },
    { type: 'executive_summary', label: 'Executive Summary', icon: Target, color: 'bg-green-600' },
    { type: 'product_specification', label: 'Product Specification', icon: Settings, color: 'bg-purple-600' },
    { type: 'financial_quote', label: 'Financial Quote', icon: FileCheck, color: 'bg-yellow-600' },
    { type: 'special_conditions', label: 'Special Conditions', icon: FileText, color: 'bg-orange-600' },
    { type: 'conclusion_page', label: 'Conclusion Page', icon: Check, color: 'bg-teal-600' }
  ];

  const getCurrentComponentType = () => {
    return componentTypes.find(ct => ct.type === selectedComponentType) || componentTypes[0];
  };

  const handleSaveTemplate = () => {
    if (templateBuilderRef.current) {
      templateBuilderRef.current.handleSave();
    }
  };

  const handleTemplateCreate = (templateData: any) => {
    updateTemplateMutation.mutate(templateData);
  };

  const handlePreviewTemplate = () => {
    setIsPreviewOpen(true);
  };

  if (templateLoading) {
    return (
      <AppLayout title="Loading Template">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading template data...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!template) {
    return (
      <AppLayout title="Template Not Found">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Template Not Found</h1>
          <p className="text-gray-600 mb-6">The requested template could not be found.</p>
          <Button onClick={() => navigate('/proposal-templates')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
        </div>
      </AppLayout>
    );
  }

  const currentComponent = getCurrentComponentType();

  return (
    <AppLayout title={`Edit Template: ${template.name}`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate('/proposal-templates')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Templates
              </Button>
              <Badge variant="outline" className="ml-auto">
                Editing Template
              </Badge>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Edit Proposal Template</h1>
            <p className="text-gray-600 mt-1">
              Modify your <strong>{template.name}</strong> template with professional grid-based layouts
            </p>
          </div>
          
          <div className="flex items-center space-x-3 mt-4 lg:mt-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviewTemplate}
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Button>
            
            <Button 
              onClick={handleSaveTemplate}
              disabled={updateTemplateMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updateTemplateMutation.isPending ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {updateTemplateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>

        {/* Template Info Card */}
        <Card className="p-6">
          <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-lg ${currentComponent.color}`}>
              <currentComponent.icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {template?.name || 'Loading...'}
              </h2>
              <p className="text-sm text-gray-600">
                {currentComponent.label} • Editing template with professional grid layout
              </p>
            </div>
          </div>
        </Card>

        {/* Template Builder */}
        <Card className="p-0 overflow-hidden">
          <TemplateBuilder
            ref={templateBuilderRef}
            componentType={selectedComponentType}
            onTemplateCreate={handleTemplateCreate}
            editingTemplate={template}
            isComponentTypesCollapsed={isComponentTypesCollapsed}
            setIsComponentTypesCollapsed={setIsComponentTypesCollapsed}
            onComponentTypeChange={() => {}} // No-op since component type is fixed when editing
          />
        </Card>
      </div>

      {/* Template Preview Modal */}
      <TemplatePreview
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        templateName={template.name}
        componentType={selectedComponentType}
        industry={template.industry}
        pages={[
          {
            id: 1,
            title: template.name,
            gridSections: template.gridSections || [],
            settings: {
              margins: {
                top: template.pageSettings?.margins?.top || 'normal',
                left: template.pageSettings?.margins?.left || 'normal',
                right: template.pageSettings?.margins?.right || 'normal',
                bottom: template.pageSettings?.margins?.bottom || 'normal'
              },
              background: {
                type: template.pageSettings?.background?.type || 'solid',
                color: template.pageSettings?.background?.color || '#ffffff',
                opacity: template.pageSettings?.background?.opacity || 100
              },
              header: {
                enabled: template.sharedHeaderFooter?.header?.enabled || false,
                content: template.sharedHeaderFooter?.header?.content || '',
                textAlign: template.sharedHeaderFooter?.header?.textAlign || 'left',
                fontSize: template.sharedHeaderFooter?.header?.fontSize || 'medium',
                fontWeight: template.sharedHeaderFooter?.header?.fontWeight || 'normal',
                color: template.sharedHeaderFooter?.header?.color || '#374151'
              },
              footer: {
                enabled: template.sharedHeaderFooter?.footer?.enabled || false,
                content: template.sharedHeaderFooter?.footer?.content || '',
                textAlign: template.sharedHeaderFooter?.footer?.textAlign || 'left',
                fontSize: template.sharedHeaderFooter?.footer?.fontSize || 'medium',
                fontWeight: template.sharedHeaderFooter?.footer?.fontWeight || 'normal',
                color: template.sharedHeaderFooter?.footer?.color || '#374151'
              }
            }
          }
        ]}
        gridCols={template.gridConfiguration?.columns || 12}
        gridRows={template.gridConfiguration?.rows || 20}
        isMultiPage={false}
      />
    </AppLayout>
  );
}