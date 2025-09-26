import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { FileText, Target, Settings, Power, Star } from 'lucide-react';
import { ActionManager } from './ActionManager';
import { ActivityTemplateBuilder } from './ActivityTemplateBuilder';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { ActivityTemplate } from '../../../../shared/schema';

interface TemplateBuilderProps {
  template: ActivityTemplate;
  onTemplateChange?: (template: ActivityTemplate) => void;
}

export function TemplateBuilder({ template, onTemplateChange }: TemplateBuilderProps) {
  const [activeTab, setActiveTab] = useState('form-fields');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Extract field count for badge display
  const getFieldCount = () => {
    if (!template.templateData) return 0;
    
    if (template.templateData.fields) {
      return template.templateData.fields.length;
    }
    
    if (template.templateData.sections) {
      let count = 0;
      template.templateData.sections.forEach((section: any) => {
        section.rows?.forEach((row: any) => {
          count += row.fields?.length || 0;
        });
      });
      return count;
    }
    
    return 0;
  };

  // Toggle template active status
  const toggleStatusMutation = useMutation({
    mutationFn: () => apiRequest(`/api/activity-templates/${template.id}/toggle-status`, {
      method: 'PATCH'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['api/activity-templates']);
      toast({
        title: template.isActive ? 'Template Deactivated' : 'Template Activated',
        description: `${template.name} has been ${template.isActive ? 'deactivated' : 'activated'} successfully.`
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to toggle template status',
        variant: 'destructive'
      });
    }
  });

  // Toggle default status
  const toggleDefaultMutation = useMutation({
    mutationFn: () => apiRequest(`/api/activity-templates/${template.id}/toggle-default`, {
      method: 'PATCH'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['api/activity-templates']);
      toast({
        title: template.isDefault ? 'Default Status Removed' : 'Set as Default Template',
        description: `${template.name} ${template.isDefault ? 'is no longer the default' : 'is now the default template'} for this activity type.`
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to toggle default status',
        variant: 'destructive'
      });
    }
  });

  return (
    <div className="w-full">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="form-fields" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Form Fields
            <Badge variant="secondary">
              {getFieldCount()}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="actions" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Actions & Points
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="form-fields" className="mt-6">
          <ActivityTemplateBuilder 
            templateId={template.id.toString()} 
            mode="edit" 
          />
        </TabsContent>

        <TabsContent value="actions" className="mt-6">
          <ActionManager templateId={template.id} />
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-brand-blue" />
                Template Settings
              </CardTitle>
              <p className="text-gray-600 text-sm">
                Configure template behavior and requirements
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Basic Information</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Template Name</label>
                      <div className="text-sm text-gray-900 p-2 bg-gray-50 rounded border">
                        {template.name}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Activity Type</label>
                      <div className="text-sm text-gray-900 p-2 bg-gray-50 rounded border">
                        {(template as any).activityType?.name || 'N/A'}
                      </div>
                    </div>
                  </div>
                  
                  {template.description && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Description</label>
                      <div className="text-sm text-gray-900 p-2 bg-gray-50 rounded border">
                        {template.description}
                      </div>
                    </div>
                  )}
                </div>

                {/* Template Controls */}
                <div className="space-y-4 border-t pt-6">
                  <h3 className="text-lg font-medium">Template Controls</h3>
                  
                  {/* Active Status Control */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Power className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">Template Status</div>
                        <div className="text-sm text-gray-600">
                          {template.isActive ? 'Template is currently active and available for use' : 'Template is inactive and hidden from users'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={template.isActive ? "default" : "secondary"}>
                        {template.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      <Button
                        variant={template.isActive ? "destructive" : "default"}
                        size="sm"
                        onClick={() => toggleStatusMutation.mutate()}
                        disabled={toggleStatusMutation.isPending}
                      >
                        {template.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>

                  {/* Default Template Control */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-yellow-100 rounded-lg">
                        <Star className="h-5 w-5 text-yellow-600" />
                      </div>
                      <div>
                        <div className="font-medium">Default Template</div>
                        <div className="text-sm text-gray-600">
                          {template.isDefault 
                            ? 'This is the default template used for new activities of this type'
                            : 'Set as default to automatically use this template for new activities'
                          }
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={template.isDefault ? "default" : "outline"}>
                        {template.isDefault ? 'Default' : 'Not Default'}
                      </Badge>
                      <Button
                        variant={template.isDefault ? "outline" : "default"}
                        size="sm"
                        onClick={() => toggleDefaultMutation.mutate()}
                        disabled={toggleDefaultMutation.isPending}
                      >
                        {template.isDefault ? 'Remove Default' : 'Set as Default'}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Information Box */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="text-sm text-blue-800">
                    <strong>Note:</strong> Only one template per activity type can be set as default. 
                    Setting this template as default will automatically remove the default status from other templates of this activity type.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}