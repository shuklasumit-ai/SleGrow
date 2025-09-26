/**
 * Custom hook for fetching dynamic options based on data source configuration
 */

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export interface DataSourceConfig {
  type: 'manual' | 'master_data' | 'templates' | 'global_lists';
  config?: {
    entity?: string;
    templateType?: string;
    listId?: number;
    displayField?: string;
    valueField?: string;
    filters?: Record<string, any>;
  };
}

export interface OptionItem {
  value: string | number;
  label: string;
  metadata?: Record<string, any>;
}

export interface DynamicOptionsResponse {
  options: OptionItem[];
}

export function useDynamicOptions(dataSource: DataSourceConfig | null, enabled = true) {
  return useQuery({
    queryKey: ['dynamic-options', dataSource],
    queryFn: async (): Promise<DynamicOptionsResponse> => {
      if (!dataSource || dataSource.type === 'manual') {
        return { options: [] };
      }
      
      const response = await apiRequest('/api/dynamic-options', {
        method: 'POST',
        body: JSON.stringify(dataSource),
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return response;
    },
    enabled: enabled && !!dataSource && dataSource.type !== 'manual',
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
}

export function useMasterDataEntities() {
  return useQuery({
    queryKey: ['dynamic-options', 'master-data-entities'],
    queryFn: async () => {
      const response = await apiRequest('/api/dynamic-options/master-data-entities');
      return response;
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

export function useTemplateTypes() {
  return useQuery({
    queryKey: ['dynamic-options', 'template-types'],
    queryFn: async () => {
      const response = await apiRequest('/api/dynamic-options/template-types');
      return response;
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

export function useGlobalListsForOptions() {
  return useQuery({
    queryKey: ['global-lists', 'for-options'],
    queryFn: async () => {
      const response = await apiRequest('/api/global-lists');
      return response;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}