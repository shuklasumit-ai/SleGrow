import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Activity, Eye } from 'lucide-react';
import { TemplateBuilder } from '@/components/activity-templates/TemplateBuilder';
import { apiRequest } from '@/lib/queryClient';
import type { ActivityTemplate } from '../../../shared/schema';

interface TemplateWithType extends ActivityTemplate {
  activityType: {
    id: number;
    name: string;
    color: string;
    icon: string;
  };
}

export function EditActivityTemplate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const templateId = parseInt(id || '0');

  const { data: template, isLoading, error } = useQuery<TemplateWithType>({
    queryKey: [`/api/activity-templates/${templateId}`],
    queryFn: () => apiRequest(`/api/activity-templates/${templateId}`),
    enabled: !isNaN(templateId) && templateId > 0
  });

  if (isNaN(templateId) || templateId <= 0) {
    return (
      <AppLayout title="Edit Activity Template">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="text-red-500 text-lg">Invalid template ID</div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/activity-templates')}
              className="mt-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Templates
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (isLoading) {
    return (
      <AppLayout title="Edit Activity Template">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">Loading template...</div>
        </div>
      </AppLayout>
    );
  }

  if (error || !template) {
    return (
      <AppLayout title="Edit Activity Template">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="text-red-500 text-lg">Template not found</div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/activity-templates')}
              className="mt-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Templates
            </Button>
          </div>
        </div>
      </AppLayout>
    );  
  }

  return (
    <AppLayout title={`Edit Template: ${template.name}`}>
      <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate('/activity-templates')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
          
          <div>
            <div className="flex items-center gap-3">
              <Activity className="h-6 w-6 text-brand-blue" />
              <h1 className="text-2xl font-bold text-gray-900">
                Edit Template: {template.name}
              </h1>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Badge 
                variant="outline" 
                style={{ 
                  backgroundColor: template.activityType.color + '10',
                  borderColor: template.activityType.color,
                  color: template.activityType.color 
                }}
              >
                {template.activityType.name}
              </Badge>
              {template.isDefault && (
                <Badge variant="default" className="bg-green-100 text-green-700">
                  Default Template
                </Badge>
              )}
              <Badge variant={template.isActive ? "default" : "secondary"}>
                {template.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </Button>
        </div>
      </div>

      {/* Template Information */}
      {template.description && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-gray-600">
              {template.description}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Template Builder */}
      <TemplateBuilder template={template} />
      </div>
    </AppLayout>
  );
}