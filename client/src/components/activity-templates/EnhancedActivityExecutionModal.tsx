import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  Settings, 
  Users, 
  AlertTriangle, 
  Info,
  Target,
  Clock
} from 'lucide-react';
import { useActionValidation, type ActionExecutionState } from './ActionValidationEngine';
import type { ActivityTemplateAction } from '../../../../shared/schema';

interface EnhancedActivityExecutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (completedActions: number[], notes: string, totalPoints: number) => void;
  actions: ActivityTemplateAction[];
  activityName: string;
  leadName?: string;
}

export function EnhancedActivityExecutionModal({
  isOpen,
  onClose,
  onComplete,
  actions,
  activityName,
  leadName
}: EnhancedActivityExecutionModalProps) {
  const [selectedActions, setSelectedActions] = useState<number[]>([]);
  const [notes, setNotes] = useState('');

  const {
    validator,
    validateExecution,
    canSelectAction,
    getConflictingActions,
    canCompleteActivity,
    getProcessActions,
    getOutcomeActions,
    getActionGroups
  } = useActionValidation(actions);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedActions([]);
      setNotes('');
    }
  }, [isOpen]);

  const executionState: ActionExecutionState = {
    completedActionIds: selectedActions,
    completedAt: new Date(),
    notes
  };

  const validation = validateExecution(executionState);
  const { canComplete, reason } = canCompleteActivity(executionState);
  
  const processActions = getProcessActions();
  const outcomeActions = getOutcomeActions();
  const actionGroups = getActionGroups();

  const handleActionToggle = (actionId: number) => {
    const isCurrentlySelected = selectedActions.includes(actionId);
    
    if (isCurrentlySelected) {
      // Deselect action
      setSelectedActions(prev => prev.filter(id => id !== actionId));
    } else {
      // Check if action can be selected
      if (!canSelectAction(actionId, selectedActions)) {
        return; // Action cannot be selected due to group constraints
      }

      // Get conflicting actions that need to be deselected
      const conflicting = getConflictingActions(actionId, selectedActions);
      
      // Select new action and deselect conflicting ones
      setSelectedActions(prev => {
        const newSelected = prev.filter(id => !conflicting.includes(id));
        return [...newSelected, actionId];
      });
    }
  };

  const handleComplete = () => {
    if (canComplete) {
      onComplete(selectedActions, notes, validation.totalPoints);
      onClose();
    }
  };

  const renderActionCard = (action: ActivityTemplateAction, isProcessAction: boolean) => {
    const isSelected = selectedActions.includes(action.id);
    const canSelect = canSelectAction(action.id, selectedActions);
    const actionGroupId = (action as any).actionGroupId;
    
    return (
      <Card 
        key={action.id}
        className={`cursor-pointer transition-all ${
          isSelected 
            ? 'ring-2 ring-blue-500 bg-blue-50' 
            : canSelect 
              ? 'hover:bg-gray-50' 
              : 'opacity-50 cursor-not-allowed'
        }`}
        onClick={() => canSelect && handleActionToggle(action.id)}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={isSelected}
              disabled={!canSelect}
              className="mt-1"
            />
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h4 className="font-medium">{action.name}</h4>
                <div className="flex items-center gap-1">
                  {isProcessAction ? (
                    <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                      <Settings className="h-3 w-3 mr-1" />
                      Process
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-purple-100 text-purple-700 text-xs">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Outcome
                    </Badge>
                  )}
                  {action.isRequired && (
                    <Badge variant="outline" className="text-xs border-orange-300 text-orange-700">
                      Required
                    </Badge>
                  )}
                  {actionGroupId && (
                    <Badge variant="outline" className="text-xs border-blue-300 text-blue-700">
                      <Users className="h-3 w-3 mr-1" />
                      {actionGroupId}
                    </Badge>
                  )}
                </div>
              </div>
              
              {action.description && (
                <p className="text-sm text-gray-600 mb-2">{action.description}</p>
              )}
              
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${
                  action.points >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {action.points >= 0 ? '+' : ''}{action.points} points
                </span>
                
                {actionGroupId && (
                  <span className="text-xs text-gray-500">
                    Group: {actionGroupId}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-brand-blue" />
            Execute Activity: {activityName}
          </DialogTitle>
          {leadName && (
            <p className="text-sm text-gray-600">Lead: {leadName}</p>
          )}
        </DialogHeader>

        <div className="space-y-6">
          {/* Activity Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-3 rounded-lg">
              <div className="text-sm text-gray-600">Total Points</div>
              <div className="text-xl font-bold text-brand-blue">{validation.totalPoints}</div>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <div className="text-sm text-gray-600">Process Actions</div>
              <div className="text-xl font-bold text-green-600">{processActions.length}</div>
            </div>
            <div className="bg-purple-50 p-3 rounded-lg">
              <div className="text-sm text-gray-600">Outcome Actions</div>
              <div className="text-xl font-bold text-purple-600">{outcomeActions.length}</div>
            </div>
            <div className="bg-orange-50 p-3 rounded-lg">
              <div className="text-sm text-gray-600">Selected</div>
              <div className="text-xl font-bold text-orange-600">{selectedActions.length}</div>
            </div>
          </div>

          {/* Validation Messages */}
          {validation.errors.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {validation.errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {validation.warnings.length > 0 && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {validation.warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Action Groups Info */}
          {actionGroups.length > 0 && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Action Groups
              </h4>
              <div className="space-y-2">
                {actionGroups.map(group => (
                  <div key={group.id} className="text-sm">
                    <span className="font-medium">{group.id}</span>: {' '}
                    {group.selectionType === 'required_single' && 'Exactly one must be selected'}
                    {group.selectionType === 'single' && 'Only one can be selected'}
                    {group.selectionType === 'multiple' && 'Multiple can be selected'}
                    <span className="text-gray-600 ml-2">
                      ({group.actions.length} actions)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Process Actions */}
          {processActions.length > 0 && (
            <div>
              <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                <Settings className="h-5 w-5 text-green-600" />
                Process Actions
                <Badge variant="outline" className="text-xs">
                  Steps that must be done
                </Badge>
              </h3>
              <div className="space-y-3">
                {processActions.map(action => renderActionCard(action, true))}
              </div>
            </div>
          )}

          {/* Outcome Actions */}
          {outcomeActions.length > 0 && (
            <div>
              <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-purple-600" />
                Outcome Actions
                <Badge variant="outline" className="text-xs">
                  Results of the activity
                </Badge>
              </h3>
              <div className="space-y-3">
                {outcomeActions.map(action => renderActionCard(action, false))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Activity Notes (Optional)
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes about this activity execution..."
              rows={3}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleComplete}
              disabled={!canComplete}
              className="bg-brand-blue hover:bg-brand-blue/90"
            >
              <Clock className="h-4 w-4 mr-2" />
              Complete Activity ({validation.totalPoints} points)
            </Button>
          </div>
          
          {!canComplete && reason && (
            <p className="text-sm text-red-600 text-center">
              {reason}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}