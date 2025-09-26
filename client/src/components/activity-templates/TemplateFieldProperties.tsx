import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Save, X, Database, Settings } from 'lucide-react';
import { DataSourceSelector } from '@/components/form-fields/DataSourceSelector';
import { type DataSourceConfig } from '@/hooks/useDynamicOptions';

interface TemplateField {
  id: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'multiselect' | 'checkbox' | 'email' | 'phone';
  label: string;
  placeholder?: string;
  required: boolean;
  disabled: boolean;
  defaultValue?: any;
  options?: string[];
  dataSource?: DataSourceConfig;
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    format?: string;
  };
}

interface TemplateFieldPropertiesProps {
  field: TemplateField;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (field: Partial<TemplateField>) => void;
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
  { value: 'multiselect', label: 'Multi-select' },
  { value: 'checkbox', label: 'Checkbox' }
];

const EMAIL_FORMATS = [
  { value: '', label: 'Any valid email' },
  { value: 'business', label: 'Business email only' },
  { value: 'personal', label: 'Personal email only' }
];

const PHONE_FORMATS = [
  { value: '', label: 'Any format' },
  { value: 'international', label: 'International (+1234567890)' },
  { value: 'us', label: 'US format ((123) 456-7890)' },
  { value: 'digits', label: 'Digits only (1234567890)' }
];

export function TemplateFieldProperties({ field, open, onOpenChange, onSave }: TemplateFieldPropertiesProps) {
  const [editedField, setEditedField] = useState<TemplateField>(field);

  useEffect(() => {
    setEditedField(field);
  }, [field]);

  const updateField = (updates: Partial<TemplateField>) => {
    setEditedField(prev => ({ ...prev, ...updates }));
  };

  const updateValidation = (updates: Partial<TemplateField['validation']>) => {
    setEditedField(prev => ({
      ...prev,
      validation: { ...prev.validation, ...updates }
    }));
  };

  const handleSave = () => {
    onSave(editedField);
  };

  const handleOptionsChange = (value: string) => {
    // Store the raw input value to maintain user typing experience
    setEditedField(prev => ({ ...prev, rawOptionsInput: value }));
    // Also update the parsed options
    const options = value.split(',').map(opt => opt.trim()).filter(opt => opt);
    updateField({ options });
  };

  const getValidationFields = () => {
    switch (editedField.type) {
      case 'text':
      case 'textarea':
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Min Length</Label>
                <Input
                  type="number"
                  value={editedField.validation?.minLength || ''}
                  onChange={(e) => updateValidation({ minLength: e.target.value ? parseInt(e.target.value) : undefined })}
                  placeholder="No minimum"
                />
              </div>
              <div className="space-y-2">
                <Label>Max Length</Label>
                <Input
                  type="number"
                  value={editedField.validation?.maxLength || ''}
                  onChange={(e) => updateValidation({ maxLength: e.target.value ? parseInt(e.target.value) : undefined })}
                  placeholder="No maximum"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Pattern (Regex)</Label>
              <Input
                value={editedField.validation?.pattern || ''}
                onChange={(e) => updateValidation({ pattern: e.target.value })}
                placeholder="e.g., ^[A-Z][a-z]+$"
              />
              <p className="text-xs text-gray-500">Regular expression for custom validation</p>
            </div>
          </>
        );
      
      case 'number':
        return (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Min Value</Label>
              <Input
                type="number"
                value={editedField.validation?.min || ''}
                onChange={(e) => updateValidation({ min: e.target.value ? parseFloat(e.target.value) : undefined })}
                placeholder="No minimum"
              />
            </div>
            <div className="space-y-2">
              <Label>Max Value</Label>
              <Input
                type="number"
                value={editedField.validation?.max || ''}
                onChange={(e) => updateValidation({ max: e.target.value ? parseFloat(e.target.value) : undefined })}
                placeholder="No maximum"
              />
            </div>
          </div>
        );
      
      case 'email':
        return (
          <div className="space-y-2">
            <Label>Email Format</Label>
            <Select
              value={editedField.validation?.format || ''}
              onValueChange={(value) => updateValidation({ format: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EMAIL_FORMATS.map((format) => (
                  <SelectItem key={format.value} value={format.value}>
                    {format.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      
      case 'phone':
        return (
          <div className="space-y-2">
            <Label>Phone Format</Label>
            <Select
              value={editedField.validation?.format || ''}
              onValueChange={(value) => updateValidation({ format: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PHONE_FORMATS.map((format) => (
                  <SelectItem key={format.value} value={format.value}>
                    {format.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      
      default:
        return (
          <p className="text-sm text-gray-500">No validation options available for this field type.</p>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Field Properties</DialogTitle>
          <DialogDescription>
            Configure field settings, validation, and behavior
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="options">Options</TabsTrigger>
            <TabsTrigger value="validation">Validation</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Basic Properties</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Field Type</Label>
                  <Select
                    value={editedField.type}
                    onValueChange={(value) => updateField({ type: value as TemplateField['type'] })}
                  >
                    <SelectTrigger>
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
                  <Label>Field Label</Label>
                  <Input
                    value={editedField.label}
                    onChange={(e) => updateField({ label: e.target.value })}
                    placeholder="Enter field label"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Placeholder Text</Label>
                  <Input
                    value={editedField.placeholder || ''}
                    onChange={(e) => updateField({ placeholder: e.target.value })}
                    placeholder="Enter placeholder text"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Default Value</Label>
                  {editedField.type === 'checkbox' ? (
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={editedField.defaultValue || false}
                        onCheckedChange={(checked) => updateField({ defaultValue: checked })}
                      />
                      <Label>Default checked</Label>
                    </div>
                  ) : editedField.type === 'textarea' ? (
                    <Textarea
                      value={editedField.defaultValue || ''}
                      onChange={(e) => updateField({ defaultValue: e.target.value })}
                      placeholder="Enter default value"
                      rows={3}
                    />
                  ) : (
                    <Input
                      value={editedField.defaultValue || ''}
                      onChange={(e) => updateField({ defaultValue: e.target.value })}
                      placeholder="Enter default value"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={editedField.required}
                      onCheckedChange={(checked) => updateField({ required: checked })}
                    />
                    <Label>Required field</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={editedField.disabled}
                      onCheckedChange={(checked) => updateField({ disabled: checked })}
                    />
                    <Label>Disabled field</Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="options" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Field Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(editedField.type === 'select' || editedField.type === 'multiselect') ? (
                  <>
                    {/* Data Source Configuration */}
                    <DataSourceSelector
                      dataSource={editedField.dataSource || null}
                      onChange={(dataSource) => {
                        if (dataSource?.type === 'manual' || !dataSource) {
                          updateField({ dataSource: null });
                        } else {
                          updateField({ dataSource, options: undefined });
                        }
                      }}
                    />

                    {/* Manual Options (only shown when no dynamic data source) */}
                    {(!editedField.dataSource || editedField.dataSource.type === 'manual') && (
                      <>
                        <div className="space-y-2">
                          <Label>Options (comma-separated)</Label>
                          <Textarea
                            value={(editedField as any).rawOptionsInput || editedField.options?.join(', ') || ''}
                            onChange={(e) => handleOptionsChange(e.target.value)}
                            placeholder="Option 1, Option 2, Option 3"
                            rows={4}
                          />
                          <p className="text-xs text-gray-500">
                            Enter each option separated by commas. Current input: "{editedField.options?.join(', ') || ''}"
                          </p>
                        </div>

                        {editedField.options && editedField.options.length > 0 && (
                          <div className="space-y-2">
                            <Label>Preview ({editedField.options.length} options)</Label>
                            <div className="flex flex-wrap gap-1">
                              {editedField.options.map((option, index) => (
                                <Badge key={index} variant="outline">
                                  {option}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Dynamic Data Source Info */}
                    {editedField.dataSource && editedField.dataSource.type !== 'manual' && (
                      <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
                        <div className="flex items-center gap-2 text-sm text-blue-800">
                          <Database className="h-4 w-4" />
                          <span className="font-medium">
                            Dynamic Data Source: {editedField.dataSource.type.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-xs text-blue-600 mt-1">
                          Options will be loaded automatically from {editedField.dataSource.type === 'master_data' ? 'system data' : 
                            editedField.dataSource.type === 'templates' ? 'existing templates' : 'global lists'} at runtime.
                        </div>
                        {editedField.dataSource.config && (
                          <div className="text-xs text-blue-600 mt-2">
                            <strong>Configuration:</strong>
                            {editedField.dataSource.config.entity && ` Entity: ${editedField.dataSource.config.entity}`}
                            {editedField.dataSource.config.templateType && ` Template Type: ${editedField.dataSource.config.templateType}`}
                            {editedField.dataSource.config.listId && ` List ID: ${editedField.dataSource.config.listId}`}
                            {editedField.dataSource.config.displayField && ` Display: ${editedField.dataSource.config.displayField}`}
                            {editedField.dataSource.config.valueField && ` Value: ${editedField.dataSource.config.valueField}`}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500">
                    Options are only available for dropdown and multi-select fields.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="validation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Validation Rules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {getValidationFields()}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Save Properties
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}