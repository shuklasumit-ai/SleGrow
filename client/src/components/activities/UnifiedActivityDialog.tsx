/**
 * UNIFIED ACTIVITY DIALOG - THE HEART OF LEAD MANAGEMENT
 * 
 * This is the single, centralized dialog for ALL activity operations in LeadNexus CRM.
 * 
 * Critical Email Activity Workflow:
 * 1. Email Activity is special - automatically finds and loads default Email template
 * 2. Template structure becomes the activity form (no separate template selection step)
 * 3. Action Points management after activity completion
 * 4. Single source of truth for activity creation, editing, and execution
 * 
 * DO NOT create additional activity dialogs. This component handles everything.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// UI Components
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';

// Icons
import { 
  ArrowLeft, 
  ArrowRight, 
  Save, 
  Loader2, 
  Mail, 
  Phone, 
  Calendar, 
  CheckSquare, 
  MessageCircle, 
  UserCheck, 
  Monitor, 
  FileText,
  AlertTriangle,
  AlertCircle,
  Target,
  CheckCircle
} from 'lucide-react';

// Types and validation
import { 
  ActivityTypeCode,
  ActivityTemplate,
  ActivityMetadata,
  getDefaultTemplateForActivityType,
  validateActivityData,
} from '@shared/activity-models';
import { ObjectUploader } from '@/components/ObjectUploader';
import { apiRequest } from '@/lib/queryClient';
import { DynamicFieldRenderer } from '@/components/form-fields/DynamicFieldRenderer';
import { TemplateRenderer } from '@/components/form-fields/TemplateRenderer';
import { EmailPreview } from '@/components/activities/EmailPreview';
import { useToast } from '@/hooks/use-toast';

// Icon mapping for dynamic activity types from Master Data
const ICON_MAP: Record<string, any> = {
  Mail: Mail,
  Phone: Phone,
  Calendar: Calendar,
  Users: Calendar, // Meeting alternative
  CheckSquare: CheckSquare,
  MessageCircle: MessageCircle,
  Clock: MessageCircle, // Follow-up alternative  
  FileText: FileText,
  Monitor: Monitor,
  Target: Target,
  CheckCircle: CheckCircle,
};

// Helper function to get icon component from string
const getIconComponent = (iconName: string) => {
  return ICON_MAP[iconName] || FileText; // Default to FileText
};

// Helper function to generate color classes from hex color
const getColorClasses = (hexColor: string) => {
  const colorMap: Record<string, string> = {
    '#3b82f6': 'bg-blue-100 text-blue-800',
    '#10b981': 'bg-green-100 text-green-800', 
    '#8b5cf6': 'bg-purple-100 text-purple-800',
    '#f59e0b': 'bg-orange-100 text-orange-800',
    '#ef4444': 'bg-red-100 text-red-800',
    '#6b7280': 'bg-gray-100 text-gray-800',
  };
  return colorMap[hexColor] || 'bg-gray-100 text-gray-800';
};

// Workflow Steps (Action Points removed from creation - only for completion)
type WorkflowStep = 'type' | 'form';

interface UnifiedActivityDialogProps {
  isOpen: boolean;
  onClose: () => void;
  leadId: string;
  mode?: 'create' | 'edit';
  activityId?: number;
  existingActivity?: any; // For custom activities passed as prop
  onSuccess?: () => void;
  initialActivityType?: string; // For quick actions - skip activity selection
}

export function UnifiedActivityDialog({
  isOpen,
  onClose,
  leadId,
  mode = 'create',
  activityId,
  existingActivity: existingActivityProp,
  onSuccess,
  initialActivityType,
}: UnifiedActivityDialogProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // ================================
  // STATE MANAGEMENT
  // ================================
  const [currentStep, setCurrentStep] = useState<WorkflowStep>(initialActivityType ? 'form' : 'type');
  const [selectedActivityType, setSelectedActivityType] = useState<string | null>(initialActivityType || null);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [templateData, setTemplateData] = useState<Record<string, any>>({});
  const [attachments, setAttachments] = useState<Array<{ id: string; name: string; url: string }>>([]);
  const [actionSelections, setActionSelections] = useState<Record<string, any>>({});
  const [isCompletingActivity, setIsCompletingActivity] = useState(false);

  // Form validation schema
  const formSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().optional(),
    status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).default('pending'),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    scheduledDate: z.string().optional(),
    templateData: z.record(z.any()).optional(),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'pending',
      priority: 'medium',
      templateData: {},
    },
  });

  // ================================
  // API QUERIES
  // ================================

  // Fetch activity types  
  const { data: activityTypes = [] } = useQuery({
    queryKey: ['/api/activity-types'],
    enabled: isOpen,
  });

  // Fetch lead data for auto-population (EMAIL activities)
  const { data: leadData } = useQuery({
    queryKey: ['/api/leads', leadId],
    queryFn: () => apiRequest(`/api/leads/${leadId}`),
    enabled: isOpen && !!leadId,
  });

  // Fetch email templates for EMAIL activities
  const { data: emailTemplates = [] } = useQuery({
    queryKey: ['/api/email-templates'],
    enabled: isOpen && selectedActivityType === 'EMAIL',
  });

  // Fetch default template for selected activity type (ALL ACTIVITIES - NOT JUST EMAIL)
  const { data: defaultTemplate, isLoading: isLoadingTemplate } = useQuery({
    queryKey: ['/api/activity-templates/default', selectedActivityType],
    enabled: !!selectedActivityType && activityTypes.length > 0,
    queryFn: async () => {
      console.log('🔍 Loading default template for activity type:', selectedActivityType);
      const activityType = activityTypes.find((type: any) => type.code === selectedActivityType);
      if (!activityType) {
        console.log('❌ Activity type not found:', selectedActivityType);
        return null;
      }
      
      console.log('🚀 Fetching template for activity type ID:', activityType.id);
      const response = await fetch(`/api/activity-templates/default/${activityType.id}`);
      if (!response.ok) {
        console.log('❌ Template fetch failed:', response.status);
        return null;
      }
      const template = await response.json();
      console.log('✅ Template loaded:', template.name, 'with data:', template.templateData);
      return template;
    },
  });

  // Fetch existing activity data for editing (VIEW/EDIT mode) - only for configured activities
  const { data: existingActivityFromQuery } = useQuery({
    queryKey: ['/api/activities', activityId],
    queryFn: () => apiRequest(`/api/activities/${activityId}`),
    enabled: isOpen && !!activityId && mode === 'edit' && !existingActivityProp,
  });
  
  // Use prop data for custom activities, query data for configured activities
  const existingActivity = existingActivityProp || existingActivityFromQuery;

  // Fetch template actions for activity completion (Action Points)
  const { data: templateActions = [] } = useQuery({
    queryKey: ['/api/activity-templates', selectedTemplate?.id, 'actions'],
    queryFn: () => apiRequest(`/api/activity-templates/${selectedTemplate?.id}/actions`),
    enabled: !!selectedTemplate?.id && selectedActivityType !== null,
  });

  // NOTE: Template actions query removed - Action Points only used after completion

  // ================================
  // MUTATIONS
  // ================================

  // EMAIL SENDING MUTATION
  const sendEmailMutation = useMutation({
    mutationFn: (emailData: any) => 
      apiRequest('/api/emails/send', {
        method: 'POST',
        body: JSON.stringify(emailData),
      }),
    onSuccess: () => {
      toast({
        title: 'Email Sent',
        description: 'Email sent successfully and activity recorded',
      });
      handleClose();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: 'Email Failed',
        description: error.message || 'Failed to send email',
        variant: 'destructive',
      });
    },
  });

  const createActivityMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema> & { templateData?: Record<string, any> }) => {
      return apiRequest('/api/activities', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          leadId: parseInt(leadId),
          templateId: selectedTemplate?.id,
          templateData,
          activityTypeId: activityTypes.find((type: any) => type.code === selectedActivityType)?.id,
        }),
      });
    },
    onSuccess: () => {
      // Invalidate all relevant activity queries
      queryClient.invalidateQueries({ queryKey: ['/api/activities'] });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}/activities`] });
      queryClient.invalidateQueries({ queryKey: ['/api/leads', leadId, 'activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/leads', leadId] });
      
      onSuccess?.();
      toast({
        title: 'Activity Created',
        description: 'Activity has been created successfully',
      });
      handleClose();
    },
  });

  // ACTIVITY COMPLETION MUTATION (Action Points Processing)
  const completeActivityMutation = useMutation({
    mutationFn: async ({ activityId, actionSelections }: { activityId: string; actionSelections: Record<string, any> }) => {
      return apiRequest(`/api/activities/${activityId}/complete`, {
        method: 'POST',
        body: JSON.stringify({
          actionSelections,
          completedAt: new Date().toISOString(),
        }),
      });
    },
    onSuccess: (data) => {
      // Invalidate all relevant activity queries
      queryClient.invalidateQueries({ queryKey: ['/api/activities'] });
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}/activities`] });
      queryClient.invalidateQueries({ queryKey: ['/api/leads', leadId, 'activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manual-progression/lead-tracking'] });
      
      toast({
        title: 'Activity Completed',
        description: `Activity completed successfully! Awarded ${data.totalPoints || 0} points.`,
      });
      handleClose();
    },
    onError: (error) => {
      console.error('Activity completion failed:', error);
      toast({
        title: 'Completion Failed',
        description: 'Failed to complete activity. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // ================================
  // EFFECTS
  // ================================

  // Auto-load default template when activity type is selected (CRITICAL FOR EMAIL)
  useEffect(() => {
    if (selectedActivityType && defaultTemplate) {
      console.log('Auto-loading default template for', selectedActivityType, defaultTemplate);
      setSelectedTemplate(defaultTemplate);
      
      // Initialize template data with default values
      const initialData: Record<string, any> = {};
      if (defaultTemplate.templateData?.fields) {
        defaultTemplate.templateData.fields.forEach((field: any) => {
          if (field.defaultValue !== undefined && field.defaultValue !== '') {
            initialData[field.id] = field.defaultValue;
          }
        });
      }

      // Special initialization for EMAIL activities
      if (selectedActivityType === 'EMAIL' && leadData) {
        // Handle case where leadData might be an array
        let currentLead = leadData;
        if (Array.isArray(leadData)) {
          currentLead = leadData.find(lead => lead.id === parseInt(leadId));
        }

        // Auto-populate To field with lead contact email
        const leadEmail = currentLead?.email || '';
        if (leadEmail) {
          initialData['internal_notes'] = leadEmail; // Primary Email (To List) field
        }

        // If "Use Email from Template" is checked by default, auto-load first template
        if (initialData['1755006778597'] && emailTemplates && (emailTemplates as any[]).length > 0) {
          // Auto-select first available email template
          const firstTemplate = (emailTemplates as any[])[0];
          if (firstTemplate) {
            initialData['1755006782622'] = firstTemplate.id;
            
            // Auto-populate content fields
            const replacedHtmlContent = replaceDynamicFields(
              firstTemplate.htmlContent || '',
              currentLead,
              firstTemplate
            );
            const replacedTextContent = replaceDynamicFields(
              firstTemplate.textContent || '',
              currentLead,
              firstTemplate
            );
            
            initialData['1755007108380'] = replacedHtmlContent; // HTML Content
            initialData['1755007059587'] = replacedTextContent; // Text Content
            initialData['email_subject'] = replaceDynamicFields(
              firstTemplate.subject || '',
              currentLead,
              firstTemplate
            );
          }
        }
      }

      setTemplateData(initialData);
      
      // Move to form step automatically for EMAIL
      if (selectedActivityType === 'EMAIL') {
        setCurrentStep('form');
      }
    }
  }, [selectedActivityType, defaultTemplate, leadData, emailTemplates]);

  // Handle case when no default template is found - create fallback template
  useEffect(() => {
    if (selectedActivityType && !defaultTemplate && !isLoadingTemplate && activityTypes.length > 0) {
      console.log('🔄 No default template found for', selectedActivityType, '- creating fallback template');
      
      // Create a minimal fallback template
      const fallbackTemplate = {
        id: -1,
        name: `${selectedActivityType} Activity`,
        description: `Quick ${selectedActivityType.toLowerCase()} activity`,
        templateData: {
          fields: [
            {
              id: 'notes',
              name: 'notes',
              label: 'Notes',
              type: 'textarea',
              placeholder: `Enter ${selectedActivityType.toLowerCase()} notes...`,
              required: false,
              defaultValue: '',
              width: 'full'
            },
            {
              id: 'internal_notes', 
              name: 'internal_notes',
              label: 'Internal Notes',
              type: 'textarea',
              placeholder: 'Internal notes (optional)',
              required: false,
              defaultValue: '',
              width: 'full'
            }
          ]
        }
      };

      setSelectedTemplate(fallbackTemplate);
      setTemplateData({
        notes: '',
        internal_notes: ''
      });
      
      console.log('✅ Fallback template created for', selectedActivityType);
    }
  }, [selectedActivityType, defaultTemplate, isLoadingTemplate, activityTypes]);

  // Initialize dialog when opened with initialActivityType
  useEffect(() => {
    if (isOpen && initialActivityType) {
      console.log('🚀 Quick Action: Opening dialog with initial activity type:', initialActivityType);
      setSelectedActivityType(initialActivityType);
      setCurrentStep('form');
    }
  }, [isOpen, initialActivityType]);

  // Initialize form data for editing mode
  useEffect(() => {
    if (existingActivity && mode === 'edit' && isOpen) {
      console.log('🔧 Initializing edit mode with existing activity:', existingActivity);
      
      // Reset form with existing data
      form.reset({
        title: existingActivity.title || '',
        description: existingActivity.description || '',
      });
      
      // Set template data
      setTemplateData(existingActivity.templateData || {});
      
      // Set activity type and template
      if (existingActivity.activityType) {
        setSelectedActivityType(existingActivity.activityType.code || existingActivity.activityType);
        
        // Load template if available
        if (existingActivity.template) {
          setSelectedTemplate({
            id: existingActivity.templateId,
            name: existingActivity.template.name || 'Activity Template',
            description: existingActivity.template.description || '',
            templateData: existingActivity.template.templateData || { fields: [] }
          });
        }
        
        // Skip type selection and go directly to form for completion workflow
        setCurrentStep('form');
        setIsCompletingActivity(true); // Enable completion mode for edit
      } else if (existingActivity.activityType) {
        // Handle case where activityType is a string
        setSelectedActivityType(existingActivity.activityType);
        setCurrentStep('form');
        setIsCompletingActivity(true);
      }
      
      // Load existing action selections if available
      if (existingActivity.actionExecutionData?.actionSelections) {
        setActionSelections(existingActivity.actionExecutionData.actionSelections);
      }
    }
  }, [existingActivity, mode, isOpen, form]);

  // ================================
  // HANDLERS
  // ================================

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const resetForm = () => {
    form.reset();
    setSelectedActivityType(initialActivityType || null);
    setSelectedTemplate(null);
    setTemplateData({});
    setAttachments([]);
    setActionSelections({});
    setIsCompletingActivity(false);
    setCurrentStep(initialActivityType ? 'form' : 'type');
  };

  const handleActivityTypeSelect = (activityTypeCode: string) => {
    setSelectedActivityType(activityTypeCode);
    console.log('Selected activity type:', activityTypeCode);
  };

  const handleTemplateDataChange = (fieldId: string, value: any) => {
    console.log('🔄 Template data change:', fieldId, value);
    setTemplateData(prev => {
      const newData = {
        ...prev,
        [fieldId]: value,
      };
      console.log('📝 Updated template data:', newData);
      return newData;
    });

    // Special handling for EMAIL activities - email template selection
    if (selectedActivityType === 'EMAIL' && fieldId === '1755006782622' && value) {
      handleEmailTemplateSelection(value);
    }
  };

  // EMAIL TEMPLATE EXECUTION FUNCTIONALITY
  const handleEmailTemplateSelection = async (emailTemplateId: string | number) => {
    if (!emailTemplateId || selectedActivityType !== 'EMAIL') return;

    try {
      // Find selected email template
      const selectedEmailTemplate = emailTemplates.find(
        (template: any) => template.id === parseInt(emailTemplateId.toString())
      );

      if (!selectedEmailTemplate) return;

      console.log('🔥 EMAIL TEMPLATE SELECTED:', selectedEmailTemplate);

      // Replace dynamic fields with actual data
      const replacedContent = replaceDynamicFields(
        selectedEmailTemplate.htmlContent || selectedEmailTemplate.textContent || '',
        leadData,
        selectedEmailTemplate
      );

      const replacedTextContent = replaceDynamicFields(
        selectedEmailTemplate.textContent || '',
        leadData,
        selectedEmailTemplate
      );

      // Auto-populate template fields
      setTemplateData(prev => ({
        ...prev,
        // Populate HTML content field if exists
        '1755007108380': replacedContent, // HTML Content field (with replaced variables)
        // Populate Text content field if exists  
        '1755007059587': replacedTextContent, // Text Content field
        // Auto-populate To field with lead contact  
        'internal_notes': (Array.isArray(leadData) ? leadData.find(l => l.id === parseInt(leadId))?.email : leadData?.email) || '',
        // Auto-populate subject if there's a subject field
        'email_subject': replaceDynamicFields(selectedEmailTemplate.subject || '', leadData, selectedEmailTemplate)
      }));

      console.log('✅ Email template content loaded and fields populated');

    } catch (error) {
      console.error('Error loading email template:', error);
    }
  };

  // Replace dynamic template fields with actual values
  const replaceDynamicFields = (content: string, leadData: any, templateData: any) => {
    if (!content || !leadData) {
      console.log('⚠️ Missing content or leadData:', { content: !!content, leadData: !!leadData });
      return content;
    }

    // Handle case where leadData might be an array (find the right lead by leadId)
    let currentLead = leadData;
    if (Array.isArray(leadData)) {
      currentLead = leadData.find(lead => lead.id === parseInt(leadId));
      console.log('🔧 Found current lead from array:', currentLead);
    }

    if (!currentLead) {
      console.log('⚠️ Could not find current lead in data:', leadData);
      return content;
    }

    let replacedContent = content;
    console.log('🔧 REPLACING FIELDS in content:', content);
    console.log('🔧 Using lead data:', currentLead);

    // Lead field replacements (matching actual API structure)
    if (currentLead.name) {
      console.log('→ Replacing {{leads.name}} with:', currentLead.name);
      replacedContent = replacedContent.replace(/\{\{leads\.name\}\}/g, currentLead.name);
    }
    if (currentLead.leadId) {
      console.log('→ Replacing {{leads.id}} with:', currentLead.leadId);
      replacedContent = replacedContent.replace(/\{\{leads\.id\}\}/g, currentLead.leadId);
    }
    if (currentLead.email) {
      console.log('→ Replacing {{leads.email}} with:', currentLead.email);
      replacedContent = replacedContent.replace(/\{\{leads\.email\}\}/g, currentLead.email);
    }

    // Contact field replacements (lead data is the contact in this structure)
    if (currentLead.name) {
      // Split name into first and last name
      const nameParts = currentLead.name.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      console.log('→ Replacing {{contacts.firstName}} with:', firstName);
      replacedContent = replacedContent.replace(/\{\{contacts\.firstName\}\}/g, firstName);
      
      if (lastName) {
        console.log('→ Replacing {{contacts.lastName}} with:', lastName);
        replacedContent = replacedContent.replace(/\{\{contacts\.lastName\}\}/g, lastName);
      }
    }
    
    if (currentLead.email) {
      console.log('→ Replacing {{contacts.email}} with:', currentLead.email);
      replacedContent = replacedContent.replace(/\{\{contacts\.email\}\}/g, currentLead.email);
    }
    
    if (currentLead.phone) {
      console.log('→ Replacing {{contacts.phone}} with:', currentLead.phone);
      replacedContent = replacedContent.replace(/\{\{contacts\.phone\}\}/g, currentLead.phone);
    }

    // Account field replacements (company field in lead data)
    if (currentLead.company) {
      console.log('→ Replacing {{accounts.name}} with:', currentLead.company);
      replacedContent = replacedContent.replace(/\{\{accounts\.name\}\}/g, currentLead.company);
    }

    console.log('✨ FINAL REPLACED CONTENT:', replacedContent);
    return replacedContent;
  };

  const handleSubmit = (data: z.infer<typeof formSchema>) => {
    console.log('Submitting activity:', { data, templateData });
    createActivityMutation.mutate({
      ...data,
      templateData,
    });
  };

  const handleSendEmail = () => {
    if (selectedActivityType !== 'EMAIL') return;

    // Prepare email data from template fields
    const emailData = {
      leadId: parseInt(leadId),
      to: templateData['internal_notes'] || '', // Primary Email (To List)
      cc: templateData['1755006979148'] || '', // CC: Email IDs to Copy
      bcc: templateData['1755006985165'] || '', // BCC field (if exists)
      subject: templateData['email_subject'] || templateData['1755006979148'] || 'Email from CRM', // Use processed subject
      htmlContent: templateData['1755007108380'] || '',
      textContent: templateData['1755007059587'] || '',
      emailType: templateData['email_type'] || 'HTML Email',
      // Also create activity record
      activityData: {
        leadId: parseInt(leadId),
        activityTypeCode: selectedActivityType,
        templateId: selectedTemplate?.id,
        templateData,
        title: `Email: ${templateData['email_subject'] || templateData['1755006979148'] || 'Email Activity'}`,
        description: 'Email sent via CRM system',
        status: 'completed',
        priority: 'medium',
        activityTypeId: activityTypes.find((type: any) => type.code === selectedActivityType)?.id,
      }
    };

    console.log('🚀 Sending email with data:', emailData);
    sendEmailMutation.mutate(emailData);
  };

  const handleCompleteActivity = () => {
    if (!existingActivity?.id) return;
    
    console.log('🎯 Completing activity with action selections:', actionSelections);
    console.log('🔍 Activity ID for completion:', existingActivity.id);
    
    // Use the activity ID as-is since custom activities already have the correct format
    completeActivityMutation.mutate({
      activityId: existingActivity.id,
      actionSelections,
    });
  };

  // ================================
  // RENDER FUNCTIONS
  // ================================

  const renderActivityTypeSelection = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Select Activity Type
        </h3>
        <p className="text-sm text-gray-600">
          Choose the type of activity you want to create
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {activityTypes.map((activityType: any) => {
          const IconComponent = getIconComponent(activityType.icon);
          const colorClasses = getColorClasses(activityType.color);

          return (
            <Card
              key={activityType.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedActivityType === activityType.code
                  ? 'ring-2 ring-blue-500 bg-blue-50'
                  : 'hover:bg-gray-50'
              }`}
              onClick={() => handleActivityTypeSelect(activityType.code)}
            >
              <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                <div className={`p-3 rounded-lg mb-3 ${colorClasses}`}>
                  <IconComponent className="h-6 w-6" />
                </div>
                <h4 className="font-medium text-gray-900 mb-1">{activityType.name}</h4>
                <p className="text-xs text-gray-500">{activityType.description}</p>
                {/* Badge for System vs User-defined */}
                <div className="mt-2">
                  <Badge variant={activityType.isSystemDefined ? "default" : "secondary"} className="text-xs">
                    {activityType.isSystemDefined ? "System" : "Custom"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button 
          onClick={() => setCurrentStep('form')} 
          disabled={!selectedActivityType}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  const renderActivityForm = () => {
    if (!selectedTemplate || isLoadingTemplate) {
      return (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          <span className="ml-2 text-gray-600">Loading template...</span>
        </div>
      );
    }

    // Extract template structure - Activity templates use 'fields' directly, form templates use 'sections'
    const templateSections = selectedTemplate.templateData?.sections || [];
    const templateFields = selectedTemplate.templateData?.fields || [];

    // Template structure debugging removed - issue resolved
    
    // Section structure debugging removed - issue resolved

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCurrentStep('type')}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
              {selectedActivityType && (
                <>
                  {(() => {
                    const currentActivityType = activityTypes.find((type: any) => type.code === selectedActivityType);
                    if (!currentActivityType) return null;
                    
                    const IconComponent = getIconComponent(currentActivityType.icon);
                    const colorClasses = getColorClasses(currentActivityType.color);
                    
                    return (
                      <>
                        <div className={`p-2 rounded-lg ${colorClasses}`}>
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            Create {currentActivityType.name}
                          </h3>
                          <p className="text-sm text-gray-600">Using: {selectedTemplate.name}</p>
                        </div>
                      </>
                    );
                  })()}
                </>
              )}
            </div>
            <Badge variant="outline">{selectedActivityType}</Badge>
          </div>

          {/* Basic Activity Information */}
          <Card>
            <CardHeader>
              <CardTitle>Activity Details</CardTitle>
              <CardDescription>
                Basic information for this activity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter activity title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter activity description" rows={3} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Template-Specific Fields using Common Template Renderer */}
          <Card>
            <CardHeader>
              <CardTitle>{selectedTemplate.name} Details</CardTitle>
              <CardDescription>
                {selectedTemplate.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Use the common TemplateRenderer for consistent rendering */}
              {templateSections.length > 0 ? (
                <TemplateRenderer
                  template={{
                    name: selectedTemplate.name,
                    description: selectedTemplate.description,
                    sections: templateSections
                  }}
                  data={templateData}
                  onChange={handleTemplateDataChange}
                  leadData={leadData}
                  mode="edit"
                  showSectionCards={false}
                />
              ) : templateFields.length > 0 ? (
                /* Render flat field structure if no sections (activity-based templates) */
                <div className="space-y-4">
                  {templateFields.map((field: any) => (
                    <div key={field.id} className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </label>
                      <DynamicFieldRenderer
                        field={field}
                        value={templateData[field.id] || ''}
                        onChange={(value) => handleTemplateDataChange(field.id, value)}
                        leadData={leadData}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                /* Show message if no template structure found */
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2" />
                  <p>No template fields configured for this activity type.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Points Selection - Show when in edit mode and activity has template actions */}
          {mode === 'edit' && existingActivity && templateActions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Activity Completion - Action Points</CardTitle>
                <CardDescription>
                  Select the actions completed during this activity to calculate points
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Process Actions */}
                {templateActions.filter(action => action.actionType === 'process').length > 0 && (
                  <div>
                    <h4 className="font-medium text-green-700 mb-3">Process Actions (Select multiple)</h4>
                    <div className="space-y-3">
                      {templateActions
                        .filter(action => action.actionType === 'process')
                        .map(action => (
                          <div key={action.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                            <Checkbox
                              id={`action-${action.id}`}
                              checked={!!actionSelections[action.id]}
                              onCheckedChange={(checked) => 
                                setActionSelections(prev => ({ ...prev, [action.id]: checked }))
                              }
                            />
                            <label htmlFor={`action-${action.id}`} className="flex-1 cursor-pointer">
                              <div className="font-medium">{action.name}</div>
                              {action.description && (
                                <p className="text-sm text-muted-foreground">{action.description}</p>
                              )}
                            </label>
                            <span className="text-sm font-medium text-green-600">+{action.points} pts</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Outcome Actions */}
                {templateActions.filter(action => action.actionType === 'outcome').length > 0 && (
                  <div>
                    <h4 className="font-medium text-blue-700 mb-3">Outcome Actions (Select one)</h4>
                    <div className="space-y-3">
                      {templateActions
                        .filter(action => action.actionType === 'outcome')
                        .map(action => (
                          <div key={action.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                            <Checkbox
                              id={`action-${action.id}`}
                              checked={!!actionSelections[action.id]}
                              onCheckedChange={(checked) => {
                                // For outcome actions, only allow one selection
                                const outcomeActions = templateActions.filter(a => a.actionType === 'outcome');
                                const newSelections = { ...actionSelections };
                                
                                // Clear all outcome actions first
                                outcomeActions.forEach(a => delete newSelections[a.id]);
                                
                                // Set the selected one if checked
                                if (checked) {
                                  newSelections[action.id] = true;
                                }
                                
                                setActionSelections(newSelections);
                              }}
                            />
                            <label htmlFor={`action-${action.id}`} className="flex-1 cursor-pointer">
                              <div className="font-medium">{action.name}</div>
                              {action.description && (
                                <p className="text-sm text-muted-foreground">{action.description}</p>
                              )}
                            </label>
                            <span className="text-sm font-medium text-blue-600">{action.points} pts</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Points Summary */}
                {Object.keys(actionSelections).length > 0 && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h5 className="font-medium text-gray-900 mb-2">Points Summary</h5>
                    <div className="text-sm text-gray-600 space-y-1">
                      {(() => {
                        let processPoints = 0;
                        let outcomePoints = 0;
                        
                        templateActions.forEach(action => {
                          if (actionSelections[action.id]) {
                            if (action.actionType === 'process') {
                              processPoints += action.points;
                            } else if (action.actionType === 'outcome') {
                              outcomePoints = Math.max(outcomePoints, action.points);
                            }
                          }
                        });
                        
                        const totalPoints = processPoints + outcomePoints;
                        
                        return (
                          <>
                            {processPoints > 0 && <p>Process Actions: +{processPoints} points</p>}
                            {outcomePoints > 0 && <p>Outcome Action: {outcomePoints} points</p>}
                            <p className="font-medium border-t pt-2 mt-2">Total Points: {totalPoints}</p>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {/* Complete Activity Button */}
                <div className="pt-4 border-t">
                  <Button 
                    type="button"
                    onClick={handleCompleteActivity}
                    disabled={completeActivityMutation.isPending || existingActivity.status === 'completed'}
                    className="bg-green-600 hover:bg-green-700 w-full"
                  >
                    {completeActivityMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Completing Activity...
                      </>
                    ) : existingActivity.status === 'completed' ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Activity Completed
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Complete Activity
                      </>
                    )}
                  </Button>
                  {existingActivity.status === 'completed' && (
                    <p className="text-sm text-muted-foreground text-center mt-2">
                      This activity has been completed and points have been awarded
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* EMAIL PREVIEW for EMAIL activities */}
          {selectedActivityType === 'EMAIL' && (
            templateData['1755007108380'] || templateData['1755007059587']
          ) && (
            <EmailPreview
              htmlContent={templateData['1755007108380'] || ''}
              textContent={templateData['1755007059587'] || ''}
              subject={templateData['email_subject'] || ''}
              toEmail={templateData['internal_notes'] || ''}
            />
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            
            {/* EMAIL-specific Send Button */}
            {selectedActivityType === 'EMAIL' && (
              <Button 
                type="button" 
                onClick={handleSendEmail}
                disabled={sendEmailMutation.isPending || !templateData['internal_notes'] || !templateData['1755007108380']}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {sendEmailMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending Email...
                  </>
                ) : (
                  'Send Email'
                )}
              </Button>
            )}
            
            <Button 
              type="submit"
              disabled={createActivityMutation.isPending}
              className={mode === 'edit' ? 'bg-green-600 hover:bg-green-700' : ''}
            >
              {createActivityMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {mode === 'edit' ? 'Save Changes' : 'Create Activity'}
            </Button>
          </div>
        </form>
      </Form>
    );
  };

  // NOTE: Action Points Management has been removed from creation workflow.
  // Action Points are now only applied AFTER activity completion, not during creation.

  // ================================
  // MAIN RENDER
  // ================================

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'edit' ? 'Edit Activity' : 'Add New Activity'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'edit' 
              ? 'Update activity details and complete action points to award progress scores.' 
              : 'Create a new activity to track lead interactions and progress.'
            }
          </DialogDescription>
        </DialogHeader>

        {/* Completion Workflow Help Message for Edit Mode */}
        {mode === 'edit' && existingActivity && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900">Activity Completion Workflow</h4>
                <p className="text-sm text-blue-700 mt-1">
                  {existingActivity.status === 'completed' 
                    ? 'This activity is completed. You can view action points and scores below.'
                    : 'To complete this activity: 1) Update any details, 2) Scroll down to select action points, 3) Click "Complete Activity" to award progress scores.'
                  }
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6">
          {currentStep === 'type' && renderActivityTypeSelection()}
          {currentStep === 'form' && renderActivityForm()}
        </div>
      </DialogContent>
    </Dialog>
  );
}