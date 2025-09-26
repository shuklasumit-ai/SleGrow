/**
 * CENTRALIZED ACTIVITY DIALOG SYSTEM - CORE MODELS
 * 
 * This file defines the standardized models for all activity types and templates
 * used throughout the LeadNexus CRM system.
 * 
 * IMPORTANT: This is the single source of truth for activity templates.
 * DO NOT create activity models elsewhere in the system.
 */

import { z } from 'zod';

// ================================
// CORE ACTIVITY TYPES
// ================================

export const ActivityTypeCode = z.enum([
  'EMAIL',
  'CALL', 
  'MEETING',
  'TASK',
  'FOLLOW_UP',
  'NOTE',
  'DEMO',
  'PROPOSAL'
]);

export type ActivityTypeCode = z.infer<typeof ActivityTypeCode>;

// ================================
// SYSTEM DEFAULT ACTIVITY TEMPLATES
// ================================

// Email Activity Template Model
export const EmailActivityTemplate = z.object({
  type: z.literal('EMAIL'),
  fields: z.object({
    recipient: z.string().email().optional(),
    subject: z.string().min(1, 'Subject is required'),
    content: z.string().min(1, 'Content is required'),
    htmlContent: z.string().optional(),
    emailType: z.enum(['HTML Email', 'Text Email']).default('HTML Email'),
    priority: z.enum(['Low', 'Normal', 'High', 'Urgent']).default('Normal'),
    useTemplate: z.boolean().default(false),
    emailTemplateId: z.string().optional(),
    attachments: z.array(z.object({
      id: z.string(),
      name: z.string(),
      url: z.string(),
      size: z.number().optional()
    })).default([])
  })
});

// Call Activity Template Model
export const CallActivityTemplate = z.object({
  type: z.literal('CALL'),
  fields: z.object({
    phoneNumber: z.string().min(1, 'Phone number is required'),
    callType: z.enum(['Outbound', 'Inbound']).default('Outbound'),
    duration: z.number().min(0).optional(),
    outcome: z.enum(['Connected', 'No Answer', 'Voicemail', 'Busy']).optional(),
    notes: z.string().optional(),
    followUpRequired: z.boolean().default(false),
    followUpDate: z.string().optional()
  })
});

// Meeting Activity Template Model
export const MeetingActivityTemplate = z.object({
  type: z.literal('MEETING'),
  fields: z.object({
    title: z.string().min(1, 'Meeting title is required'),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    location: z.string().optional(),
    meetingType: z.enum(['In Person', 'Video Call', 'Phone Call']).default('Video Call'),
    agenda: z.string().optional(),
    attendees: z.array(z.string()).default([]),
    meetingLink: z.string().url().optional(),
    notes: z.string().optional()
  })
});

// Task Activity Template Model
export const TaskActivityTemplate = z.object({
  type: z.literal('TASK'),
  fields: z.object({
    title: z.string().min(1, 'Task title is required'),
    description: z.string().optional(),
    priority: z.enum(['Low', 'Normal', 'High', 'Urgent']).default('Normal'),
    dueDate: z.string().optional(),
    assignedTo: z.string().optional(),
    status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled']).default('Pending'),
    estimatedHours: z.number().min(0).optional()
  })
});

// Follow-up Activity Template Model
export const FollowUpActivityTemplate = z.object({
  type: z.literal('FOLLOW_UP'),
  fields: z.object({
    followUpType: z.enum(['Email', 'Call', 'Meeting', 'Other']).default('Email'),
    scheduledDate: z.string().min(1, 'Follow-up date is required'),
    reason: z.string().min(1, 'Follow-up reason is required'),
    notes: z.string().optional(),
    priority: z.enum(['Low', 'Normal', 'High', 'Urgent']).default('Normal'),
    reminderBefore: z.enum(['15min', '30min', '1hour', '1day']).default('1hour')
  })
});

// Note Activity Template Model
export const NoteActivityTemplate = z.object({
  type: z.literal('NOTE'),
  fields: z.object({
    title: z.string().min(1, 'Note title is required'),
    content: z.string().min(1, 'Note content is required'),
    category: z.enum(['General', 'Important', 'Follow-up', 'Research']).default('General'),
    tags: z.array(z.string()).default([]),
    isPrivate: z.boolean().default(false)
  })
});

// Demo Activity Template Model
export const DemoActivityTemplate = z.object({
  type: z.literal('DEMO'),
  fields: z.object({
    title: z.string().min(1, 'Demo title is required'),
    scheduledDate: z.string().min(1, 'Demo date is required'),
    duration: z.number().min(15, 'Duration must be at least 15 minutes'),
    demoType: z.enum(['Product Demo', 'Technical Demo', 'Proof of Concept']).default('Product Demo'),
    attendees: z.array(z.string()).default([]),
    preparationNotes: z.string().optional(),
    followUpActions: z.string().optional(),
    outcome: z.enum(['Successful', 'Needs Follow-up', 'Not Interested']).optional()
  })
});

// Proposal Activity Template Model
export const ProposalActivityTemplate = z.object({
  type: z.literal('PROPOSAL'),
  fields: z.object({
    title: z.string().min(1, 'Proposal title is required'),
    proposalType: z.enum(['Quote', 'Formal Proposal', 'Contract']).default('Quote'),
    value: z.number().min(0).optional(),
    currency: z.string().default('USD'),
    validUntil: z.string().optional(),
    status: z.enum(['Draft', 'Sent', 'Under Review', 'Accepted', 'Rejected']).default('Draft'),
    attachments: z.array(z.object({
      id: z.string(),
      name: z.string(),
      url: z.string()
    })).default([]),
    notes: z.string().optional()
  })
});

// ================================
// GENERIC ACTIVITY TEMPLATE MODEL
// ================================

// For user-defined custom activity templates
export const GenericActivityTemplate = z.object({
  type: z.literal('GENERIC'),
  templateId: z.number(),
  templateName: z.string(),
  fields: z.array(z.object({
    id: z.string(),
    name: z.string(),
    label: z.string(),
    type: z.enum(['text', 'textarea', 'select', 'multiselect', 'checkbox', 'date', 'datetime', 'number', 'email', 'phone']),
    required: z.boolean().default(false),
    options: z.array(z.string()).optional(),
    defaultValue: z.any().optional(),
    placeholder: z.string().optional(),
    helpText: z.string().optional(),
    validation: z.object({
      min: z.number().optional(),
      max: z.number().optional(),
      pattern: z.string().optional()
    }).optional()
  }))
});

// ================================
// UNIFIED ACTIVITY TEMPLATE UNION
// ================================

export const ActivityTemplate = z.discriminatedUnion('type', [
  EmailActivityTemplate,
  CallActivityTemplate,
  MeetingActivityTemplate,
  TaskActivityTemplate,
  FollowUpActivityTemplate,
  NoteActivityTemplate,
  DemoActivityTemplate,
  ProposalActivityTemplate,
  GenericActivityTemplate
]);

export type ActivityTemplate = z.infer<typeof ActivityTemplate>;

// ================================
// ACTIVITY METADATA
// ================================

export const ActivityMetadata = z.object({
  id: z.number().optional(),
  leadId: z.number(),
  activityTypeCode: ActivityTypeCode,
  templateId: z.number().optional(),
  title: z.string(),
  description: z.string().optional(),
  scheduledDate: z.string().optional(),
  completedDate: z.string().optional(),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled']).default('Pending'),
  assignedTo: z.number().optional(),
  createdBy: z.number(),
  templateData: z.record(z.any()).default({}),
  attachments: z.array(z.object({
    id: z.string(),
    name: z.string(),
    url: z.string(),
    size: z.number().optional()
  })).default([])
});

export type ActivityMetadata = z.infer<typeof ActivityMetadata>;

// ================================
// HELPER FUNCTIONS
// ================================

export function getDefaultTemplateForActivityType(activityType: ActivityTypeCode): ActivityTemplate {
  switch (activityType) {
    case 'EMAIL':
      return { 
        type: 'EMAIL', 
        fields: EmailActivityTemplate.shape.fields.parse({
          subject: 'New Email',
          content: 'Email content...',
          priority: 'Normal'
        }) 
      };
    case 'CALL':
      return { 
        type: 'CALL', 
        fields: CallActivityTemplate.shape.fields.parse({
          phoneNumber: '555-0000',
          callType: 'Outbound'
        }) 
      };
    case 'MEETING':
      return { 
        type: 'MEETING', 
        fields: MeetingActivityTemplate.shape.fields.parse({
          title: 'New Meeting',
          startTime: new Date().toISOString(),
          endTime: new Date(Date.now() + 3600000).toISOString(),
          meetingType: 'Video Call'
        }) 
      };
    case 'TASK':
      return { 
        type: 'TASK', 
        fields: TaskActivityTemplate.shape.fields.parse({
          title: 'New Task',
          priority: 'Normal',
          status: 'Pending'
        }) 
      };
    case 'FOLLOW_UP':
      return { 
        type: 'FOLLOW_UP', 
        fields: FollowUpActivityTemplate.shape.fields.parse({
          followUpType: 'Email',
          scheduledDate: new Date().toISOString(),
          reason: 'Follow up needed',
          priority: 'Normal',
          reminderBefore: '1hour'
        }) 
      };
    case 'NOTE':
      return { 
        type: 'NOTE', 
        fields: NoteActivityTemplate.shape.fields.parse({
          title: 'New Note',
          content: 'Note content...',
          category: 'General',
          isPrivate: false
        }) 
      };
    case 'DEMO':
      return { 
        type: 'DEMO', 
        fields: DemoActivityTemplate.shape.fields.parse({
          title: 'Product Demo',
          scheduledDate: new Date().toISOString(),
          duration: 60,
          demoType: 'Product Demo'
        }) 
      };
    case 'PROPOSAL':
      return { 
        type: 'PROPOSAL', 
        fields: ProposalActivityTemplate.shape.fields.parse({
          title: 'New Proposal',
          proposalType: 'Quote',
          currency: 'USD',
          status: 'Draft'
        }) 
      };
    default:
      throw new Error(`Unknown activity type: ${activityType}`);
  }
}

export function validateActivityData(activityType: ActivityTypeCode, data: any): boolean {
  try {
    const template = getDefaultTemplateForActivityType(activityType);
    if (template.type === 'EMAIL') {
      EmailActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'CALL') {
      CallActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'MEETING') {
      MeetingActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'TASK') {
      TaskActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'FOLLOW_UP') {
      FollowUpActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'NOTE') {
      NoteActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'DEMO') {
      DemoActivityTemplate.shape.fields.parse(data);
    } else if (template.type === 'PROPOSAL') {
      ProposalActivityTemplate.shape.fields.parse(data);
    }
    return true;
  } catch {
    return false;
  }
}