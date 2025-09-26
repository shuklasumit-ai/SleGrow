/**
 * Template Fields Editor Component
 * Main component for editing template fields with drag-and-drop and dynamic data source configuration
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FieldConfiguration } from './FieldConfiguration';
import { DynamicFieldRenderer } from '@/components/form-fields/DynamicFieldRenderer';
import { Plus, Eye, EyeOff, Settings } from 'lucide-react';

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
  };
}

interface TemplateFieldsEditorProps {
  fields: TemplateField[];
  onFieldsChange: (fields: TemplateField[]) => void;
  className?: string;
}

const FIELD_TEMPLATES: Partial<TemplateField>[] = [
  { type: 'text', label: 'Text Field', required: false },
  { type: 'textarea', label: 'Text Area', required: false },
  { type: 'number', label: 'Number Field', required: false },
  { type: 'email', label: 'Email Field', required: false },
  { type: 'phone', label: 'Phone Field', required: false },
  { type: 'date', label: 'Date Field', required: false },
  { type: 'time', label: 'Time Field', required: false },
  { type: 'select', label: 'Dropdown', required: false, options: [] },
  { type: 'multiselect', label: 'Multi-Select', required: false, options: [] },
  { type: 'checkbox', label: 'Checkbox', required: false },
];

export function TemplateFieldsEditor({ fields, onFieldsChange, className = "" }: TemplateFieldsEditorProps) {
  const [previewMode, setPreviewMode] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, any>>({});

  const addField = (template: Partial<TemplateField>) => {
    const newField: TemplateField = {
      id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: template.type!,
      label: template.label!,
      placeholder: template.placeholder,
      required: template.required || false,
      disabled: template.disabled || false,
      defaultValue: template.defaultValue,
      options: template.options,
      validation: template.validation,
    };
    
    onFieldsChange([...fields, newField]);
  };

  const updateField = (fieldId: string, updatedField: TemplateField) => {
    const updatedFields = fields.map(field => 
      field.id === fieldId ? updatedField : field
    );
    onFieldsChange(updatedFields);
  };

  const deleteField = (fieldId: string) => {
    const updatedFields = fields.filter(field => field.id !== fieldId);
    onFieldsChange(updatedFields);
  };

  const moveField = (fromIndex: number, toIndex: number) => {
    const updatedFields = [...fields];
    const [movedField] = updatedFields.splice(fromIndex, 1);
    updatedFields.splice(toIndex, 0, movedField);
    onFieldsChange(updatedFields);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Template Fields</h3>
          <p className="text-sm text-muted-foreground">
            Configure the fields that will be displayed in this template
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {fields.length} field{fields.length !== 1 ? 's' : ''}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewMode(!previewMode)}
            className="flex items-center gap-2"
          >
            {previewMode ? (
              <>
                <EyeOff className="h-4 w-4" />
                Edit Mode
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                Preview
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Field Templates (Add New Field) */}
      {!previewMode && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add New Field
            </CardTitle>
            <CardDescription className="text-xs">
              Choose a field type to add to your template
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
              {FIELD_TEMPLATES.map((template, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => addField(template)}
                  className="h-auto p-3 flex flex-col items-center gap-1 hover:bg-primary/5"
                >
                  <span className="text-xs font-medium">{template.label}</span>
                  <span className="text-xs text-muted-foreground capitalize">
                    {template.type}
                  </span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Fields List */}
      {fields.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <div className="text-muted-foreground">
              <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">No fields configured yet</p>
              <p className="text-xs mt-1">Add fields above to get started</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {previewMode ? (
            // Preview Mode - Show fields as they will appear in forms
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Template Preview</CardTitle>
                <CardDescription className="text-xs">
                  This is how the template will appear to users
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {fields.map((field) => (
                  <div key={field.id} className="space-y-2">
                    <label className="text-sm font-medium">
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <DynamicFieldRenderer
                      field={field}
                      value={previewData[field.id] || field.defaultValue}
                      onChange={(value) => setPreviewData(prev => ({ ...prev, [field.id]: value }))}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            // Edit Mode - Show field configuration panels
            fields.map((field, index) => (
              <FieldConfiguration
                key={field.id}
                field={field}
                onFieldChange={(updatedField) => updateField(field.id, updatedField)}
                onDelete={() => deleteField(field.id)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}