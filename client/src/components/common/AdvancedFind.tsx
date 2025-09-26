import React, { useState, useEffect } from "react";
import { Search, Plus, X, ChevronDown, Filter, HelpCircle, Trash2, Info, Lightbulb, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

// Types for advanced find
interface FieldDefinition {
  name: string;
  label: string;
  dataType: 'text' | 'number' | 'date' | 'boolean' | 'dropdown';
  operators: string[];
  options?: Array<{ value: string; label: string }>;
  isCustom?: boolean;
}

interface SearchCondition {
  id: string;
  field: string;
  operator: string;
  value: string;
  dataType: 'text' | 'number' | 'date' | 'boolean' | 'dropdown';
}

interface SearchGroup {
  id: string;
  operator: 'AND' | 'OR';
  conditions: SearchCondition[];
}

interface AdvancedFindDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (entityType: string, groups: SearchGroup[]) => void;
}

// Entity type configuration with navigation paths and descriptions
const ENTITY_CONFIG = {
  leads: {
    label: 'Leads',
    description: 'Search through your sales leads and prospects',
    icon: Target,
    navigateTo: '/leads',
    examples: ['Find leads with deal value > $10,000', 'Search leads from specific sources', 'Find leads assigned to specific team members']
  },
  contacts: {
    label: 'Contacts',
    description: 'Search through your contact database',
    icon: HelpCircle,
    navigateTo: '/contacts',
    examples: ['Find decision makers in specific companies', 'Search contacts by job title', 'Find contacts with specific email domains']
  },
  accounts: {
    label: 'Accounts',
    description: 'Search through your customer accounts',
    icon: Filter,
    navigateTo: '/accounts',
    examples: ['Find accounts by industry and size', 'Search high-value customers', 'Find accounts in specific regions']
  },
  documents: {
    label: 'Documents',
    description: 'Search through your document library',
    icon: Search,
    navigateTo: '/documents',
    examples: ['Find contracts by file type', 'Search documents by tags', 'Find recently uploaded files']
  }
};

// Operator definitions for different data types
const OPERATORS = {
  text: [
    { value: 'equals', label: 'Equals' },
    { value: 'not_equals', label: 'Not Equals' },
    { value: 'contains', label: 'Contains' },
    { value: 'not_contains', label: 'Does Not Contain' },
    { value: 'starts_with', label: 'Starts With' },
    { value: 'ends_with', label: 'Ends With' },
    { value: 'is_empty', label: 'Is Empty' },
    { value: 'is_not_empty', label: 'Is Not Empty' }
  ],
  number: [
    { value: 'equals', label: 'Equals' },
    { value: 'not_equals', label: 'Not Equals' },
    { value: 'greater_than', label: 'Greater Than' },
    { value: 'greater_than_equal', label: 'Greater Than or Equal' },
    { value: 'less_than', label: 'Less Than' },
    { value: 'less_than_equal', label: 'Less Than or Equal' },
    { value: 'between', label: 'Between' },
    { value: 'is_empty', label: 'Is Empty' },
    { value: 'is_not_empty', label: 'Is Not Empty' }
  ],
  date: [
    { value: 'equals', label: 'Equals' },
    { value: 'not_equals', label: 'Not Equals' },
    { value: 'before', label: 'Before' },
    { value: 'after', label: 'After' },
    { value: 'between', label: 'Between' },
    { value: 'last_days', label: 'Last N Days' },
    { value: 'next_days', label: 'Next N Days' },
    { value: 'is_empty', label: 'Is Empty' },
    { value: 'is_not_empty', label: 'Is Not Empty' }
  ],
  boolean: [
    { value: 'equals', label: 'Is' },
  ],
  dropdown: [
    { value: 'equals', label: 'Equals' },
    { value: 'not_equals', label: 'Not Equals' },
    { value: 'in', label: 'Is One Of' },
    { value: 'not_in', label: 'Is Not One Of' }
  ]
};

function AdvancedFindDialog({ isOpen, onClose, onSearch }: AdvancedFindDialogProps) {
  const [entityType, setEntityType] = useState<string>('leads');
  const [groups, setGroups] = useState<SearchGroup[]>([{
    id: crypto.randomUUID(),
    operator: 'AND',
    conditions: [{
      id: crypto.randomUUID(),
      field: '',
      operator: '',
      value: '',
      dataType: 'text'
    }]
  }]);
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [isLoadingFields, setIsLoadingFields] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [showHelp, setShowHelp] = useState(true);
  const { toast } = useToast();

  // Load field definitions when entity type changes
  useEffect(() => {
    if (entityType) {
      fetchFieldDefinitions(entityType);
    }
  }, [entityType]);

  const fetchFieldDefinitions = async (entity: string) => {
    setIsLoadingFields(true);
    try {
      const response = await fetch(`/api/advanced-find/fields/${entity}`);
      if (response.ok) {
        const fieldDefs = await response.json();
        setFields(fieldDefs);
      } else {
        toast({
          title: "Error Loading Fields",
          description: "Failed to load field definitions",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error fetching field definitions:', error);
      toast({
        title: "Error",
        description: "Failed to connect to server",
        variant: "destructive"
      });
    } finally {
      setIsLoadingFields(false);
    }
  };

  const addGroup = () => {
    setGroups([...groups, {
      id: crypto.randomUUID(),
      operator: 'AND',
      conditions: [{
        id: crypto.randomUUID(),
        field: '',
        operator: '',
        value: '',
        dataType: 'text'
      }]
    }]);
  };

  const removeGroup = (groupId: string) => {
    if (groups.length > 1) {
      setGroups(groups.filter(g => g.id !== groupId));
    }
  };

  const updateGroupOperator = (groupId: string, operator: 'AND' | 'OR') => {
    setGroups(groups.map(g => 
      g.id === groupId ? { ...g, operator } : g
    ));
  };

  const addCondition = (groupId: string) => {
    setGroups(groups.map(g => 
      g.id === groupId 
        ? { 
            ...g, 
            conditions: [...g.conditions, {
              id: crypto.randomUUID(),
              field: '',
              operator: '',
              value: '',
              dataType: 'text'
            }] 
          }
        : g
    ));
  };

  const removeCondition = (groupId: string, conditionId: string) => {
    setGroups(groups.map(g => 
      g.id === groupId 
        ? { 
            ...g, 
            conditions: g.conditions.length > 1 
              ? g.conditions.filter(c => c.id !== conditionId)
              : g.conditions 
          }
        : g
    ));
  };

  const updateCondition = (groupId: string, conditionId: string, updates: Partial<SearchCondition>) => {
    setGroups(groups.map(g => 
      g.id === groupId
        ? {
            ...g,
            conditions: g.conditions.map(c => 
              c.id === conditionId 
                ? { ...c, ...updates }
                : c
            )
          }
        : g
    ));
  };

  const handleFieldChange = (groupId: string, conditionId: string, fieldName: string) => {
    const field = fields.find(f => f.name === fieldName);
    if (field) {
      updateCondition(groupId, conditionId, {
        field: fieldName,
        dataType: field.dataType,
        operator: '', // Reset operator when field changes
        value: '' // Reset value when field changes
      });
    }
  };

  const handleSearch = async () => {
    // Validate that all conditions have required fields
    const hasEmptyConditions = groups.some(group =>
      group.conditions.some(condition =>
        !condition.field || !condition.operator || 
        (!condition.value && !['is_empty', 'is_not_empty'].includes(condition.operator))
      )
    );

    if (hasEmptyConditions) {
      toast({
        title: "Incomplete Search Criteria",
        description: "Please fill in all search conditions",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    try {
      await onSearch(entityType, groups);
      // Dialog will be closed by the parent component after navigation
    } catch (error) {
      toast({
        title: "Search Failed",
        description: "An error occurred while searching",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const clearAll = () => {
    setGroups([{
      id: crypto.randomUUID(),
      operator: 'AND',
      conditions: [{
        id: crypto.randomUUID(),
        field: '',
        operator: '',
        value: '',
        dataType: 'text'
      }]
    }]);
  };

  const getOperatorsForDataType = (dataType: string) => {
    return OPERATORS[dataType] || OPERATORS.text;
  };

  const needsValue = (operator: string) => {
    return !['is_empty', 'is_not_empty'].includes(operator);
  };

  const renderValueInput = (group: SearchGroup, condition: SearchCondition) => {
    const field = fields.find(f => f.name === condition.field);
    
    if (!needsValue(condition.operator)) {
      return null;
    }

    if (condition.dataType === 'dropdown' && field?.options) {
      if (['in', 'not_in'].includes(condition.operator)) {
        // Multiple select for 'in' operators
        return (
          <Textarea
            placeholder="Enter values separated by commas"
            value={condition.value}
            onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
            rows={2}
          />
        );
      } else {
        // Single select for other operators
        return (
          <Select 
            value={condition.value} 
            onValueChange={(value) => updateCondition(group.id, condition.id, { value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select value" />
            </SelectTrigger>
            <SelectContent>
              {field.options.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
    }

    if (condition.dataType === 'boolean') {
      return (
        <Select 
          value={condition.value} 
          onValueChange={(value) => updateCondition(group.id, condition.id, { value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select value" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">True</SelectItem>
            <SelectItem value="false">False</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    if (condition.dataType === 'date') {
      if (['between'].includes(condition.operator)) {
        return (
          <Input
            type="text"
            placeholder="Start Date, End Date (YYYY-MM-DD, YYYY-MM-DD)"
            value={condition.value}
            onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
          />
        );
      } else if (['last_days', 'next_days'].includes(condition.operator)) {
        return (
          <Input
            type="number"
            placeholder="Number of days"
            value={condition.value}
            onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
          />
        );
      } else {
        return (
          <Input
            type="date"
            value={condition.value}
            onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
          />
        );
      }
    }

    if (condition.dataType === 'number') {
      if (condition.operator === 'between') {
        return (
          <Input
            type="text"
            placeholder="Min, Max (e.g., 100, 1000)"
            value={condition.value}
            onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
          />
        );
      } else {
        return (
          <Input
            type="number"
            placeholder="Enter number"
            value={condition.value}
            onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
          />
        );
      }
    }

    // Default text input
    return (
      <Input
        type="text"
        placeholder="Enter value"
        value={condition.value}
        onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
      />
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader className="space-y-4 pb-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Filter className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-gray-900">
                  Advanced Find
                </DialogTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Build sophisticated search queries with multiple conditions and logical operators
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHelp(!showHelp)}
              className="text-blue-600 hover:text-blue-700"
            >
              <Info className="h-4 w-4 mr-2" />
              {showHelp ? 'Hide Tips' : 'Show Tips'}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 py-4">
          {/* Help Section */}
          {showHelp && (
            <Alert className="bg-blue-50 border-blue-200">
              <Lightbulb className="h-4 w-4 text-blue-600" />
              <AlertTitle className="text-blue-800">Search Tips</AlertTitle>
              <AlertDescription className="text-blue-700 text-sm space-y-2">
                <div>• <strong>Groups:</strong> Use multiple groups with AND/OR logic for complex searches</div>
                <div>• <strong>Conditions:</strong> Within each group, combine multiple field conditions</div>
                <div>• <strong>Operators:</strong> Choose from equals, contains, greater than, date ranges, and more</div>
                <div>• <strong>Examples:</strong> {ENTITY_CONFIG[entityType]?.examples.join(' • ')}</div>
              </AlertDescription>
            </Alert>
          )}

          {/* Entity Type Selection */}
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-600" />
                <Label className="text-sm font-semibold text-blue-800">Search Target</Label>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select value={entityType} onValueChange={setEntityType}>
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Select what you want to search" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ENTITY_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <config.icon className="h-4 w-4" />
                        <div>
                          <div className="font-medium">{config.label}</div>
                          <div className="text-xs text-gray-500">{config.description}</div>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {entityType && (
                <div className="text-xs text-blue-600 bg-blue-100 p-2 rounded">
                  <strong>Selected:</strong> {ENTITY_CONFIG[entityType]?.description}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Search Groups */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Filter className="h-4 w-4" />
              Search Conditions
              {groups.length > 1 && (
                <Badge variant="secondary" className="ml-2">
                  {groups.length} Groups
                </Badge>
              )}
            </div>

            {groups.map((group, groupIndex) => (
              <Card key={group.id} className="border-2 border-gray-200 hover:border-blue-300 transition-colors">
                <CardHeader className="pb-3 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="default" className="bg-blue-600 px-3 py-1">
                        Group {groupIndex + 1}
                      </Badge>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">Combine conditions with:</span>
                        <Select 
                          value={group.operator} 
                          onValueChange={(value: 'AND' | 'OR') => updateGroupOperator(group.id, value)}
                        >
                          <SelectTrigger className="w-24 h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AND">AND</SelectItem>
                            <SelectItem value="OR">OR</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <HelpCircle className="h-4 w-4 text-blue-400 hover:text-blue-600" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-sm">
                            <div className="space-y-1 text-xs">
                              <div><strong>AND:</strong> All conditions in this group must be true</div>
                              <div><strong>OR:</strong> At least one condition in this group must be true</div>
                              <div className="pt-2 border-t">
                                <strong>Example:</strong> Name contains "John" AND Status equals "Active"
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    {groups.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeGroup(group.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                        <span className="ml-1 text-xs">Remove Group</span>
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {group.conditions.map((condition, conditionIndex) => (
                    <div key={condition.id} className="p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                      <div className="flex items-center gap-3 mb-3">
                        {conditionIndex > 0 && (
                          <Badge variant="outline" className="text-xs px-2 py-1">
                            {group.operator}
                          </Badge>
                        )}
                        <div className="text-xs text-gray-500">
                          Condition {conditionIndex + 1}
                        </div>
                        {group.conditions.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCondition(group.id, condition.id)}
                            className="text-red-400 hover:text-red-600 ml-auto"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Field Selection */}
                        <div className="space-y-1">
                          <Label className="text-xs text-gray-600">Field</Label>
                          <Select 
                            value={condition.field} 
                            onValueChange={(value) => handleFieldChange(group.id, condition.id, value)}
                            disabled={isLoadingFields}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder={isLoadingFields ? "Loading fields..." : "Choose field"} />
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {fields.map(field => (
                                <SelectItem key={field.name} value={field.name}>
                                  <div className="flex items-center gap-2">
                                    <span>{field.label}</span>
                                    {field.isCustom && (
                                      <Badge variant="secondary" className="text-xs">Custom</Badge>
                                    )}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Operator Selection */}
                        <div className="space-y-1">
                          <Label className="text-xs text-gray-600">Operator</Label>
                          <Select 
                            value={condition.operator} 
                            onValueChange={(value) => updateCondition(group.id, condition.id, { operator: value })}
                            disabled={!condition.field}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder={condition.field ? "Choose operator" : "Select field first"} />
                            </SelectTrigger>
                            <SelectContent>
                              {getOperatorsForDataType(condition.dataType).map(op => (
                                <SelectItem key={op.value} value={op.value}>
                                  {op.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Value Input */}
                        <div className="space-y-1">
                          <Label className="text-xs text-gray-600">Value</Label>
                          {needsValue(condition.operator) ? (
                            <div className="w-full">
                              {renderValueInput(group, condition)}
                            </div>
                          ) : (
                            <div className="h-10 flex items-center px-3 bg-gray-100 border rounded-md text-sm text-gray-500">
                              No value needed
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Add Condition Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addCondition(group.id)}
                    className="w-full mt-2 border-dashed border-blue-300 text-blue-600 hover:bg-blue-50"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Another Condition to This Group
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Add Group Button */}
          <Card className="border-2 border-dashed border-gray-300 bg-gray-50">
            <CardContent className="pt-6">
              <Button
                variant="outline"
                onClick={addGroup}
                className="w-full border-dashed border-blue-400 text-blue-600 hover:bg-blue-50"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Search Group
                <span className="ml-2 text-xs text-gray-500">(for complex OR/AND logic)</span>
              </Button>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="flex justify-between items-center pt-6 border-t bg-gray-50 -mx-6 -mb-6 px-6 pb-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={clearAll} className="text-gray-600">
              <Trash2 className="h-4 w-4 mr-2" />
              Clear All
            </Button>

          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="px-6">
              Cancel
            </Button>
            <Button 
              onClick={handleSearch}
              disabled={isSearching}
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-8"
            >
              {isSearching ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Searching {ENTITY_CONFIG[entityType]?.label}...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Search {ENTITY_CONFIG[entityType]?.label}
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdvancedFind() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSearch = async (entityType: string, groups: SearchGroup[]) => {
    try {
      const response = await fetch('/api/advanced-find/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ entityType, groups }),
      });

      if (response.ok) {
        const results = await response.json();
        
        // Store search results in sessionStorage for the target page
        sessionStorage.setItem('advancedFindResults', JSON.stringify({
          entityType,
          groups,
          results: results.results,
          totalResults: results.totalResults,
          timestamp: Date.now()
        }));
        
        toast({
          title: "Search Completed",
          description: `Found ${results.totalResults} ${ENTITY_CONFIG[entityType]?.label.toLowerCase()} matching your criteria`,
          duration: 2000,
        });
        
        // Navigate to the appropriate page
        const targetPath = ENTITY_CONFIG[entityType]?.navigateTo || `/${entityType}`;
        const fullPath = targetPath + '?advanced-find=true';
        
        console.log('Navigating to:', fullPath);
        console.log('Search results:', results);
        
        navigate(fullPath);
        
        // Close the dialog after navigation
        setIsDialogOpen(false);
      } else {
        const error = await response.json();
        toast({
          title: "Search Failed",
          description: error.error || "An error occurred during search",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Search Error",
        description: "Failed to connect to server",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsDialogOpen(true)}
        className="flex items-center gap-2 text-sm"
      >
        <Filter className="h-4 w-4" />
        Advanced Find
      </Button>

      <AdvancedFindDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSearch={handleSearch}
      />
    </>
  );
}