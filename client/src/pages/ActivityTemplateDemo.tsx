import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Phone, 
  Settings, 
  CheckCircle, 
  Users, 
  AlertTriangle,
  PlayCircle,
  Target,
  Lightbulb
} from 'lucide-react';
import { EnhancedActivityExecutionModal } from '@/components/activity-templates/EnhancedActivityExecutionModal';
import { useActionValidation } from '@/components/activity-templates/ActionValidationEngine';
import type { ActivityTemplateAction } from '../../../shared/schema';

export default function ActivityTemplateDemo() {
  const [isExecutionModalOpen, setIsExecutionModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);

  // Fetch template with actions (template ID 1 has our demo data)
  const { data: templateData, isLoading } = useQuery({
    queryKey: ['/api/activity-templates/1/actions'],
    queryFn: async () => {
      const response = await fetch('/api/activity-templates/1/actions');
      if (!response.ok) throw new Error('Failed to fetch template actions');
      return response.json();
    }
  });

  const actions: ActivityTemplateAction[] = templateData || [];
  
  const {
    getProcessActions,
    getOutcomeActions,
    getActionGroups,
    validateExecution
  } = useActionValidation(actions);

  const processActions = getProcessActions();
  const outcomeActions = getOutcomeActions();
  const actionGroups = getActionGroups();

  const handleExecuteActivity = () => {
    setSelectedTemplate({
      id: 1,
      name: 'Phone Call Activity',
      actions: actions
    });
    setIsExecutionModalOpen(true);
  };

  const handleActivityComplete = (completedActions: number[], notes: string, totalPoints: number) => {
    console.log('Activity completed:', {
      completedActions,
      notes,
      totalPoints
    });
    
    // Here you would normally save to the backend
    alert(`Activity completed with ${totalPoints} points!\n\nCompleted Actions: ${completedActions.length}\nNotes: ${notes || 'None'}`);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading activity template demo...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
          <Target className="h-8 w-8 text-brand-blue" />
          Enhanced Activity Templates Demo
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Demonstration of the new business logic for activity actions with process/outcome categorization 
          and mutually exclusive action groups for proper lead scoring.
        </p>
      </div>

      {/* Business Logic Explanation */}
      <Card className="border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-brand-blue">
            <Lightbulb className="h-5 w-5" />
            New Business Logic Features
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Settings className="h-4 w-4 text-green-600" />
                Process Actions
              </h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Must be completed for activity to finish</li>
                <li>• Represent workflow steps and procedures</li>
                <li>• Can be marked as required</li>
                <li>• Independent of each other</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-purple-600" />
                Outcome Actions
              </h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Represent results of the activity</li>
                <li>• Can be grouped for mutual exclusivity</li>
                <li>• Only one per group can be selected</li>
                <li>• Drive accurate point scoring</li>
              </ul>
            </div>
          </div>
          
          <Alert>
            <Users className="h-4 w-4" />
            <AlertDescription>
              <strong>Action Groups:</strong> Outcome actions can be grouped (e.g., "call_results") 
              where exactly one action must be selected to prevent conflicting results and 
              ensure accurate lead scoring.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Demo Template Overview */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Process Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Settings className="h-4 w-4 text-green-600" />
              Process Actions ({processActions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {processActions.map(action => (
              <div key={action.id} className="p-3 border rounded-lg bg-green-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h5 className="font-medium text-sm">{action.name}</h5>
                    <p className="text-xs text-gray-600 mt-1">{action.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-green-600">+{action.points}</div>
                    {action.isRequired && (
                      <Badge variant="outline" className="text-xs mt-1">Required</Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Outcome Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-purple-600" />
              Outcome Actions ({outcomeActions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {outcomeActions.map(action => (
              <div key={action.id} className="p-3 border rounded-lg bg-purple-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h5 className="font-medium text-sm">{action.name}</h5>
                    <p className="text-xs text-gray-600 mt-1">{action.description}</p>
                    {(action as any).actionGroupId && (
                      <Badge variant="outline" className="text-xs mt-2 border-blue-300 text-blue-700">
                        <Users className="h-3 w-3 mr-1" />
                        {(action as any).actionGroupId}
                      </Badge>
                    )}
                  </div>
                  <div className="text-right">
                    <div className={`text-sm font-medium ${
                      action.points >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {action.points >= 0 ? '+' : ''}{action.points}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Action Groups */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-blue-600" />
              Action Groups ({actionGroups.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {actionGroups.map(group => (
              <div key={group.id} className="p-3 border rounded-lg bg-blue-50">
                <h5 className="font-medium text-sm">{group.id}</h5>
                <p className="text-xs text-gray-600 mt-1">
                  {group.selectionType === 'required_single' && 'Exactly one must be selected'}
                  {group.selectionType === 'single' && 'Only one can be selected'}
                  {group.selectionType === 'multiple' && 'Multiple can be selected'}
                </p>
                <div className="text-xs text-gray-500 mt-2">
                  {group.actions.length} actions in this group
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Business Logic Examples */}
      <Card className="border-orange-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-orange-600">
            <AlertTriangle className="h-5 w-5" />
            Business Logic Validation Examples
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-semibold text-green-700">✅ Valid Scenarios</h4>
              <div className="space-y-2 text-sm">
                <div className="p-2 bg-green-50 rounded border-l-4 border-green-400">
                  Complete all required process actions + select one outcome from "call_results" group
                </div>
                <div className="p-2 bg-green-50 rounded border-l-4 border-green-400">
                  Process: Prepare agenda, Make call, Update CRM, Schedule follow-up<br/>
                  Outcome: "Call answered - Need acknowledged" (+15 points)
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-semibold text-red-700">❌ Invalid Scenarios</h4>
              <div className="space-y-2 text-sm">
                <div className="p-2 bg-red-50 rounded border-l-4 border-red-400">
                  Skip required process actions (e.g., not updating CRM)
                </div>
                <div className="p-2 bg-red-50 rounded border-l-4 border-red-400">
                  Select multiple outcomes: "Call answered" AND "Call not answered"
                </div>
                <div className="p-2 bg-red-50 rounded border-l-4 border-red-400">
                  Complete activity without selecting any outcome from required group
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Demo Action Button */}
      <div className="text-center">
        <Button 
          onClick={handleExecuteActivity}
          className="bg-brand-blue hover:bg-brand-blue/90 text-lg px-8 py-3"
          size="lg"
        >
          <PlayCircle className="h-5 w-5 mr-2" />
          Try Enhanced Activity Execution
        </Button>
        <p className="text-sm text-gray-600 mt-2">
          Experience the new validation system with process/outcome actions and mutual exclusivity
        </p>
      </div>

      {/* Enhanced Activity Execution Modal */}
      {selectedTemplate && (
        <EnhancedActivityExecutionModal
          isOpen={isExecutionModalOpen}
          onClose={() => setIsExecutionModalOpen(false)}
          onComplete={handleActivityComplete}
          actions={selectedTemplate.actions}
          activityName={selectedTemplate.name}
          leadName="Demo Lead - John Smith"
        />
      )}
    </div>
  );
}