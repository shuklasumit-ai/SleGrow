import type { ActivityTemplateAction } from '../../../../shared/schema';

// Type definitions for enhanced action validation
export interface ActionGroup {
  id: string;
  selectionType: 'single' | 'multiple' | 'required_single';
  actions: ActivityTemplateAction[];
}

export interface ActionValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  completedActions: number[];
  totalPoints: number;
}

export interface ActionExecutionState {
  completedActionIds: number[];
  completedAt?: Date;
  notes?: string;
}

export class ActivityActionValidator {
  private actions: ActivityTemplateAction[];
  private actionGroups: Map<string, ActionGroup>;
  
  constructor(actions: ActivityTemplateAction[]) {
    this.actions = actions;
    this.actionGroups = this.buildActionGroups(actions);
  }

  private buildActionGroups(actions: ActivityTemplateAction[]): Map<string, ActionGroup> {
    const groups = new Map<string, ActionGroup>();
    
    actions.forEach(action => {
      const actionGroupId = (action as any).actionGroupId;
      if (actionGroupId) {
        if (!groups.has(actionGroupId)) {
          groups.set(actionGroupId, {
            id: actionGroupId,
            selectionType: (action as any).groupSelectionType || 'single',
            actions: []
          });
        }
        groups.get(actionGroupId)!.actions.push(action);
      }
    });
    
    return groups;
  }

  /**
   * Validates the current action execution state
   */
  public validateExecution(executionState: ActionExecutionState): ActionValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    let totalPoints = 0;

    // Check required process actions
    const requiredActions = this.actions.filter(action => 
      action.isRequired && 
      ((action as any).actionType === 'process' || !(action as any).actionType)
    );
    
    for (const requiredAction of requiredActions) {
      if (!executionState.completedActionIds.includes(requiredAction.id)) {
        errors.push(`Required process action "${requiredAction.name}" must be completed`);
      }
    }

    // Validate action groups (mutual exclusivity)
    for (const [groupId, group] of Array.from(this.actionGroups.entries())) {
      const completedInGroup = group.actions.filter((action: ActivityTemplateAction) => 
        executionState.completedActionIds.includes(action.id)
      );

      switch (group.selectionType) {
        case 'single':
          if (completedInGroup.length > 1) {
            errors.push(`Group "${groupId}": Only one action can be selected, but ${completedInGroup.length} are completed`);
          }
          break;
          
        case 'required_single':
          if (completedInGroup.length === 0) {
            errors.push(`Group "${groupId}": Exactly one action must be selected`);
          } else if (completedInGroup.length > 1) {
            errors.push(`Group "${groupId}": Only one action can be selected, but ${completedInGroup.length} are completed`);
          }
          break;
          
        case 'multiple':
          // No restrictions for multiple selection
          break;
      }
    }

    // Enhanced point calculation: Process Actions are additive, Outcome Actions are mutually exclusive
    const processActions = this.getProcessActions();
    const outcomeActions = this.getOutcomeActions();
    
    // Add points from all completed process actions
    for (const actionId of executionState.completedActionIds) {
      const action = processActions.find(a => a.id === actionId);
      if (action) {
        totalPoints += action.points;
      }
    }
    
    // Add points from only one completed outcome action (highest priority)
    const completedOutcomeActions = outcomeActions.filter(action => 
      executionState.completedActionIds.includes(action.id)
    );
    
    if (completedOutcomeActions.length > 0) {
      // If multiple outcome actions are completed (shouldn't happen with proper validation),
      // take the one with the highest points
      const highestOutcomeAction = completedOutcomeActions.reduce((highest, current) => 
        current.points > highest.points ? current : highest
      );
      totalPoints += highestOutcomeAction.points;
    }

    // Add warnings for negative points
    if (totalPoints < 0) {
      warnings.push(`Activity will result in negative points (${totalPoints}). Consider reviewing action selection.`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      completedActions: executionState.completedActionIds,
      totalPoints
    };
  }

  /**
   * Get all process actions (non-outcome actions)
   */
  public getProcessActions(): ActivityTemplateAction[] {
    return this.actions.filter(action => 
      (action as any).actionType !== 'outcome'
    );
  }

  /**
   * Get all outcome actions (mutually exclusive actions)
   */
  public getOutcomeActions(): ActivityTemplateAction[] {
    return this.actions.filter(action => 
      (action as any).actionType === 'outcome'
    );
  }

  /**
   * Calculate maximum possible points for this activity
   * Process Actions: sum of all points
   * Outcome Actions: maximum single action points
   */
  public calculateMaxPossiblePoints(): number {
    const processActions = this.getProcessActions();
    const outcomeActions = this.getOutcomeActions();
    
    const processPoints = processActions.reduce((sum, action) => sum + action.points, 0);
    const maxOutcomePoints = outcomeActions.length > 0 
      ? Math.max(...outcomeActions.map(action => action.points))
      : 0;
    
    return processPoints + maxOutcomePoints;
  }

  /**
   * Get action groups for display purposes
   */
  public getActionGroups(): Map<string, ActionGroup> {
    return this.actionGroups;
  }

  /**
   * Checks if a specific action can be selected given current state
   */
  public canSelectAction(actionId: number, currentlySelected: number[]): boolean {
    const action = this.actions.find(a => a.id === actionId);
    if (!action) return false;

    const actionGroupId = (action as any).actionGroupId;
    if (!actionGroupId) return true; // No group restrictions

    const group = this.actionGroups.get(actionGroupId);
    if (!group) return true;

    const currentlySelectedInGroup = group.actions.filter(a => 
      currentlySelected.includes(a.id) && a.id !== actionId
    );

    switch (group.selectionType) {
      case 'single':
      case 'required_single':
        return currentlySelectedInGroup.length === 0;
      case 'multiple':
        return true;
      default:
        return true;
    }
  }

  /**
   * Gets actions that must be deselected if the given action is selected
   */
  public getConflictingActions(actionId: number, currentlySelected: number[]): number[] {
    const action = this.actions.find(a => a.id === actionId);
    if (!action) return [];

    const actionGroupId = (action as any).actionGroupId;
    if (!actionGroupId) return [];

    const group = this.actionGroups.get(actionGroupId);
    if (!group) return [];

    if (group.selectionType === 'single' || group.selectionType === 'required_single') {
      return group.actions
        .filter(a => a.id !== actionId && currentlySelected.includes(a.id))
        .map(a => a.id);
    }

    return [];
  }

  /**
   * Gets summary of action groups for UI display
   */
  public getActionGroupsSummary(): ActionGroup[] {
    return Array.from(this.actionGroups.values());
  }



  /**
   * Validates activity completion readiness
   */
  public canCompleteActivity(executionState: ActionExecutionState): {canComplete: boolean, reason?: string} {
    const validation = this.validateExecution(executionState);
    
    if (!validation.isValid) {
      return {
        canComplete: false,
        reason: validation.errors[0] // Return first error
      };
    }

    // Check if all required single groups have selections
    for (const [groupId, group] of Array.from(this.actionGroups.entries())) {
      if (group.selectionType === 'required_single') {
        const completedInGroup = group.actions.filter((action: ActivityTemplateAction) => 
          executionState.completedActionIds.includes(action.id)
        );
        if (completedInGroup.length === 0) {
          return {
            canComplete: false,
            reason: `Must select exactly one action from group "${groupId}"`
          };
        }
      }
    }

    return { canComplete: true };
  }
}

// Helper function to create validator instance
export function createActionValidator(actions: ActivityTemplateAction[]): ActivityActionValidator {
  return new ActivityActionValidator(actions);
}

import React from 'react';

// React hook for using action validation in components
export function useActionValidation(actions: ActivityTemplateAction[]) {
  const validator = React.useMemo(() => new ActivityActionValidator(actions), [actions]);
  
  return {
    validator,
    validateExecution: (state: ActionExecutionState) => validator.validateExecution(state),
    canSelectAction: (actionId: number, selected: number[]) => validator.canSelectAction(actionId, selected),
    getConflictingActions: (actionId: number, selected: number[]) => validator.getConflictingActions(actionId, selected),
    canCompleteActivity: (state: ActionExecutionState) => validator.canCompleteActivity(state),
    getProcessActions: () => validator.getProcessActions(),
    getOutcomeActions: () => validator.getOutcomeActions(),
    getActionGroups: () => validator.getActionGroupsSummary()
  };
}