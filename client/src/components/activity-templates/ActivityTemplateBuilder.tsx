import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Plus, Trash2, Eye, Save, GripVertical, Settings, Move } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { TemplateFieldProperties } from './TemplateFieldProperties';

interface ActivityType {
  id: number;
  name: string;
  color: string;
  icon: string;
}

interface TemplateField {
  id: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'multiselect' | 'checkbox' | 'email' | 'phone';
  label: string;
  placeholder?: string;
  required: boolean;
  disabled: boolean;
  defaultValue?: any;
  options?: string[];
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

interface ActivityTemplateBuilderProps {
  templateId?: string;
  mode: 'create' | 'edit';
}

export function ActivityTemplateBuilder({ templateId, mode }: ActivityTemplateBuilderProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [activityTypeId, setActivityTypeId] = useState<number | null>(null);
  const [isDefault, setIsDefault] = useState(false);
  const [sections, setSections] = useState<TemplateSection[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [editingField, setEditingField] = useState<{ sectionId: string; field: TemplateField } | null>(null);
  const [draggedField, setDraggedField] = useState<{ sectionId: string; fieldId: string } | null>(null);

  // Fetch template data for edit mode
  const { data: template, isLoading: templateLoading } = useQuery({
    queryKey: [`/api/activity-templates/${templateId}`],
    enabled: mode === 'edit' && !!templateId
  }) as { data: any, isLoading: boolean };

  // Fetch activity types
  const { data: activityTypes = [] } = useQuery<ActivityType[]>({
    queryKey: ['/api/activity-types']
  });

  // Load template data when fetched (edit mode)
  useEffect(() => {
    if (mode === 'edit' && template) {
      console.log('Loading template data:', template);
      setName(template.name || '');
      setDescription(template.description || '');
      setActivityTypeId(template.activityTypeId || null);
      setIsDefault(template.isDefault || false);
      
      // Parse sections from template structure - handle both new section format and legacy field format
      const templateData = template.templateData;
      console.log('Template data sections:', templateData);
      if (templateData?.sections && Array.isArray(templateData.sections)) {
        console.log('Loading sections:', templateData.sections);
        setSections(templateData.sections);
      } else if (templateData?.fields && Array.isArray(templateData.fields)) {
        // Convert fields to sections format for the builder
        console.log('Converting fields to sections format:', templateData.fields.length, 'fields');
        const fieldsPerRow = 2; // 2 fields per row for better layout
        const rows: TemplateRow[] = [];
        
        for (let i = 0; i < templateData.fields.length; i += fieldsPerRow) {
          const rowFields = templateData.fields.slice(i, i + fieldsPerRow);
          rows.push({
            id: `row-${Math.floor(i / fieldsPerRow) + 1}`,
            columnLayout: rowFields.length as 1 | 2,
            fields: rowFields
          });
        }

        const legacySection: TemplateSection = {
          id: 'main-section',
          name: 'Email Template Fields',
          description: 'Comprehensive email activity tracking fields',
          hasTopSeparator: false,
          hasBottomSeparator: false,
          rows
        };
        setSections([legacySection]);
      } else {
        console.log('No valid template data found, setting empty sections');
        setSections([]);
      }
    }
  }, [template, mode]);

  // Create/Update mutations
  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/activity-templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: (createdTemplate: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/activity-templates'] });
      toast({
        title: "Template created",
        description: "Activity template has been successfully created. You can now add actions and points."
      });
      // Redirect to edit page to add actions
      navigate(`/activity-templates/${createdTemplate.id}/edit`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create activity template. Please try again.",
        variant: "destructive"
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      return apiRequest(`/api/activity-templates/${templateId}`, {
        method: 'PUT',
        body: JSON.stringify(templateData),
        headers: { 'Content-Type': 'application/json' }
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Template updated successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-templates'] });
      navigate('/activity-templates');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update template",
        variant: "destructive"
      });
    }
  });

  const addSection = () => {
    const newSection: TemplateSection = {
      id: Date.now().toString(),
      name: `Section ${sections.length + 1}`,
      description: '',
      hasTopSeparator: false,
      hasBottomSeparator: false,
      rows: []
    };
    setSections([...sections, newSection]);
  };

  const addRowToSection = (sectionId: string, columnLayout: 1 | 2 = 1) => {
    const newRow: TemplateRow = {
      id: Date.now().toString(),
      columnLayout,
      fields: []
    };

    setSections(sections.map(s => 
      s.id === sectionId 
        ? { ...s, rows: [...s.rows, newRow] }
        : s
    ));
  };

  const addFieldToRow = (sectionId: string, rowId: string) => {
    const newField: TemplateField = {
      id: Date.now().toString(),
      type: 'text',
      label: 'New Field',
      placeholder: '',
      required: false,
      disabled: false,
      defaultValue: '',
      validation: {}
    };

    setSections(sections.map(s => 
      s.id === sectionId 
        ? { 
            ...s, 
            rows: s.rows.map(r => 
              r.id === rowId 
                ? { ...r, fields: [...r.fields, newField] }
                : r
            ) 
          }
        : s
    ));
  };

  const removeSection = (sectionId: string) => {
    setSections(sections.filter(s => s.id !== sectionId));
  };

  const removeRow = (sectionId: string, rowId: string) => {
    setSections(sections.map(s => 
      s.id === sectionId 
        ? { ...s, rows: s.rows.filter(r => r.id !== rowId) }
        : s
    ));
  };

  const removeField = (sectionId: string, rowId: string, fieldId: string) => {
    setSections(sections.map(s => 
      s.id === sectionId 
        ? { 
            ...s, 
            rows: s.rows.map(r => 
              r.id === rowId 
                ? { ...r, fields: r.fields.filter(f => f.id !== fieldId) }
                : r
            ) 
          }
        : s
    ));
  };

  const updateSection = (sectionId: string, updates: Partial<TemplateSection>) => {
    setSections(sections.map(s => 
      s.id === sectionId ? { ...s, ...updates } : s
    ));
  };

  const updateField = (sectionId: string, rowId: string, fieldId: string, updates: Partial<TemplateField>) => {
    setSections(sections.map(s => 
      s.id === sectionId 
        ? { 
            ...s, 
            rows: s.rows.map(r => 
              r.id === rowId 
                ? { 
                    ...r, 
                    fields: r.fields.map(f => 
                      f.id === fieldId ? { ...f, ...updates } : f
                    ) 
                  }
                : r
            ) 
          }
        : s
    ));
  };

  const updateRow = (sectionId: string, rowId: string, updates: Partial<TemplateRow>) => {
    setSections(sections.map(s => 
      s.id === sectionId 
        ? { ...s, rows: s.rows.map(r => r.id === rowId ? { ...r, ...updates } : r) }
        : s
    ));
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast({
        title: "Validation Error",
        description: "Template name is required",
        variant: "destructive"
      });
      return;
    }

    if (!activityTypeId) {
      toast({
        title: "Validation Error",
        description: "Please select an activity type",
        variant: "destructive"
      });
      return;
    }

    // Convert sections to fields format for database compatibility
    const fields = sections.flatMap(section => 
      section.rows.flatMap(row => 
        row.fields.map(field => {
          // Preserve all field properties including any additional ones like showWhen, dependsOn, etc.
          const { id, type, label, placeholder, required, disabled, defaultValue, options, dataSource, validation, ...otherProps } = field;
          return {
            id,
            type,
            label,
            placeholder,
            required: required || false,
            disabled: disabled || false,
            defaultValue,
            options,
            dataSource, // Preserve dataSource configuration
            validation,
            ...otherProps // Preserve any other properties like showWhen, dependsOn, rows, description, etc.
          };
        })
      )
    );

    const templateData = {
      name: name.trim(),
      description: description.trim(),
      activityTypeId,
      isDefault,
      isActive: true,
      templateData: {
        fields,
        sections // Keep sections for backward compatibility and layout
      }
    };

    if (mode === 'create') {
      createMutation.mutate(templateData);
    } else {
      updateMutation.mutate(templateData);
    }
  };

  const handlePreview = () => {
    setShowPreview(true);
  };

  if (mode === 'edit' && templateLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading template...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/activity-templates')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Templates
          </Button>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {mode === 'create' ? 'Create Activity Template' : 'Edit Activity Template'}
            </h1>
            <p className="text-sm text-gray-600">
              {mode === 'create' 
                ? 'Design your activity template structure and fields'
                : 'Modify your activity template structure and fields'
              }
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handlePreview} className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Preview
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={createMutation.isPending || updateMutation.isPending}
            className="flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            {mode === 'create' ? 'Save Template' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Action Management Notice - Only show in create mode */}
      {mode === 'create' && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Plus className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-blue-900">Action Management Coming Next</h3>
                <p className="text-sm text-blue-800 mt-1">
                  After creating your template, you'll be able to add specific actions with points, set requirements, and configure the complete activity workflow. This helps create structured activity execution with proper scoring.
                </p>
                <div className="flex items-center gap-4 mt-2 text-xs text-blue-700">
                  <span>✓ Form Fields (Configure here)</span>
                  <span>→ Actions & Points (Next step)</span>
                  <span>→ Template Settings</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Template Information */}
      <Card>
        <CardHeader>
          <CardTitle>Template Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Template Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter template name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activityType">Activity Type</Label>
              <Select
                value={activityTypeId?.toString() || ''}
                onValueChange={(value) => setActivityTypeId(Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select activity type" />
                </SelectTrigger>
                <SelectContent>
                  {activityTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id.toString()}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter template description"
              rows={3}
            />
          </div>
          {mode === 'create' && (
            <div className="flex items-center space-x-2">
              <Switch
                id="isDefault"
                checked={isDefault}
                onCheckedChange={setIsDefault}
              />
              <Label htmlFor="isDefault">Set as default template</Label>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Template Structure */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Template Structure</CardTitle>
          <Button onClick={addSection} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Section
          </Button>
        </CardHeader>
        <CardContent>
          {sections.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
              <div className="flex items-center justify-center w-12 h-12 mx-auto bg-gray-100 rounded-lg mb-4">
                <Plus className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No sections yet</h3>
              <p className="text-gray-600">Add your first section to start building the template structure</p>
            </div>
          ) : (
            <div className="space-y-6">
              {sections.map((section, sectionIndex) => (
                <div key={section.id} className="border rounded-lg p-4 space-y-4">
                  {/* Section Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1 space-y-2">
                      <Input
                        value={section.name}
                        onChange={(e) => updateSection(section.id, { name: e.target.value })}
                        placeholder="Section name"
                        className="font-medium"
                      />
                      <Input
                        value={section.description || ''}
                        onChange={(e) => updateSection(section.id, { description: e.target.value })}
                        placeholder="Section description (optional)"
                        className="text-sm"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSection(section.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Section Controls */}
                  <div className="flex items-center gap-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={section.hasTopSeparator}
                        onCheckedChange={(checked) => updateSection(section.id, { hasTopSeparator: checked })}
                      />
                      <Label className="text-sm">Top separator</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={section.hasBottomSeparator}
                        onCheckedChange={(checked) => updateSection(section.id, { hasBottomSeparator: checked })}
                      />
                      <Label className="text-sm">Bottom separator</Label>
                    </div>
                  </div>

                  {/* Rows */}
                  <div className="space-y-3">
                    {section.rows.map((row, rowIndex) => (
                      <div key={row.id} className="bg-gray-50 rounded-lg p-3 space-y-3">
                        {/* Row Header */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">Row {rowIndex + 1}</Badge>
                            <Select
                              value={row.columnLayout.toString()}
                              onValueChange={(value) => updateRow(section.id, row.id, { columnLayout: Number(value) as 1 | 2 })}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">1 Column</SelectItem>
                                <SelectItem value="2">2 Columns</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => addFieldToRow(section.id, row.id)}
                              className="flex items-center gap-1 text-xs"
                            >
                              <Plus className="h-3 w-3" />
                              Add Field
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeRow(section.id, row.id)}
                              className="flex items-center gap-1 text-xs text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete Row
                            </Button>
                          </div>
                        </div>

                        {/* Fields Grid */}
                        <div className={`grid gap-3 ${row.columnLayout === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                          {row.fields.map((field) => (
                            <div key={field.id} className="bg-white rounded border p-3 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <GripVertical className="h-4 w-4 text-gray-400" />
                                  <Badge variant="secondary" className="text-xs">
                                    {FIELD_TYPES.find(t => t.value === field.type)?.label}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingField({ sectionId: section.id, field })}
                                    className="h-6 w-6 p-0"
                                  >
                                    <Settings className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeField(section.id, row.id, field.id)}
                                    className="h-6 w-6 p-0 text-red-600 hover:text-red-800"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                              <div>
                                <p className="font-medium text-sm">{field.label}</p>
                                <p className="text-xs text-gray-600">{field.placeholder || 'No placeholder'}</p>
                                {field.required && (
                                  <Badge variant="destructive" className="text-xs mt-1">Required</Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    {/* Add Row Buttons */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addRowToSection(section.id, 1)}
                        className="flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        Add 1-Column Row
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addRowToSection(section.id, 2)}
                        className="flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        Add 2-Column Row
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Field Properties Dialog */}
      {editingField && (
        <TemplateFieldProperties
          field={editingField.field}
          open={!!editingField}
          onOpenChange={() => setEditingField(null)}
          onSave={(updatedField: Partial<TemplateField>) => {
            const { sectionId } = editingField;
            // Find the row containing this field
            const section = sections.find(s => s.id === sectionId);
            if (section) {
              section.rows.forEach(row => {
                const fieldIndex = row.fields.findIndex(f => f.id === updatedField.id);
                if (fieldIndex !== -1 && updatedField.id) {
                  updateField(sectionId, row.id, updatedField.id, updatedField);
                }
              });
            }
            setEditingField(null);
          }}
        />
      )}

      {/* Preview Dialog */}
      {showPreview && (
        <TemplatePreviewDialog
          open={showPreview}
          onOpenChange={setShowPreview}
          template={{
            name,
            description,
            sections: (() => {
              console.log('🔍 DEBUG: ActivityTemplateBuilder.tsx Preview - Sections:', sections.length, 'sections');
              sections.forEach((section, i) => {
                console.log(`🔍 DEBUG: Section ${i + 1}: ${section.name} with ${section.rows.length} rows`);
                section.rows.forEach((row, j) => {
                  console.log(`🔍 DEBUG: Row ${j + 1}: ${row.fields.length} fields, columnLayout: ${row.columnLayout}`);
                });
              });
              return sections;
            })()
          }}
        />
      )}
    </div>
  );
}