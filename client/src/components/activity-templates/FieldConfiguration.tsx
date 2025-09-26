/**
 * Field Configuration Component for Activity Templates
 * Allows users to configure field properties including dynamic data sources
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DataSourceSelector } from '@/components/form-fields/DataSourceSelector';
import { type DataSourceConfig } from '@/hooks/useDynamicOptions';
import { 
  Settings, 
  Plus, 
  Trash2, 
  Database, 
  List,
  FileText,
  Edit3
} from 'lucide-react';

interface TemplateField {
  id: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'multiselect' | 'checkbox' | 'email' | 'phone';
  label: string;
  placeholder?: string;
  required: boolean;
  disabled?: boolean;
  defaultValue?: any;
  options?: string[];
  dataSource?: DataSourceConfig;
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
  };
}

interface FieldConfigurationProps {
  field: TemplateField;
  onFieldChange: (field: TemplateField) => void;
  onDelete: () => void;
}

const FIELD_TYPES = [
  { value: 'text', label: 'Text Input' },
  { value: 'textarea', label: 'Text Area' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'date', label: 'Date' },
  { value: 'time', label: 'Time' },
  { value: 'select', label: 'Dropdown' },
  { value: 'multiselect', label: 'Multi-Select' },
  { value: 'checkbox', label: 'Checkbox' },
];

export function FieldConfiguration({ field, onFieldChange, onDelete }: FieldConfigurationProps) {
  const [isDataSourceOpen, setIsDataSourceOpen] = useState(false);
  const [manualOptions, setManualOptions] = useState<string[]>(field.options || []);
  const [newOption, setNewOption] = useState('');

  const updateField = (updates: Partial<TemplateField>) => {
    onFieldChange({ ...field, ...updates });
  };

  const addManualOption = () => {
    if (newOption.trim() && !manualOptions.includes(newOption.trim())) {
      const updatedOptions = [...manualOptions, newOption.trim()];
      setManualOptions(updatedOptions);
      updateField({ options: updatedOptions });
      setNewOption('');
    }
  };

  const removeManualOption = (option: string) => {
    const updatedOptions = manualOptions.filter(o => o !== option);
    setManualOptions(updatedOptions);
    updateField({ options: updatedOptions });
  };

  const handleDataSourceChange = (dataSource: DataSourceConfig | null) => {
    if (dataSource?.type === 'manual' || !dataSource) {
      updateField({ dataSource: null });
    } else {
      updateField({ dataSource, options: undefined });
    }
  };

  const isSelectField = field.type === 'select' || field.type === 'multiselect';
  const hasDataSource = field.dataSource && field.dataSource.type !== 'manual';

  return (
    <Card className="relative">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm">{field.label || 'Untitled Field'}</CardTitle>
            <Badge variant="outline" className="text-xs">
              {FIELD_TYPES.find(t => t.value === field.type)?.label || field.type}
            </Badge>
            {hasDataSource && (
              <Badge variant="secondary" className="text-xs flex items-center gap-1">
                <Database className="h-3 w-3" />
                Dynamic
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
        <CardDescription className="text-xs">
          Configure field properties and data source
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Basic Field Properties */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label className="text-xs font-medium">Field Type</Label>
            <Select
              value={field.type}
              onValueChange={(value: any) => updateField({ type: value })}
            >
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FIELD_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium">Label</Label>
            <Input
              value={field.label}
              onChange={(e) => updateField({ label: e.target.value })}
              placeholder="Field label"
              className="h-8 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs font-medium">Placeholder Text</Label>
          <Input
            value={field.placeholder || ''}
            onChange={(e) => updateField({ placeholder: e.target.value })}
            placeholder="Enter placeholder text"
            className="h-8 text-sm"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs font-medium">Default Value</Label>
          <Input
            value={field.defaultValue || ''}
            onChange={(e) => updateField({ defaultValue: e.target.value })}
            placeholder="Default value"
            className="h-8 text-sm"
          />
        </div>

        {/* Field Flags */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                checked={field.required}
                onCheckedChange={(checked) => updateField({ required: checked })}
                id={`required-${field.id}`}
              />
              <Label htmlFor={`required-${field.id}`} className="text-xs">Required</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={field.disabled || false}
                onCheckedChange={(checked) => updateField({ disabled: checked })}
                id={`disabled-${field.id}`}
              />
              <Label htmlFor={`disabled-${field.id}`} className="text-xs">Disabled</Label>
            </div>
          </div>
        </div>

        {/* Options Configuration for Select Fields */}
        {isSelectField && (
          <>
            <Separator />
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Options Configuration</Label>
                <Dialog open={isDataSourceOpen} onOpenChange={setIsDataSourceOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      <Settings className="h-3 w-3 mr-1" />
                      Data Source
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Configure Data Source</DialogTitle>
                      <DialogDescription>
                        Choose how options should be populated for this field
                      </DialogDescription>
                    </DialogHeader>
                    <DataSourceSelector
                      dataSource={field.dataSource}
                      onChange={handleDataSourceChange}
                    />
                    <div className="flex justify-end">
                      <Button onClick={() => setIsDataSourceOpen(false)}>
                        Done
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Manual Options (when no data source is configured) */}
              {!hasDataSource && (
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Manual Options</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newOption}
                      onChange={(e) => setNewOption(e.target.value)}
                      placeholder="Enter option"
                      className="h-8 text-sm flex-1"
                      onKeyPress={(e) => e.key === 'Enter' && addManualOption()}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={addManualOption}
                      className="h-8 px-3"
                      disabled={!newOption.trim()}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  {manualOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {manualOptions.map((option, index) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="text-xs flex items-center gap-1"
                        >
                          {option}
                          <button
                            type="button"
                            onClick={() => removeManualOption(option)}
                            className="ml-1 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Data Source Summary */}
              {hasDataSource && (
                <div className="bg-blue-50 p-3 rounded-md">
                  <div className="flex items-center gap-2 text-sm text-blue-800">
                    <Database className="h-4 w-4" />
                    <span className="font-medium">
                      Dynamic data from: {field.dataSource?.type.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-blue-600 mt-1">
                    Options will be loaded automatically at runtime
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}