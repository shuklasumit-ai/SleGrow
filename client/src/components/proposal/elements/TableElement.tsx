import React from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, Plus, Minus, Move, Trash2, Grid3X3, Type } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

interface TableElementProps {
  element: any;
  onUpdate: (updates: any) => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

export function TableElement({ element, onUpdate, onDelete, onDragStart }: TableElementProps) {
  const rows = element.rows || 3;
  const cols = element.cols || 3;
  const hasHeader = element.hasHeader || false;
  
  // Ensure data array matches current rows/cols dimensions
  const data = React.useMemo(() => {
    const currentData = element.data || [];
    return Array.from({ length: rows }, (_, rowIndex) =>
      Array.from({ length: cols }, (_, colIndex) => 
        currentData[rowIndex]?.[colIndex] || (hasHeader && rowIndex === 0 ? `Header ${colIndex + 1}` : `Cell ${rowIndex + 1},${colIndex + 1}`)
      )
    );
  }, [element.data, rows, cols, hasHeader]);

  return (
    <div 
      className="w-full h-full relative bg-white border-0 rounded-none p-1 cursor-move group overflow-auto"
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
        <div className="h-6 w-6 bg-orange-500 rounded text-white flex items-center justify-center text-xs cursor-move">
          <Move className="h-3 w-3" />
        </div>
      </div>

      {/* Table Content */}
      <table className="w-full border-collapse text-sm">
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: cols }).map((_, colIndex) => {
                const isHeaderRow = hasHeader && rowIndex === 0;
                const cellContent = data[rowIndex]?.[colIndex] || '';
                
                return isHeaderRow ? (
                  <th
                    key={colIndex}
                    className="border border-gray-300 p-2 bg-gray-100 font-medium"
                    style={{
                      backgroundColor: element.headerBgColor || '#f3f4f6',
                      color: element.headerTextColor || '#374151',
                      fontSize: `${element.fontSize || 12}px`,
                      textAlign: element.textAlign || 'left'
                    }}
                  >
                    {cellContent || `Header ${colIndex + 1}`}
                  </th>
                ) : (
                  <td
                    key={colIndex}
                    className="border border-gray-300 p-2"
                    style={{
                      backgroundColor: element.cellBgColor || '#ffffff',
                      color: element.cellTextColor || '#374151',
                      fontSize: `${element.fontSize || 12}px`,
                      textAlign: element.textAlign || 'left'
                    }}
                  >
                    {cellContent || `Cell ${rowIndex + 1},${colIndex + 1}`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface TableElementPropertiesProps {
  element: any;
  onUpdate: (updates: any) => void;
}

export function TableElementProperties({ element, onUpdate }: TableElementPropertiesProps) {
  const rows = element.rows || 3;
  const cols = element.cols || 3;
  const data = element.data || Array.from({ length: rows }, () => Array(cols).fill(''));

  const updateTableSize = (newRows: number, newCols: number) => {
    const currentData = element.data || [];
    const newData = Array.from({ length: newRows }, (_, rowIndex) =>
      Array.from({ length: newCols }, (_, colIndex) => {
        const existingContent = currentData[rowIndex]?.[colIndex];
        if (existingContent) return existingContent;
        
        // Default content for new cells
        if (element.hasHeader && rowIndex === 0) {
          return `Header ${colIndex + 1}`;
        }
        return `Cell ${rowIndex + 1},${colIndex + 1}`;
      })
    );
    
    onUpdate({ 
      rows: newRows, 
      cols: newCols, 
      data: newData 
    });
  };

  const updateCellContent = (rowIndex: number, colIndex: number, content: string) => {
    const currentData = element.data || [];
    const newData = Array.from({ length: rows }, (_, rIdx) =>
      Array.from({ length: cols }, (_, cIdx) => {
        if (rIdx === rowIndex && cIdx === colIndex) {
          return content;
        }
        return currentData[rIdx]?.[cIdx] || '';
      })
    );
    onUpdate({ data: newData });
  };

  return (
    <div className="space-y-6">
      {/* Help Card */}
      <Card className="p-4 bg-orange-50 border-orange-200">
        <div className="flex items-start space-x-3">
          <Table className="h-5 w-5 text-orange-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-orange-800 mb-1">Table Element</h4>
            <p className="text-sm text-orange-700">
              Create structured data tables with customizable rows, columns, headers, and styling. Perfect for pricing tables and data presentation.
            </p>
          </div>
        </div>
      </Card>

      {/* Table Structure */}
      <div className="space-y-4">
        <h4 className="font-medium flex items-center">
          <Grid3X3 className="h-4 w-4 mr-2" />
          Table Structure
        </h4>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="table-rows">Rows</Label>
            <div className="flex items-center space-x-2 mt-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateTableSize(Math.max(1, rows - 1), cols)}
                disabled={rows <= 1}
              >
                <Minus className="h-3 w-3" />
              </Button>
              <Input
                id="table-rows"
                type="number"
                min="1"
                max="20"
                value={rows}
                onChange={(e) => updateTableSize(parseInt(e.target.value) || 1, cols)}
                className="text-center"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateTableSize(rows + 1, cols)}
                disabled={rows >= 20}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
          
          <div>
            <Label htmlFor="table-cols">Columns</Label>
            <div className="flex items-center space-x-2 mt-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateTableSize(rows, Math.max(1, cols - 1))}
                disabled={cols <= 1}
              >
                <Minus className="h-3 w-3" />
              </Button>
              <Input
                id="table-cols"
                type="number"
                min="1"
                max="10"
                value={cols}
                onChange={(e) => updateTableSize(rows, parseInt(e.target.value) || 1)}
                className="text-center"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateTableSize(rows, cols + 1)}
                disabled={cols >= 10}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="has-header"
            checked={element.hasHeader || false}
            onCheckedChange={(checked) => onUpdate({ hasHeader: checked })}
          />
          <Label htmlFor="has-header">First row as header</Label>
        </div>
      </div>

      {/* Content Editor */}
      <div>
        <h4 className="font-medium mb-3">Table Content</h4>
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full border-collapse">
            <tbody>
              {Array.from({ length: rows }).map((_, rowIndex) => (
                <tr key={rowIndex}>
                  {Array.from({ length: cols }).map((_, colIndex) => {
                    const isHeaderRow = element.hasHeader && rowIndex === 0;
                    
                    return (
                      <td key={colIndex} className="border border-gray-200 p-0">
                        <Input
                          value={data[rowIndex]?.[colIndex] || ''}
                          onChange={(e) => updateCellContent(rowIndex, colIndex, e.target.value)}
                          placeholder={isHeaderRow ? `Header ${colIndex + 1}` : `Cell ${rowIndex + 1},${colIndex + 1}`}
                          className={`border-0 rounded-none ${isHeaderRow ? 'bg-gray-100 font-medium' : ''}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Font Controls for Table Content */}
      <div className="space-y-4">
        <h4 className="font-medium flex items-center">
          <Type className="h-4 w-4 mr-2" />
          Table Content Styling
        </h4>
        
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="font-size">Font Size</Label>
            <div className="flex items-center space-x-3 mt-3">
              <Slider
                value={[element.fontSize || 12]}
                onValueChange={([value]) => onUpdate({ fontSize: value })}
                max={18}
                min={8}
                step={1}
                className="flex-1"
              />
              <span className="text-sm text-gray-500 w-8">{element.fontSize || 12}px</span>
            </div>
          </div>
          
          <div>
            <Label htmlFor="text-align">Text Alignment</Label>
            <Select
              value={element.textAlign || 'left'}
              onValueChange={(value) => onUpdate({ textAlign: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Left</SelectItem>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="right">Right</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {element.hasHeader && (
          <div className="space-y-3">
            <h5 className="text-sm font-medium text-gray-700">Header Style</h5>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="header-bg-color">Background</Label>
                <Input
                  type="color"
                  value={element.headerBgColor || '#f3f4f6'}
                  onChange={(e) => onUpdate({ headerBgColor: e.target.value })}
                  className="w-full h-8"
                />
              </div>
              <div>
                <Label htmlFor="header-text-color">Text</Label>
                <Input
                  type="color"
                  value={element.headerTextColor || '#374151'}
                  onChange={(e) => onUpdate({ headerTextColor: e.target.value })}
                  className="w-full h-8"
                />
              </div>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h5 className="text-sm font-medium text-gray-700">Cell Style</h5>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cell-bg-color">Background</Label>
              <Input
                type="color"
                value={element.cellBgColor || '#ffffff'}
                onChange={(e) => onUpdate({ cellBgColor: e.target.value })}
                className="w-full h-8"
              />
            </div>
            <div>
              <Label htmlFor="cell-text-color">Text</Label>
              <Input
                type="color"
                value={element.cellTextColor || '#374151'}
                onChange={(e) => onUpdate({ cellTextColor: e.target.value })}
                className="w-full h-8"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}