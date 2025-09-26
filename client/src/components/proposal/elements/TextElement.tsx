import React from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Type, Palette, Move, Trash2, Database, Plus, Info } from 'lucide-react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

interface TextElementProps {
  element: any;
  onUpdate: (updates: any) => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

export function TextElement({ element, onUpdate, onDelete, onDragStart }: TextElementProps) {
  const quillModules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'align': [] }],
      ['clean']
    ],
  };

  return (
    <div 
      className="w-full h-full relative bg-white border-0 rounded-none p-1 cursor-move group"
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
        <div className="h-6 w-6 bg-blue-500 rounded text-white flex items-center justify-center text-xs cursor-move">
          <Move className="h-3 w-3" />
        </div>
      </div>

      {/* Content */}
      <div 
        className="text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: element.content || 'Click to edit text content...' }}
        style={{
          fontSize: `${element.fontSize || 14}px`,
          color: element.color || '#000000',
          textAlign: element.alignment || 'left'
        }}
      />
    </div>
  );
}

interface TextElementPropertiesProps {
  element: any;
  onUpdate: (updates: any) => void;
}

export function TextElementProperties({ element, onUpdate }: TextElementPropertiesProps) {
  // Available merge fields
  const mergeFields = [
    { name: 'client_name', label: 'client_name', description: 'Client company name' },
    { name: 'client_contact', label: 'client_contact', description: 'Primary contact person' },
    { name: 'company_name', label: 'company_name', description: 'Your company name' },
    { name: 'proposal_date', label: 'proposal_date', description: 'Current date' },
    { name: 'project_name', label: 'project_name', description: 'Project title' },
    { name: 'total_amount', label: 'total_amount', description: 'Total proposal amount' },
    { name: 'page_number', label: 'page_number', description: 'Current page number' },
    { name: 'user_name', label: 'user_name', description: 'Current user name' },
    { name: 'user_email', label: 'user_email', description: 'Current user email' },
    { name: 'user_phone', label: 'user_phone', description: 'Current user phone' }
  ];

  // Function to insert merge field into content
  const insertMergeField = (fieldName: string) => {
    const mergeFieldHtml = `<span class="merge-field" style="background-color: #fefce8; border: 1px dashed #facc15; padding: 2px 4px; border-radius: 3px; font-family: monospace;">{{${fieldName}}}</span>`;
    const currentContent = element.content || '';
    const newContent = currentContent + ' ' + mergeFieldHtml;
    onUpdate({ content: newContent });
  };
  return (
    <div className="space-y-6">
      {/* Help Card */}
      <Card className="p-4 bg-blue-50 border-blue-200">
        <div className="flex items-start space-x-3">
          <Type className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-800 mb-1">Text Element</h4>
            <p className="text-sm text-blue-700">
              Add formatted text content with rich text editor. Supports headings, bold, italic, lists, and alignment.
            </p>
          </div>
        </div>
      </Card>

      {/* Content Editor */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="text-sm font-medium">Content</Label>
          <div className="flex items-center gap-2">
            <Select
              value=""
              onValueChange={(fieldName) => {
                if (fieldName) {
                  insertMergeField(fieldName);
                }
              }}
            >
              <SelectTrigger className="w-48 h-8">
                <SelectValue placeholder="Insert merge field..." />
              </SelectTrigger>
              <SelectContent>
                {mergeFields.map((field) => (
                  <SelectItem key={field.name} value={field.name}>
                    <div className="flex flex-col">
                      <span className="font-medium text-xs">{`{{${field.label}}}`}</span>
                      <span className="text-xs text-gray-500">{field.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Help Message */}
        <div className="p-2 bg-blue-50 rounded-lg border border-blue-200 mb-3">
          <div className="flex items-start space-x-2">
            <Info className="h-3 w-3 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-blue-800">
              <span className="font-medium">Tip:</span> Select a merge field from the dropdown above to insert dynamic data like {'{{client_name}}'} that will be replaced with real information when generating proposals.
            </div>
          </div>
        </div>
        
        <div className="border rounded-lg overflow-hidden">
          <ReactQuill
            value={element.content || ''}
            onChange={(content) => onUpdate({ content })}
            modules={{
              toolbar: [
                [{ 'header': [1, 2, 3, false] }],
                ['bold', 'italic', 'underline'],
                [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                [{ 'align': [] }],
                ['clean']
              ],
            }}
            style={{ minHeight: '120px' }}
          />
        </div>
      </div>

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
            value={element.color || '#000000'}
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
            <SelectTrigger className="mt-3">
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

        {/* Display Options */}
        <div className="flex items-center space-x-2">
          <Checkbox
            id="showBorder"
            checked={element.showBorder || false}
            onCheckedChange={(checked) => onUpdate({ showBorder: checked })}
          />
          <Label htmlFor="showBorder" className="text-sm">Show element border</Label>
        </div>
      </div>

    </div>
  );
}