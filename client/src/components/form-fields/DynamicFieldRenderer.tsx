/**
 * Dynamic Field Renderer with Data Source Support
 * Handles rendering of select/multiselect fields with dynamic options from various data sources
 */

import React, { useEffect, useState, useCallback } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertCircle } from 'lucide-react';
import { useDynamicOptions, type DataSourceConfig, type OptionItem } from '@/hooks/useDynamicOptions';

interface TemplateField {
  id: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'multiselect' | 'checkbox' | 'email' | 'phone';
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[]; // For manual options
  dataSource?: DataSourceConfig;
  defaultValue?: any;
  disabled?: boolean;
}

interface DynamicFieldRendererProps {
  field: TemplateField;
  value: any;
  onChange: (value: any) => void;
  className?: string;
}

export function DynamicFieldRenderer({ field, value, onChange, className = "" }: DynamicFieldRendererProps) {
  // Field debugging removed - issue resolved
  
  const [resolvedOptions, setResolvedOptions] = useState<OptionItem[]>([]);
  
  // Fetch dynamic options if needed
  const { 
    data: dynamicOptionsData, 
    isLoading: isDynamicLoading, 
    error: dynamicError 
  } = useDynamicOptions(
    field.dataSource || null, 
    (field.type === 'select' || field.type === 'multiselect') && field.dataSource?.type !== 'manual'
  );

  // Resolve options based on field configuration
  useEffect(() => {
    if (field.type !== 'select' && field.type !== 'multiselect') {
      return;
    }

    if (!field.dataSource || field.dataSource.type === 'manual') {
      // Use manual options
      const manualOptions = (field.options || []).map(option => ({
        value: option,
        label: option
      }));
      setResolvedOptions(manualOptions);
    } else if (dynamicOptionsData?.options) {
      // Use dynamic options
      setResolvedOptions(dynamicOptionsData.options);
    }
  }, [field.type, field.dataSource, field.options, dynamicOptionsData]);

  // Debug logging
  useEffect(() => {
    if (field.type === 'select' || field.type === 'multiselect') {
      console.log('Field configuration:', {
        fieldId: field.id,
        fieldLabel: field.label,
        dataSource: field.dataSource,
        options: field.options,
        resolvedOptions: resolvedOptions,
        isDynamicLoading,
        dynamicError
      });
    }
  }, [field, resolvedOptions, isDynamicLoading, dynamicError]);

  // Render non-select fields
  if (field.type !== 'select' && field.type !== 'multiselect') {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'phone':
        return (
          <Input
            type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            className={className}
          />
        );

      case 'number':
        return (
          <Input
            type="number"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            className={className}
          />
        );

      case 'textarea':
        return (
          <Textarea
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            rows={3}
            className={className}
          />
        );

      case 'date':
        return (
          <Input
            type="date"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={field.disabled}
            className={className}
          />
        );

      case 'time':
        return (
          <Input
            type="time"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={field.disabled}
            className={className}
          />
        );

      case 'checkbox':
        return (
          <div className={`flex items-center space-x-2 ${className}`}>
            <Checkbox
              checked={!!value}
              onCheckedChange={(checked) => onChange(checked)}
              disabled={field.disabled}
            />
            <span className="text-sm">{field.placeholder || field.label}</span>
          </div>
        );

      default:
        return null;
    }
  }

  // Handle select/multiselect fields
  if (isDynamicLoading) {
    return (
      <div className={`flex items-center space-x-2 p-2 border rounded-md ${className}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Loading options...</span>
      </div>
    );
  }

  if (dynamicError) {
    return (
      <div className={`flex items-center space-x-2 p-2 border border-red-200 rounded-md bg-red-50 ${className}`}>
        <AlertCircle className="h-4 w-4 text-red-500" />
        <span className="text-sm text-red-600">Failed to load options</span>
      </div>
    );
  }

  // Render select field
  if (field.type === 'select') {
    return (
      <Select
        value={value || field.defaultValue || ''}
        onValueChange={onChange}
        disabled={field.disabled}
      >
        <SelectTrigger className={className}>
          <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
        </SelectTrigger>
        <SelectContent>
          {resolvedOptions.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  // Render multiselect field
  if (field.type === 'multiselect') {
    const selectedValues = Array.isArray(value) ? value : [];
    
    return (
      <div className={`space-y-2 ${className}`}>
        {resolvedOptions.map((option) => (
          <div key={option.value} className="flex items-center space-x-2">
            <Checkbox
              checked={selectedValues.includes(String(option.value))}
              onCheckedChange={(checked) => {
                if (checked) {
                  onChange([...selectedValues, String(option.value)]);
                } else {
                  onChange(selectedValues.filter((val: string) => val !== String(option.value)));
                }
              }}
              disabled={field.disabled}
            />
            <span className="text-sm">{option.label}</span>
            {option.metadata && (
              <Badge variant="outline" className="text-xs">
                {Object.entries(option.metadata).slice(0, 1).map(([key, val]) => 
                  `${key}: ${val}`
                ).join(', ')}
              </Badge>
            )}
          </div>
        ))}
        {resolvedOptions.length === 0 && (
          <div className="text-sm text-muted-foreground p-2">
            No options available
          </div>
        )}
      </div>
    );
  }

  return null;
}