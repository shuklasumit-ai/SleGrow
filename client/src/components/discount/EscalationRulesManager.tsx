import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle,
  Clock,
  DollarSign,
  Shield,
  Target,
  Users
} from 'lucide-react';

interface EscalationRule {
  id: number;
  name: string;
  trigger: 'discount_amount_threshold' | 'approval_time_overdue' | 'role_limit_exceeded';
  threshold: number;
  escalationHours: number;
  escalateTo: 'senior_management' | 'department_head' | 'regional_manager';
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface EscalationRulesManagerProps {
  className?: string;
}

export function EscalationRulesManager({ className }: EscalationRulesManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingRule, setEditingRule] = useState<EscalationRule | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    trigger: 'discount_amount_threshold' as const,
    threshold: 0,
    escalationHours: 24,
    escalateTo: 'senior_management' as const,
    isActive: true
  });

  // Fetch escalation rules
  const { data: escalationRules = [], isLoading } = useQuery({
    queryKey: ['escalation-rules'],
    queryFn: () => apiRequest('/api/discount-management/reports/escalation-rules')
  });

  // Create/Update rule mutation
  const saveRuleMutation = useMutation({
    mutationFn: (ruleData: Partial<EscalationRule>) => {
      if (editingRule) {
        return apiRequest(`/api/discount-management/reports/escalation-rules/${editingRule.id}`, {
          method: 'PUT',
          body: JSON.stringify(ruleData),
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return apiRequest('/api/discount-management/reports/escalation-rules', {
          method: 'POST',
          body: JSON.stringify(ruleData),
          headers: { 'Content-Type': 'application/json' }
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalation-rules'] });
      handleCloseDialog();
      toast({ 
        title: editingRule ? 'Escalation rule updated' : 'Escalation rule created',
        description: 'The escalation rule has been saved successfully'
      });
    },
    onError: () => {
      toast({ 
        title: 'Error saving escalation rule', 
        variant: 'destructive' 
      });
    }
  });

  // Delete rule mutation
  const deleteRuleMutation = useMutation({
    mutationFn: (ruleId: number) => 
      apiRequest(`/api/discount-management/reports/escalation-rules/${ruleId}`, {
        method: 'DELETE'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalation-rules'] });
      toast({ title: 'Escalation rule deleted successfully' });
    },
    onError: () => {
      toast({ 
        title: 'Error deleting escalation rule', 
        variant: 'destructive' 
      });
    }
  });

  const handleCloseDialog = () => {
    setShowCreateDialog(false);
    setEditingRule(null);
    setFormData({
      name: '',
      trigger: 'discount_amount_threshold',
      threshold: 0,
      escalationHours: 24,
      escalateTo: 'senior_management',
      isActive: true
    });
  };

  const handleEditRule = (rule: EscalationRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      trigger: rule.trigger,
      threshold: rule.threshold,
      escalationHours: rule.escalationHours,
      escalateTo: rule.escalateTo,
      isActive: rule.isActive
    });
    setShowCreateDialog(true);
  };

  const handleSaveRule = () => {
    if (!formData.name.trim()) {
      toast({ title: 'Please enter a rule name', variant: 'destructive' });
      return;
    }

    saveRuleMutation.mutate(formData);
  };

  const handleDeleteRule = (ruleId: number) => {
    if (confirm('Are you sure you want to delete this escalation rule?')) {
      deleteRuleMutation.mutate(ruleId);
    }
  };

  const getTriggerIcon = (trigger: string) => {
    switch (trigger) {
      case 'discount_amount_threshold':
        return <DollarSign className="h-4 w-4" />;
      case 'approval_time_overdue':
        return <Clock className="h-4 w-4" />;
      case 'role_limit_exceeded':
        return <Shield className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getTriggerLabel = (trigger: string) => {
    switch (trigger) {
      case 'discount_amount_threshold':
        return 'Amount Threshold';
      case 'approval_time_overdue':
        return 'Time Overdue';
      case 'role_limit_exceeded':
        return 'Role Limit Exceeded';
      default:
        return trigger;
    }
  };

  const getEscalateToLabel = (escalateTo: string) => {
    switch (escalateTo) {
      case 'senior_management':
        return 'Senior Management';
      case 'department_head':
        return 'Department Head';
      case 'regional_manager':
        return 'Regional Manager';
      default:
        return escalateTo;
    }
  };

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Escalation Rules Management
            </CardTitle>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rule
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingRule ? 'Edit Escalation Rule' : 'Create Escalation Rule'}
                  </DialogTitle>
                  <DialogDescription>
                    Configure automatic escalation rules for discount approvals
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="ruleName">Rule Name</Label>
                    <Input
                      id="ruleName"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., High Value Discount Escalation"
                    />
                  </div>

                  <div>
                    <Label htmlFor="trigger">Trigger Condition</Label>
                    <Select
                      value={formData.trigger}
                      onValueChange={(value: any) => setFormData({ ...formData, trigger: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="discount_amount_threshold">Amount Threshold</SelectItem>
                        <SelectItem value="approval_time_overdue">Time Overdue</SelectItem>
                        <SelectItem value="role_limit_exceeded">Role Limit Exceeded</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="threshold">
                      Threshold {formData.trigger === 'discount_amount_threshold' ? '($)' : 
                               formData.trigger === 'approval_time_overdue' ? '(hours)' : '(%)'}
                    </Label>
                    <Input
                      id="threshold"
                      type="number"
                      value={formData.threshold}
                      onChange={(e) => setFormData({ ...formData, threshold: parseFloat(e.target.value) || 0 })}
                      placeholder={formData.trigger === 'discount_amount_threshold' ? '10000' : 
                                  formData.trigger === 'approval_time_overdue' ? '48' : '15'}
                    />
                  </div>

                  <div>
                    <Label htmlFor="escalationHours">Escalation Delay (hours)</Label>
                    <Input
                      id="escalationHours"
                      type="number"
                      value={formData.escalationHours}
                      onChange={(e) => setFormData({ ...formData, escalationHours: parseInt(e.target.value) || 0 })}
                      placeholder="24"
                    />
                  </div>

                  <div>
                    <Label htmlFor="escalateTo">Escalate To</Label>
                    <Select
                      value={formData.escalateTo}
                      onValueChange={(value: any) => setFormData({ ...formData, escalateTo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="senior_management">Senior Management</SelectItem>
                        <SelectItem value="department_head">Department Head</SelectItem>
                        <SelectItem value="regional_manager">Regional Manager</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                    />
                    <Label htmlFor="isActive">Active</Label>
                  </div>
                </div>
                
                <DialogFooter>
                  <Button variant="outline" onClick={handleCloseDialog}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveRule} disabled={saveRuleMutation.isPending}>
                    {editingRule ? 'Update Rule' : 'Create Rule'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading escalation rules...</div>
          ) : escalationRules.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No escalation rules configured</p>
              <p className="text-sm">Create rules to automatically escalate discount approvals based on criteria.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule Name</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Threshold</TableHead>
                  <TableHead>Escalation Delay</TableHead>
                  <TableHead>Escalate To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {escalationRules.map((rule: EscalationRule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-medium">{rule.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getTriggerIcon(rule.trigger)}
                        {getTriggerLabel(rule.trigger)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {rule.trigger === 'discount_amount_threshold' && `$${rule.threshold.toLocaleString()}`}
                      {rule.trigger === 'approval_time_overdue' && `${rule.threshold}h`}
                      {rule.trigger === 'role_limit_exceeded' && `${rule.threshold}%`}
                    </TableCell>
                    <TableCell>{rule.escalationHours}h</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {getEscalateToLabel(rule.escalateTo)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={rule.isActive ? "default" : "secondary"}>
                        {rule.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditRule(rule)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}