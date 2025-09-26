import { BaseStorage } from './base';
import { and, or, eq, gt, gte, lt, lte, ne, like, notLike, isNull, isNotNull, between, inArray, notInArray } from 'drizzle-orm';

export interface AdvancedSearchCondition {
  field: string;
  operator: string;
  value: string;
  dataType: 'text' | 'number' | 'date' | 'boolean' | 'dropdown';
}

export interface AdvancedSearchGroup {
  id: string;
  operator: 'AND' | 'OR';
  conditions: AdvancedSearchCondition[];
}

export abstract class AdvancedSearchMixin extends BaseStorage {
  /**
   * Build Drizzle ORM conditions from advanced search groups
   */
  protected buildAdvancedSearchConditions(groups: AdvancedSearchGroup[], tableColumns: any) {
    if (!groups || groups.length === 0) return undefined;

    const groupConditions = groups
      .filter(group => group.conditions.length > 0)
      .map(group => this.buildGroupConditions(group, tableColumns));

    if (groupConditions.length === 0) return undefined;
    if (groupConditions.length === 1) return groupConditions[0];

    // Multiple groups are combined with AND logic
    return and(...groupConditions);
  }

  /**
   * Build conditions for a single group
   */
  private buildGroupConditions(group: AdvancedSearchGroup, tableColumns: any) {
    const conditions = group.conditions
      .filter(condition => this.isValidCondition(condition))
      .map(condition => this.buildSingleCondition(condition, tableColumns))
      .filter(Boolean);

    if (conditions.length === 0) return undefined;
    if (conditions.length === 1) return conditions[0];

    // Combine conditions within the group based on group operator
    return group.operator === 'OR' ? or(...conditions) : and(...conditions);
  }

  /**
   * Build a single condition
   */
  private buildSingleCondition(condition: AdvancedSearchCondition, tableColumns: any) {
    const column = tableColumns[condition.field];
    if (!column) {
      console.warn(`Column ${condition.field} not found in table`);
      return null;
    }

    const { operator, value, dataType } = condition;

    // Handle operators that don't need values
    if (operator === 'is_empty') return isNull(column);
    if (operator === 'is_not_empty') return isNotNull(column);

    if (!value && value !== '0' && value !== 0) return null;

    try {
      switch (dataType) {
        case 'text':
          return this.buildTextCondition(column, operator, value);
        
        case 'number':
          return this.buildNumberCondition(column, operator, value);
        
        case 'date':
          return this.buildDateCondition(column, operator, value);
        
        case 'boolean':
          return this.buildBooleanCondition(column, operator, value);
        
        case 'dropdown':
          return this.buildDropdownCondition(column, operator, value);
        
        default:
          console.warn(`Unsupported data type: ${dataType}`);
          return null;
      }
    } catch (error) {
      console.error(`Error building condition for ${condition.field}:`, error);
      return null;
    }
  }

  /**
   * Build text field conditions
   */
  private buildTextCondition(column: any, operator: string, value: string) {
    switch (operator) {
      case 'equals':
        return eq(column, value);
      case 'not_equals':
        return ne(column, value);
      case 'contains':
        return like(column, `%${value}%`);
      case 'not_contains':
        return notLike(column, `%${value}%`);
      case 'starts_with':
        return like(column, `${value}%`);
      case 'ends_with':
        return like(column, `%${value}`);
      default:
        return eq(column, value);
    }
  }

  /**
   * Build number field conditions
   */
  private buildNumberCondition(column: any, operator: string, value: string) {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return null;

    switch (operator) {
      case 'equals':
        return eq(column, numValue);
      case 'not_equals':
        return ne(column, numValue);
      case 'greater_than':
        return gt(column, numValue);
      case 'greater_than_equal':
        return gte(column, numValue);
      case 'less_than':
        return lt(column, numValue);
      case 'less_than_equal':
        return lte(column, numValue);
      case 'between':
        const [lower, upper] = value.split(',').map(v => parseFloat(v.trim()));
        if (!isNaN(lower) && !isNaN(upper)) {
          return and(gte(column, lower), lte(column, upper));
        }
        return null;
      default:
        return eq(column, numValue);
    }
  }

  /**
   * Build date field conditions
   */
  private buildDateCondition(column: any, operator: string, value: string) {
    switch (operator) {
      case 'equals':
        const date = new Date(value);
        if (isNaN(date.getTime())) return null;
        return eq(column, date.toISOString().split('T')[0]);
      
      case 'not_equals':
        const notDate = new Date(value);
        if (isNaN(notDate.getTime())) return null;
        return ne(column, notDate.toISOString().split('T')[0]);
      
      case 'before':
        const beforeDate = new Date(value);
        if (isNaN(beforeDate.getTime())) return null;
        return lt(column, beforeDate.toISOString().split('T')[0]);
      
      case 'after':
        const afterDate = new Date(value);
        if (isNaN(afterDate.getTime())) return null;
        return gt(column, afterDate.toISOString().split('T')[0]);
      
      case 'between':
        const [startDate, endDate] = value.split(',').map(d => d.trim());
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          return and(
            gte(column, start.toISOString().split('T')[0]),
            lte(column, end.toISOString().split('T')[0])
          );
        }
        return null;
      
      case 'last_days':
        const lastDays = parseInt(value);
        if (isNaN(lastDays)) return null;
        const lastDaysDate = new Date();
        lastDaysDate.setDate(lastDaysDate.getDate() - lastDays);
        return gte(column, lastDaysDate.toISOString().split('T')[0]);
      
      case 'next_days':
        const nextDays = parseInt(value);
        if (isNaN(nextDays)) return null;
        const nextDaysDate = new Date();
        nextDaysDate.setDate(nextDaysDate.getDate() + nextDays);
        return lte(column, nextDaysDate.toISOString().split('T')[0]);
      
      default:
        return null;
    }
  }

  /**
   * Build boolean field conditions
   */
  private buildBooleanCondition(column: any, operator: string, value: string) {
    const boolValue = value.toLowerCase() === 'true';
    return eq(column, boolValue);
  }

  /**
   * Build dropdown field conditions
   */
  private buildDropdownCondition(column: any, operator: string, value: string) {
    switch (operator) {
      case 'equals':
        return eq(column, value);
      case 'not_equals':
        return ne(column, value);
      case 'in':
        const inValues = value.split(',').map(v => v.trim()).filter(Boolean);
        return inValues.length > 0 ? inArray(column, inValues) : null;
      case 'not_in':
        const notInValues = value.split(',').map(v => v.trim()).filter(Boolean);
        return notInValues.length > 0 ? notInArray(column, notInValues) : null;
      default:
        return eq(column, value);
    }
  }

  /**
   * Check if a condition is valid
   */
  private isValidCondition(condition: AdvancedSearchCondition): boolean {
    if (!condition.field || !condition.operator) return false;
    
    // These operators don't need a value
    if (['is_empty', 'is_not_empty'].includes(condition.operator)) return true;
    
    // All other operators need a value
    return condition.value !== undefined && condition.value !== null && condition.value !== '';
  }
}