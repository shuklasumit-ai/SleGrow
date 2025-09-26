/**
 * Data Source Selector Component
 * Used in template builder to configure data sources for select/multiselect fields
 */

import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Database, Settings, List, FileText } from 'lucide-react';
import { 
  useMasterDataEntities, 
  useTemplateTypes, 
  useGlobalListsForOptions,
  type DataSourceConfig 
} from '@/hooks/useDynamicOptions';

interface DataSourceSelectorProps {
  dataSource: DataSourceConfig | null;
  onChange: (dataSource: DataSourceConfig | null) => void;
  disabled?: boolean;
}

const DATA_SOURCE_TYPES = [
  { value: 'manual', label: 'Manual Entry', icon: Settings, description: 'Enter options manually' },
  { value: 'master_data', label: 'Master Data', icon: Database, description: 'Use system master data' },
  { value: 'templates', label: 'Templates', icon: FileText, description: 'Use existing templates' },
  { value: 'global_lists', label: 'Global Lists', icon: List, description: 'Use global lists' }
];

export function DataSourceSelector({ dataSource, onChange, disabled = false }: DataSourceSelectorProps) {
  const { data: masterDataEntities } = useMasterDataEntities();
  const { data: templateTypes } = useTemplateTypes();
  const { data: globalLists } = useGlobalListsForOptions();

  const handleTypeChange = (type: string) => {
    if (type === 'manual') {
      onChange(null);
    } else {
      onChange({
        type: type as any,
        config: {}
      });
    }
  };

  const handleConfigChange = (key: string, value: any) => {
    if (!dataSource) return;
    
    onChange({
      ...dataSource,
      config: {
        ...dataSource.config,
        [key]: value
      }
    });
  };

  const currentType = dataSource?.type || 'manual';
  const currentIcon = DATA_SOURCE_TYPES.find(t => t.value === currentType)?.icon || Settings;
  const IconComponent = currentIcon;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <IconComponent className="h-4 w-4" />
          Data Source Configuration
        </CardTitle>
        <CardDescription className="text-xs">
          Choose how options should be populated for this field
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Data Source Type Selection */}
        <div className="space-y-2">
          <Label className="text-xs font-medium">Data Source Type</Label>
          <Select
            value={currentType}
            onValueChange={handleTypeChange}
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DATA_SOURCE_TYPES.map((type) => {
                const TypeIcon = type.icon;
                return (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="flex items-center gap-2">
                      <TypeIcon className="h-4 w-4" />
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs text-muted-foreground">{type.description}</div>
                      </div>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Master Data Configuration */}
        {dataSource?.type === 'master_data' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Entity Type</Label>
              <Select
                value={dataSource.config?.entity || ''}
                onValueChange={(value) => handleConfigChange('entity', value)}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select entity type" />
                </SelectTrigger>
                <SelectContent>
                  {masterDataEntities?.entities.map((entity: any) => (
                    <SelectItem key={entity.value} value={entity.value}>
                      {entity.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs font-medium">Display Field</Label>
                <Input
                  value={dataSource.config?.displayField || 'name'}
                  onChange={(e) => handleConfigChange('displayField', e.target.value)}
                  placeholder="name"
                  className="text-xs"
                  disabled={disabled}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">Value Field</Label>
                <Input
                  value={dataSource.config?.valueField || 'id'}
                  onChange={(e) => handleConfigChange('valueField', e.target.value)}
                  placeholder="id"
                  className="text-xs"
                  disabled={disabled}
                />
              </div>
            </div>
          </div>
        )}

        {/* Template Configuration */}
        {dataSource?.type === 'templates' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Template Type</Label>
              <Select
                value={dataSource.config?.templateType || ''}
                onValueChange={(value) => handleConfigChange('templateType', value)}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select template type" />
                </SelectTrigger>
                <SelectContent>
                  {templateTypes?.templateTypes.map((type: any) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs font-medium">Display Field</Label>
                <Input
                  value={dataSource.config?.displayField || 'name'}
                  onChange={(e) => handleConfigChange('displayField', e.target.value)}
                  placeholder="name"
                  className="text-xs"
                  disabled={disabled}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">Value Field</Label>
                <Input
                  value={dataSource.config?.valueField || 'id'}
                  onChange={(e) => handleConfigChange('valueField', e.target.value)}
                  placeholder="id"
                  className="text-xs"
                  disabled={disabled}
                />
              </div>
            </div>
          </div>
        )}

        {/* Global Lists Configuration */}
        {dataSource?.type === 'global_lists' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Global List</Label>
              <Select
                value={dataSource.config?.listId?.toString() || ''}
                onValueChange={(value) => handleConfigChange('listId', parseInt(value))}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select global list" />
                </SelectTrigger>
                <SelectContent>
                  {globalLists?.map((list: any) => (
                    <SelectItem key={list.id} value={list.id.toString()}>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {list.category || 'General'}
                        </Badge>
                        {list.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs font-medium">Display Field</Label>
                <Input
                  value={dataSource.config?.displayField || 'value'}
                  onChange={(e) => handleConfigChange('displayField', e.target.value)}
                  placeholder="value"
                  className="text-xs"
                  disabled={disabled}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">Value Field</Label>
                <Input
                  value={dataSource.config?.valueField || 'value'}
                  onChange={(e) => handleConfigChange('valueField', e.target.value)}
                  placeholder="value"
                  className="text-xs"
                  disabled={disabled}
                />
              </div>
            </div>
          </div>
        )}

        {/* Manual Entry Info */}
        {currentType === 'manual' && (
          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
            <div className="font-medium mb-1">Manual Entry Mode</div>
            <div>Options will be entered manually in the field configuration below.</div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}