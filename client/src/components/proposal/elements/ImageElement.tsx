import React from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Image, Upload, Move, Trash2, Maximize2 } from 'lucide-react';

interface ImageElementProps {
  element: any;
  onUpdate: (updates: any) => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

export function ImageElement({ element, onUpdate, onDelete, onDragStart }: ImageElementProps) {
  return (
    <div 
      className="w-full h-full relative bg-gray-50 border-0 rounded-none p-1 cursor-move group overflow-hidden"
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
        <div className="h-6 w-6 bg-green-500 rounded text-white flex items-center justify-center text-xs cursor-move">
          <Move className="h-3 w-3" />
        </div>
      </div>

      {/* Content */}
      {element.src ? (
        <div className="w-full h-full flex items-center justify-center">
          <img 
            src={element.src} 
            alt={element.alt || 'Image'}
            className="rounded"
            style={{
              width: `${element.width || 80}%`,
              height: `${element.height || 80}%`,
              objectFit: element.objectFit || 'cover',
              maxWidth: '100%',
              maxHeight: '100%'
            }}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-gray-400">
          <Image className="h-8 w-8 mb-2" />
          <span className="text-xs">No image selected</span>
        </div>
      )}
    </div>
  );
}

interface ImageElementPropertiesProps {
  element: any;
  onUpdate: (updates: any) => void;
}

export function ImageElementProperties({ element, onUpdate }: ImageElementPropertiesProps) {
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        onUpdate({ src: e.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Help Card */}
      <Card className="p-4 bg-green-50 border-green-200">
        <div className="flex items-start space-x-3">
          <Image className="h-5 w-5 text-green-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-green-800 mb-1">Image Element</h4>
            <p className="text-sm text-green-700">
              Upload and display images with size controls and positioning options. Supports common formats (JPG, PNG, GIF).
            </p>
          </div>
        </div>
      </Card>

      {/* Image Upload */}
      <div>
        <Label className="text-sm font-medium mb-2 block">Upload Image</Label>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            id="image-upload"
          />
          <label htmlFor="image-upload" className="cursor-pointer">
            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Click to upload image</p>
            <p className="text-xs text-gray-400 mt-1">JPG, PNG, GIF up to 10MB</p>
          </label>
        </div>
      </div>

      {/* Image URL */}
      <div>
        <Label htmlFor="image-src">Image URL (Alternative)</Label>
        <Input
          id="image-src"
          value={element.src || ''}
          onChange={(e) => onUpdate({ src: e.target.value })}
          placeholder="https://example.com/image.jpg"
          className="mt-3"
        />
      </div>

      {/* Alt Text */}
      <div>
        <Label htmlFor="image-alt">Alt Text</Label>
        <Input
          id="image-alt"
          value={element.alt || ''}
          onChange={(e) => onUpdate({ alt: e.target.value })}
          placeholder="Descriptive text for accessibility"
          className="mt-3"
        />
      </div>

      {/* Size Controls */}
      <div className="space-y-4">
        <h4 className="font-medium flex items-center">
          <Maximize2 className="h-4 w-4 mr-2" />
          Size & Display
        </h4>
        
        <div>
          <Label htmlFor="image-width">Width</Label>
          <div className="flex items-center space-x-3 mt-3">
            <Slider
              value={[element.width || 80]}
              onValueChange={([value]) => onUpdate({ width: value })}
              max={100}
              min={20}
              step={5}
              className="flex-1"
            />
            <span className="text-sm text-gray-500 w-8">{element.width || 80}%</span>
          </div>
          <div className="flex space-x-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdate({ width: 50 })}
              className="text-xs"
            >
              50%
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdate({ width: 80 })}
              className="text-xs"
            >
              80%
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdate({ width: 100 })}
              className="text-xs"
            >
              100%
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="image-height">Height</Label>
          <div className="flex items-center space-x-3 mt-3">
            <Slider
              value={[element.height || 80]}
              onValueChange={([value]) => onUpdate({ height: value })}
              max={100}
              min={20}
              step={5}
              className="flex-1"
            />
            <span className="text-sm text-gray-500 w-8">{element.height || 80}%</span>
          </div>
        </div>

        <div>
          <Label htmlFor="object-fit">Object Fit</Label>
          <Select
            value={element.objectFit || 'cover'}
            onValueChange={(value) => onUpdate({ objectFit: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cover">Cover</SelectItem>
              <SelectItem value="contain">Contain</SelectItem>
              <SelectItem value="fill">Fill</SelectItem>
              <SelectItem value="scale-down">Scale Down</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}