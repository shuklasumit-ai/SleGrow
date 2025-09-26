import React from 'react';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { DynamicFieldRenderer } from './DynamicFieldRenderer';

interface TemplateField {
  id: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'multiselect' | 'checkbox' | 'email' | 'phone';
  label: string;
  placeholder?: string;
  required: boolean;
  disabled?: boolean;
  defaultValue?: any;
  options?: string[];
  dataSource?: {
    type: 'manual' | 'master_data' | 'templates' | 'global_lists';
    config?: {
      entity?: string;
      templateType?: string;
      listId?: number;
      displayField?: string;
      valueField?: string;
      filters?: Record<string, any>;
    };
  };
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    format?: string;
  };
}

interface TemplateRow {
  id: string;
  columnLayout: 1 | 2 | 3 | 4;
  fields: TemplateField[];
}

interface TemplateSection {
  id: string;
  name: string;
  description?: string;
  hasTopSeparator: boolean;
  hasBottomSeparator: boolean;
  rows: TemplateRow[];
}

interface TemplateRendererProps {
  template: {
    name: string;
    description: string;
    sections: TemplateSection[];
  };
  data: Record<string, any>;
  onChange: (fieldId: string, value: any) => void;
  leadData?: any;
  mode?: 'edit' | 'preview';
  showSectionCards?: boolean;
}

export function TemplateRenderer({ 
  template, 
  data, 
  onChange, 
  leadData, 
  mode = 'edit',
  showSectionCards = true 
}: TemplateRendererProps) {
  console.log('🚀 TemplateRenderer called with:', { 
    templateName: template.name, 
    sectionsCount: template.sections.length,
    mode,
    showSectionCards
  });
  
  // Debug each section structure
  template.sections.forEach((section, sIndex) => {
    console.log(`🚀 Section ${sIndex}: "${section.name}", rows: ${section.rows?.length || 0}`);
    section.rows?.forEach((row, rIndex) => {
      console.log(`  🚀 Row ${rIndex}: columnLayout=${row.columnLayout}, fields=${row.fields?.length || 0}`);
      row.fields?.forEach((field, fIndex) => {
        // Field debugging removed - issue resolved
      });
    });
  });

  const renderSection = (section: TemplateSection) => {
    const sectionContent = (
      <>
        {section.hasTopSeparator && (
          <div className="mb-6">
            <Separator className="w-32" />
          </div>
        )}

        <div className="space-y-6">
          {section.rows.map((row, rowIndex) => (
            <div key={row.id}>
              {rowIndex > 0 && <div className="border-t border-gray-100 pt-4" />}

              <div className={`grid gap-4 ${
                row.columnLayout === 1 ? 'grid-cols-1' : 
                row.columnLayout === 2 ? 'grid-cols-1 md:grid-cols-2' :
                row.columnLayout === 3 ? 'grid-cols-1 md:grid-cols-3' :
                row.columnLayout === 4 ? 'grid-cols-1 md:grid-cols-4' :
                'grid-cols-1'
              }`}>
                {console.log(`🚀 Rendering row with columnLayout: ${row.columnLayout}, fields: ${row.fields?.length}, CSS: grid-cols-${row.columnLayout === 2 ? '1 md:grid-cols-2' : row.columnLayout}`)}
                {row.fields.map((field) => (
                  <div key={field.id} className="space-y-2">
                    <Label htmlFor={field.id} className="text-sm font-medium">
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </Label>
                    
                    {field.description && (
                      <p className="text-xs text-gray-500">{field.description}</p>
                    )}
                    
                    <DynamicFieldRenderer
                      field={{
                        ...field,
                        // Ensure type is properly set for DynamicFieldRenderer
                        type: field.type as any || 'text',
                        required: field.required || false,
                        placeholder: field.placeholder || '',
                        disabled: field.disabled || false
                      }}
                      value={data[field.id] || field.defaultValue || ''}
                      onChange={(value) => onChange(field.id, value)}
                      leadData={leadData}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {section.hasBottomSeparator && (
          <div className="mt-6">
            <Separator className="w-32" />
          </div>
        )}
      </>
    );

    if (showSectionCards) {
      return (
        <Card key={section.id}>
          <CardHeader>
            <CardTitle>{section.name}</CardTitle>
            {section.description && (
              <p className="text-sm text-gray-600">{section.description}</p>
            )}
          </CardHeader>
          <CardContent>
            {sectionContent}
          </CardContent>
        </Card>
      );
    } else {
      return (
        <div key={section.id} className="space-y-4">
          {section.name !== template.name && (
            <div className="border-b pb-2">
              <h4 className="font-medium text-gray-900">{section.name}</h4>
              {section.description && (
                <p className="text-sm text-gray-600">{section.description}</p>
              )}
            </div>
          )}
          {sectionContent}
        </div>
      );
    }
  };

  return (
    <div className="space-y-6">
      {template.description && mode === 'preview' && (
        <div className="p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">{template.description}</p>
        </div>
      )}

      {template.sections.map(renderSection)}

      {template.sections.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No sections configured yet
        </div>
      )}
    </div>
  );
}