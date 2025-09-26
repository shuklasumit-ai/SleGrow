import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import type { GlobalListItem, AccountType, AccountStage, Industry, Currency } from "@shared/schema";

interface DynamicDropdownFieldProps {
  validationRules?: {
    dataSource?: "manual" | "global-list" | "master-data";
    options?: string[];
    globalListId?: number;
    masterDataType?: string;
  };
  value?: string | string[];
  onChange: (value: string | string[]) => void;
  placeholder?: string;
  isMultiSelect?: boolean;
  disabled?: boolean;
}

export function DynamicDropdownField({
  validationRules,
  value,
  onChange,
  placeholder = "Select an option...",
  isMultiSelect = false,
  disabled = false,
}: DynamicDropdownFieldProps) {
  // Fetch Global List items if needed
  const { data: globalListItems = [] } = useQuery<GlobalListItem[]>({
    queryKey: ["/api/global-lists", validationRules?.globalListId, "items"],
    enabled: validationRules?.dataSource === "global-list" && !!validationRules?.globalListId,
  });

  // Fetch Master Data based on type
  const { data: masterData = [] } = useQuery<any[]>({
    queryKey: [`/api/${validationRules?.masterDataType}`],
    enabled: validationRules?.dataSource === "master-data" && !!validationRules?.masterDataType,
  });

  // Determine options based on data source
  const getOptions = () => {
    switch (validationRules?.dataSource) {
      case "manual":
        return validationRules?.options?.map(option => ({
          value: option,
          label: option,
        })) || [];
      
      case "global-list":
        return globalListItems
          .filter(item => item.isActive)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(item => ({
            value: item.value || item.name,
            label: item.name,
          }));
      
      case "master-data":
        return masterData
          .filter(item => item.isActive !== false) // Handle both undefined and true
          .map(item => ({
            value: item.id?.toString() || item.code || item.name,
            label: item.name || `${item.name} (${item.code})`,
          }));
      
      default:
        return [];
    }
  };

  const options = getOptions();

  // Handle multi-select rendering
  if (isMultiSelect) {
    const selectedValues = Array.isArray(value) ? value : (value ? [value] : []);
    
    return (
      <div className="space-y-2">
        <Select
          value=""
          onValueChange={(newValue) => {
            if (!selectedValues.includes(newValue)) {
              onChange([...selectedValues, newValue]);
            }
          }}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem 
                key={option.value} 
                value={option.value}
                disabled={selectedValues.includes(option.value)}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        {selectedValues.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedValues.map((selectedValue) => {
              const option = options.find(opt => opt.value === selectedValue);
              return (
                <Badge
                  key={selectedValue}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => {
                    onChange(selectedValues.filter(val => val !== selectedValue));
                  }}
                >
                  {option?.label || selectedValue} ×
                </Badge>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Single select rendering
  return (
    <Select
      value={typeof value === "string" ? value : ""}
      onValueChange={(newValue) => onChange(newValue)}
      disabled={disabled}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}