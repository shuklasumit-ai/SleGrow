import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, X, Trash2 } from 'lucide-react';

export interface Condition {
  id: string;
  field: string;
  operator: string;
  value: string | number;
  valueType: 'text' | 'number' | 'currency';
  currency?: string;
}

export interface ConditionGroup {
  id: string;
  logic: 'AND' | 'OR';
  conditions: Condition[];
}

interface ConditionBuilderProps {
  approvalType: string;
  conditions: ConditionGroup[];
  onChange: (conditions: ConditionGroup[]) => void;
}

const FIELD_OPTIONS = {
  quote: [
    { value: 'quote_total_amount', label: 'Quote Total Amount', type: 'currency' },
    { value: 'quote_discount_percentage', label: 'Quote Discount %', type: 'number' },
    { value: 'quote_profit_margin', label: 'Profit Margin %', type: 'number' },
    { value: 'quote_product_count', label: 'Number of Products', type: 'number' },
    { value: 'quote_validity_days', label: 'Quote Validity (Days)', type: 'number' },
    { value: 'account_industry', label: 'Account Industry', type: 'text' },
    { value: 'account_size', label: 'Account Size', type: 'text' },
    { value: 'lead_source', label: 'Lead Source', type: 'text' },
    { value: 'sales_stage', label: 'Sales Stage', type: 'text' },
  ],
  proposal: [
    { value: 'proposal_total_value', label: 'Proposal Total Value', type: 'currency' },
    { value: 'project_duration_months', label: 'Project Duration (Months)', type: 'number' },
    { value: 'service_category', label: 'Service Category', type: 'text' },
    { value: 'complexity_level', label: 'Complexity Level', type: 'text' },
    { value: 'resource_count', label: 'Number of Resources', type: 'number' },
    { value: 'has_custom_terms', label: 'Has Custom Terms', type: 'text' },
    { value: 'payment_terms', label: 'Payment Terms', type: 'text' },
    { value: 'delivery_timeline', label: 'Delivery Timeline', type: 'text' },
    { value: 'risk_level', label: 'Risk Level', type: 'text' },
  ],
  discount: [
    { value: 'discount_amount', label: 'Discount Amount', type: 'currency' },
    { value: 'discount_percentage', label: 'Discount Percentage', type: 'number' },
    { value: 'original_quote_amount', label: 'Original Quote Amount', type: 'currency' },
    { value: 'discount_reason', label: 'Discount Reason', type: 'text' },
    { value: 'competitor_price', label: 'Competitor Price', type: 'currency' },
    { value: 'customer_relationship_years', label: 'Customer Relationship (Years)', type: 'number' },
    { value: 'strategic_importance', label: 'Strategic Importance', type: 'text' },
    { value: 'urgency_level', label: 'Urgency Level', type: 'text' },
  ],
};

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD', symbol: '$' },
  { value: 'EUR', label: 'EUR', symbol: '€' },
  { value: 'GBP', label: 'GBP', symbol: '£' },
  { value: 'INR', label: 'INR', symbol: '₹' },
  { value: 'CAD', label: 'CAD', symbol: 'C$' },
  { value: 'AUD', label: 'AUD', symbol: 'A$' },
  { value: 'JPY', label: 'JPY', symbol: '¥' },
  { value: 'CNY', label: 'CNY', symbol: '¥' },
];

const OPERATORS = {
  currency: [
    { value: 'gt', label: 'Greater than' },
    { value: 'gte', label: 'Greater than or equal to' },
    { value: 'lt', label: 'Less than' },
    { value: 'lte', label: 'Less than or equal to' },
    { value: 'eq', label: 'Equal to' },
  ],
  number: [
    { value: 'gt', label: 'Greater than' },
    { value: 'gte', label: 'Greater than or equal to' },
    { value: 'lt', label: 'Less than' },
    { value: 'lte', label: 'Less than or equal to' },
    { value: 'eq', label: 'Equal to' },
  ],
  text: [
    { value: 'eq', label: 'Equals' },
    { value: 'ne', label: 'Not equals' },
    { value: 'contains', label: 'Contains' },
    { value: 'in', label: 'Is one of' },
  ],
};

export function ConditionBuilder({ approvalType, conditions, onChange }: ConditionBuilderProps) {
  const fieldOptions = FIELD_OPTIONS[approvalType as keyof typeof FIELD_OPTIONS] || [];

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addConditionGroup = () => {
    const newGroup: ConditionGroup = {
      id: generateId(),
      logic: 'AND',
      conditions: [createNewCondition()],
    };
    onChange([...conditions, newGroup]);
  };

  const createNewCondition = (): Condition => ({
    id: generateId(),
    field: '',
    operator: '',
    value: '',
    valueType: 'text',
    currency: 'USD',
  });

  const updateConditionGroup = (groupId: string, updates: Partial<ConditionGroup>) => {
    onChange(
      conditions.map((group) =>
        group.id === groupId ? { ...group, ...updates } : group
      )
    );
  };

  const removeConditionGroup = (groupId: string) => {
    onChange(conditions.filter((group) => group.id !== groupId));
  };

  const addCondition = (groupId: string) => {
    const group = conditions.find((g) => g.id === groupId);
    if (group) {
      updateConditionGroup(groupId, {
        conditions: [...group.conditions, createNewCondition()],
      });
    }
  };

  const updateCondition = (groupId: string, conditionId: string, updates: Partial<Condition>) => {
    const group = conditions.find((g) => g.id === groupId);
    if (group) {
      const updatedConditions = group.conditions.map((condition) =>
        condition.id === conditionId ? { ...condition, ...updates } : condition
      );
      updateConditionGroup(groupId, { conditions: updatedConditions });
    }
  };

  const removeCondition = (groupId: string, conditionId: string) => {
    const group = conditions.find((g) => g.id === groupId);
    if (group && group.conditions.length > 1) {
      updateConditionGroup(groupId, {
        conditions: group.conditions.filter((c) => c.id !== conditionId),
      });
    }
  };

  const getFieldType = (fieldValue: string): 'text' | 'number' | 'currency' => {
    const field = fieldOptions.find((f) => f.value === fieldValue);
    return field?.type as 'text' | 'number' | 'currency' || 'text';
  };

  const renderCondition = (groupId: string, condition: Condition, index: number) => {
    const fieldType = getFieldType(condition.field);
    const operators = OPERATORS[fieldType] || OPERATORS.text;

    return (
      <div key={condition.id} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
        {index > 0 && (
          <Badge variant="outline" className="px-2 py-1 text-xs">
            AND
          </Badge>
        )}
        
        <Select
          value={condition.field}
          onValueChange={(value) => {
            const newFieldType = getFieldType(value);
            updateCondition(groupId, condition.id, {
              field: value,
              valueType: newFieldType,
              operator: '',
              value: '',
              currency: newFieldType === 'currency' ? 'USD' : undefined,
            });
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Select field" />
          </SelectTrigger>
          <SelectContent>
            {fieldOptions.map((field) => (
              <SelectItem key={field.value} value={field.value}>
                {field.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={condition.operator}
          onValueChange={(value) =>
            updateCondition(groupId, condition.id, { operator: value })
          }
          disabled={!condition.field}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Select operator" />
          </SelectTrigger>
          <SelectContent>
            {operators.map((op) => (
              <SelectItem key={op.value} value={op.value}>
                {op.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type={fieldType === 'number' || fieldType === 'currency' ? 'number' : 'text'}
          placeholder={
            fieldType === 'currency'
              ? 'Enter amount'
              : fieldType === 'number'
              ? 'Enter number'
              : 'Enter value'
          }
          value={condition.value}
          onChange={(e) =>
            updateCondition(groupId, condition.id, { value: e.target.value })
          }
          className="w-32"
          disabled={!condition.operator}
        />

        {fieldType === 'currency' && (
          <Select
            value={condition.currency || 'USD'}
            onValueChange={(value) =>
              updateCondition(groupId, condition.id, { currency: value })
            }
          >
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCY_OPTIONS.map((curr) => (
                <SelectItem key={curr.value} value={curr.value}>
                  {curr.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => removeCondition(groupId, condition.id)}
          disabled={conditions.find((g) => g.id === groupId)?.conditions.length === 1}
          className="p-1 h-auto"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  const renderConditionGroup = (group: ConditionGroup, groupIndex: number) => (
    <Card key={group.id} className="mb-4">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {groupIndex > 0 && (
              <Badge variant="outline" className="mr-2">
                OR
              </Badge>
            )}
            <span className="text-sm font-medium">Condition Group {groupIndex + 1}</span>
          </div>
          
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeConditionGroup(group.id)}
            disabled={conditions.length === 1}
            className="p-1 h-auto text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2">
          {group.conditions.map((condition, index) =>
            renderCondition(group.id, condition, index)
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => addCondition(group.id)}
          className="mt-3"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Condition
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium">Approval Conditions</h3>
          <p className="text-xs text-gray-600 mt-1">
            Define when this approval rule should trigger
          </p>
        </div>
      </div>

      {conditions.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p className="mb-4">No conditions defined yet</p>
          <Button type="button" onClick={addConditionGroup}>
            <Plus className="h-4 w-4 mr-2" />
            Add First Condition
          </Button>
        </div>
      )}

      {conditions.map((group, index) => renderConditionGroup(group, index))}

      {conditions.length > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={addConditionGroup}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Condition Group (OR)
        </Button>
      )}

      {conditions.length > 0 && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <h4 className="text-sm font-medium text-blue-900 mb-2">How this works:</h4>
          <p className="text-xs text-blue-800">
            • Conditions within the same group are connected by <strong>AND</strong> (all must be true)
            <br />
            • Different groups are connected by <strong>OR</strong> (any group can trigger the rule)
            <br />
            • This rule will trigger when any of the condition groups is satisfied
          </p>
        </div>
      )}
    </div>
  );
}