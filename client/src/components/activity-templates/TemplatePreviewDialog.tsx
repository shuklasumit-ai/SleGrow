import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Clock, Mail, Phone, Calendar, Hash, Type, List, CheckSquare } from 'lucide-react';
import { DynamicFieldRenderer } from '@/components/form-fields/DynamicFieldRenderer';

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
  columnLayout: 1 | 2;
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

interface TemplatePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: {
    name: string;
    description: string;
    sections: TemplateSection[];
  };
}

const SAMPLE_DATA = {
  text: 'Sample text value',
  textarea: 'This is a sample multi-line text content that demonstrates how the textarea field will appear with actual data.',
  number: '42',
  email: 'john.doe@example.com',
  phone: '+1 (555) 123-4567',
  date: '2025-01-15',
  time: '14:30',
  select: 'Option 2',
  multiselect: ['Option 1', 'Option 3'],
  checkbox: true
};

const getFieldIcon = (type: string) => {
  switch (type) {
    case 'email': return <Mail className="h-4 w-4" />;
    case 'phone': return <Phone className="h-4 w-4" />;
    case 'date': return <Calendar className="h-4 w-4" />;
    case 'time': return <Clock className="h-4 w-4" />;
    case 'number': return <Hash className="h-4 w-4" />;
    case 'select': case 'multiselect': return <List className="h-4 w-4" />;
    case 'checkbox': return <CheckSquare className="h-4 w-4" />;
    default: return <Type className="h-4 w-4" />;
  }
};

export function TemplatePreviewDialog({ open, onOpenChange, template }: TemplatePreviewDialogProps) {
  const [previewData, setPreviewData] = useState<Record<string, any>>({});
  const renderField = (field: TemplateField) => {
    const sampleValue = field.defaultValue || SAMPLE_DATA[field.type];
    
    return (
      <div key={field.id} className="space-y-2">
        <Label className="flex items-center gap-2">
          {field.label}
          {field.required && <span className="text-red-500">*</span>}
          {field.disabled && <Badge variant="secondary" className="text-xs ml-2">Disabled</Badge>}
        </Label>
        
        {field.type === 'text' && (
          <Input
            value={sampleValue}
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly
          />
        )}
        
        {field.type === 'textarea' && (
          <Textarea
            value={sampleValue}
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly
            rows={3}
          />
        )}
        
        {field.type === 'number' && (
          <Input
            type="number"
            value={sampleValue}
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly
          />
        )}
        
        {field.type === 'email' && (
          <Input
            type="email"
            value={sampleValue}
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly
          />
        )}
        
        {field.type === 'phone' && (
          <Input
            type="tel"
            value={sampleValue}
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly
          />
        )}
        
        {field.type === 'date' && (
          <Input
            type="date"
            value={sampleValue}
            disabled={field.disabled}
            readOnly
          />
        )}
        
        {field.type === 'time' && (
          <Input
            type="time"
            value={sampleValue}
            disabled={field.disabled}
            readOnly
          />
        )}
        
        {field.type === 'select' && (
          <Select value={sampleValue} disabled={field.disabled}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option, index) => (
                <SelectItem key={index} value={option}>
                  {option}
                </SelectItem>
              )) || [
                <SelectItem key="1" value="Option 1">Option 1</SelectItem>,
                <SelectItem key="2" value="Option 2">Option 2</SelectItem>,
                <SelectItem key="3" value="Option 3">Option 3</SelectItem>
              ]}
            </SelectContent>
          </Select>
        )}
        
        {field.type === 'multiselect' && (
          <div className="space-y-2">
            {(field.options || ['Option 1', 'Option 2', 'Option 3']).map((option, index) => (
              <div key={index} className="flex items-center space-x-2">
                <Checkbox 
                  id={`${field.id}-${index}`}
                  checked={Array.isArray(sampleValue) && sampleValue.includes(option)}
                  disabled={field.disabled}
                />
                <Label htmlFor={`${field.id}-${index}`}>{option}</Label>
              </div>
            ))}
          </div>
        )}
        
        {field.type === 'checkbox' && (
          <div className="flex items-center space-x-2">
            <Checkbox 
              id={field.id}
              checked={sampleValue}
              disabled={field.disabled}
            />
            <Label htmlFor={field.id}>
              {field.placeholder || 'Check this option'}
            </Label>
          </div>
        )}
        
        {/* Show validation info */}
        {field.validation && Object.keys(field.validation).length > 0 && (
          <div className="text-xs text-gray-500">
            {field.validation.min && <span>Min: {field.validation.min} </span>}
            {field.validation.max && <span>Max: {field.validation.max} </span>}
            {field.validation.minLength && <span>Min length: {field.validation.minLength} </span>}
            {field.validation.maxLength && <span>Max length: {field.validation.maxLength} </span>}
            {field.validation.pattern && <span>Pattern: {field.validation.pattern} </span>}
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{template.name} - Preview</DialogTitle>
          <DialogDescription>
            Preview how this template will appear with sample data
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {template.description && (
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">{template.description}</p>
            </div>
          )}

          {template.sections.map((section) => (
            <Card key={section.id}>
              <CardHeader>
                <CardTitle>
                  {section.name}
                </CardTitle>
                {section.description && (
                  <p className="text-sm text-gray-600">{section.description}</p>
                )}
              </CardHeader>
              
              <CardContent>
                {section.hasTopSeparator && (
                  <div className="mb-6">
                    <Separator className="w-32" />
                  </div>
                )}

                <div className="space-y-6">
                  {section.rows.map((row, rowIndex) => (
                    <div key={row.id}>
                      {rowIndex > 0 && <div className="border-t border-gray-100 pt-4" />}

                      <div className={`grid gap-4 ${row.columnLayout === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {row.fields.map((field) => (
                          <div key={field.id} className="space-y-2">
                            <Label htmlFor={field.id} className="text-sm font-medium">
                              {field.label}
                              {field.required && <span className="text-red-500 ml-1">*</span>}
                            </Label>
                            
                            <DynamicFieldRenderer
                              field={field}
                              value={previewData[field.id] || field.defaultValue}
                              onChange={(value) => setPreviewData(prev => ({ ...prev, [field.id]: value }))}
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
              </CardContent>
            </Card>
          ))}

          {template.sections.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No sections configured yet
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button onClick={() => onOpenChange(false)}>
            Close Preview
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}