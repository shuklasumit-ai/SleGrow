import React from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Database, Move, Trash2, Palette } from 'lucide-react';

interface FieldElementProps {
  element: any;
  onUpdate: (updates: any) => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

export function FieldElement({ element, onUpdate, onDelete, onDragStart }: FieldElementProps) {
  const getFieldDisplay = () => {
    const fieldName = element.fieldName || 'Select Field';
    const format = element.format || '';
    
    switch (element.fieldType) {
      case 'account_name':
        return 'Sample Company Inc.';
      case 'contact_name':
        return 'John Smith';
      case 'quote_total':
        return format ? '$15,750.00' : '15750.00';
      case 'current_date':
        return format || new Date().toLocaleDateString();
      case 'custom':
        return `{{${fieldName}}}`;
      default:
        return `{{${fieldName}}}`;
    }
  };

  return (
    <div 
      className="w-full h-full relative bg-purple-50 border-0 rounded-none p-1 cursor-move group"
      draggable
      onDragStart={onDragStart}
    >
      {/* Element Controls */}
      <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1 z-10">
        <Button
          size="sm"
          variant="outline"
          className="h-6 w-6 p-0 bg-white border-gray-300"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <Trash2 className="h-3 w-3 text-red-500" />
        </Button>
        <div className="h-6 w-6 bg-purple-500 rounded text-white flex items-center justify-center text-xs cursor-move">
          <Move className="h-3 w-3" />
        </div>
      </div>

      {/* Content */}
      <div 
        className="text-sm font-medium text-purple-700"
        style={{
          fontSize: `${element.fontSize || 14}px`,
          color: element.color || '#7c3aed',
          textAlign: element.alignment || 'left'
        }}
      >
        {getFieldDisplay()}
      </div>
      <div className="text-xs text-purple-500 mt-1">
        {element.fieldType || 'Dynamic Field'}
      </div>
    </div>
  );
}

interface FieldElementPropertiesProps {
  element: any;
  onUpdate: (updates: any) => void;
}

export function FieldElementProperties({ element, onUpdate }: FieldElementPropertiesProps) {
  const fieldTypes = [
    { value: 'account_name', label: 'Account Name' },
    { value: 'contact_name', label: 'Contact Name' },
    { value: 'contact_email', label: 'Contact Email' },
    { value: 'quote_total', label: 'Quote Total' },
    { value: 'quote_number', label: 'Quote Number' },
    { value: 'current_date', label: 'Current Date' },
    { value: 'custom', label: 'Custom Field' }
  ];

  return (
    <div className="space-y-6">
      {/* Help Card */}
      <Card className="p-4 bg-purple-50 border-purple-200">
        <div className="flex items-start space-x-3">
          <Database className="h-5 w-5 text-purple-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-purple-800 mb-1">Merge Field Element</h4>
            <p className="text-sm text-purple-700">
              Insert dynamic data that will be populated from CRM records. Choose from predefined fields or create custom ones.
            </p>
          </div>
        </div>
      </Card>

      {/* Field Configuration */}
      <div>
        <Label htmlFor="field-type">Field Type</Label>
        <Select
          value={element.fieldType || ''}
          onValueChange={(value) => onUpdate({ fieldType: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select field type" />
          </SelectTrigger>
          <SelectContent>
            {fieldTypes.map((field) => (
              <SelectItem key={field.value} value={field.value}>
                {field.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {element.fieldType === 'custom' && (
        <div>
          <Label htmlFor="field-name">Custom Field Name</Label>
          <Input
            id="field-name"
            value={element.fieldName || ''}
            onChange={(e) => onUpdate({ fieldName: e.target.value })}
            placeholder="Enter custom field name"
          />
        </div>
      )}

      {(element.fieldType === 'quote_total' || element.fieldType === 'current_date') && (
        <div>
          <Label htmlFor="field-format">Format</Label>
          <Input
            id="field-format"
            value={element.format || ''}
            onChange={(e) => onUpdate({ format: e.target.value })}
            placeholder={element.fieldType === 'quote_total' ? '$0,0.00' : 'MM/DD/YYYY'}
          />
          <p className="text-xs text-gray-500 mt-1">
            {element.fieldType === 'quote_total' 
              ? 'Currency format (e.g., $0,0.00)' 
              : 'Date format (e.g., MM/DD/YYYY)'}
          </p>
        </div>
      )}

      {/* Styling Options */}
      <div className="space-y-4">
        <h4 className="font-medium flex items-center">
          <Palette className="h-4 w-4 mr-2" />
          Styling
        </h4>
        
        <div>
          <Label htmlFor="font-size">Font Size</Label>
          <div className="flex items-center space-x-3 mt-3">
            <Slider
              value={[element.fontSize || 14]}
              onValueChange={([value]) => onUpdate({ fontSize: value })}
              max={24}
              min={8}
              step={1}
              className="flex-1"
            />
            <span className="text-sm text-gray-500 w-8">{element.fontSize || 14}px</span>
          </div>
        </div>

        <div>
          <Label htmlFor="text-color">Text Color</Label>
          <Input
            type="color"
            value={element.color || '#7c3aed'}
            onChange={(e) => onUpdate({ color: e.target.value })}
            className="w-full h-10 mt-3"
          />
        </div>

        <div>
          <Label htmlFor="alignment">Text Alignment</Label>
          <Select
            value={element.alignment || 'left'}
            onValueChange={(value) => onUpdate({ alignment: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
              <SelectItem value="justify">Justify</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}