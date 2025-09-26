import React, { useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Eye, Grid3X3, FileText, Target, Settings, FileCheck, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AppLayout } from '@/components/layout/AppLayout';
import TemplateBuilder from '@/components/proposal/TemplateBuilder';
import TemplatePreview from '@/components/proposal/TemplatePreview';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function CreateProposalTemplate() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const preselectedType = searchParams.get('type') || 'cover_page';
  const [selectedComponentType, setSelectedComponentType] = useState(preselectedType);
  const [isComponentTypesCollapsed, setIsComponentTypesCollapsed] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateBuilderRef = useRef<any>(null);

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      console.log('Sending template data:', templateData);
      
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
      
      const response = await fetch('/api/proposals/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData)
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error('Server response:', response.status, errorData);
        throw new Error(`Failed to create template: ${response.status} - ${errorData}`);
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Template created successfully",
        description: "Your proposal template has been saved and is ready to use.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/proposals/templates'] });
      navigate('/proposal-templates');
    },
    onError: (error) => {
      console.error('Template creation error:', error);
      toast({
        title: "Error creating template",
        description: error.message || "Failed to save the template. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Component types for dropdown when collapsed
  const componentTypes = [
    {
      id: 'cover_page',
      name: 'Cover Page',
      description: 'Professional cover pages with branding and client information',
      icon: <FileText className="h-4 w-4" />,
      color: 'bg-blue-100 text-blue-600'
    },
    {
      id: 'executive_summary',
      name: 'Executive Summary',
      description: 'Compelling summaries with key proposal highlights',
      icon: <Target className="h-4 w-4" />,
      color: 'bg-green-100 text-green-600'
    },
    {
      id: 'product_specification',
      name: 'Product Specification',
      description: 'Detailed product and service specifications',
      icon: <Settings className="h-4 w-4" />,
      color: 'bg-purple-100 text-purple-600'
    },
    {
      id: 'special_conditions',
      name: 'Special Conditions',
      description: 'Terms, conditions, and legal requirements',
      icon: <FileCheck className="h-4 w-4" />,
      color: 'bg-orange-100 text-orange-600'
    },
    {
      id: 'conclusion_page',
      name: 'Conclusion Page',
      description: 'Call-to-action and next steps',
      icon: <Check className="h-4 w-4" />,
      color: 'bg-teal-100 text-teal-600'
    }
  ];

  return (
    <AppLayout title="Create Proposal Template">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" onClick={() => navigate('/proposal-templates')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Create Proposal Template</h1>
              <p className="text-gray-600">Build professional template components with advanced grid layouts</p>
            </div>
          </div>
          <div className="flex space-x-3">
            {/* Component Types Dropdown - shown when collapsed */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Grid3X3 className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-80">
                <div className="p-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Component Types</span>
                  </div>
                  {componentTypes.map((type) => (
                    <DropdownMenuItem key={type.id} className="p-0">
                      <div 
                        className={`w-full p-2 rounded-lg cursor-pointer ${selectedComponentType === type.id ? 'bg-blue-50' : ''}`}
                        onClick={() => setSelectedComponentType(type.id)}
                      >
                        <div className="flex items-center space-x-2">
                          <div className={`p-1 rounded ${type.color}`}>
                            {type.icon}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-sm">{type.name}</div>
                            {selectedComponentType === type.id && (
                              <Badge variant="secondary" className="mt-1">
                                Selected
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Button variant="outline" onClick={() => setIsPreviewOpen(true)}>
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Button>
            <Button
              onClick={() => {
                if (templateBuilderRef.current?.saveTemplate) {
                  templateBuilderRef.current.saveTemplate();
                }
              }}
              disabled={createTemplateMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              {createTemplateMutation.isPending ? 'Saving...' : 'Save Template'}
            </Button>
          </div>
        </div>

        {/* Template Builder - Full Width */}
        <div>
          <TemplateBuilder
            ref={templateBuilderRef}
            componentType={selectedComponentType}
            onTemplateCreate={(templateData) => createTemplateMutation.mutate(templateData)}
            isComponentTypesCollapsed={isComponentTypesCollapsed}
            setIsComponentTypesCollapsed={setIsComponentTypesCollapsed}
            onComponentTypeChange={setSelectedComponentType}
          />
        </div>

        {/* Template Preview Modal */}
        <TemplatePreview
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          templateName={templateBuilderRef.current?.getTemplateName?.() || 'Untitled Template'}
          componentType={selectedComponentType}
          industry={templateBuilderRef.current?.getIndustry?.() || 'general'}
          pages={templateBuilderRef.current?.getPages?.() || []}
          gridCols={templateBuilderRef.current?.getGridCols?.() || 2}
          gridRows={templateBuilderRef.current?.getGridRows?.() || 16}
          isMultiPage={templateBuilderRef.current?.getIsMultiPage?.() || false}
        />
      </div>
    </AppLayout>
  );
}