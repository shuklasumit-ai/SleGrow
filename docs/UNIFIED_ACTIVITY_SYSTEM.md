# UNIFIED ACTIVITY SYSTEM DOCUMENTATION

## Overview
The Unified Activity System is the heart of lead management in LeadNexus CRM. This system provides a centralized approach to managing all activity types with special emphasis on Email Activity workflow.

## Core Philosophy
- **Email Activity is Special**: Automatically loads default Email template when selected
- **Template-Driven Forms**: Template structure becomes the activity form
- **Action Points Management**: Comprehensive action points workflow after completion
- **Single Source of Truth**: One dialog handles ALL activity operations
- **Type-Safe**: Strong TypeScript typing throughout the system

## Critical Email Activity Workflow

### 1. Email Activity Selection
When a user selects "Email Activity" from the activity type selection:
- System automatically searches for the default Email Activity Template
- No manual template selection required - this happens automatically
- Template is loaded immediately upon Email Activity selection

### 2. Template Form Rendering
- The Email template structure becomes the activity creation form
- All template fields are rendered as form inputs
- Conditional field logic is supported (showWhen, dependsOn)
- Default values are pre-populated from template configuration

### 3. Action Points Management
After activity completion:
- User can manage process and outcome actions
- Action points contribute to lead progression
- Required actions must be selected
- Optional actions provide additional points

## Component Architecture

### UnifiedActivityDialog.tsx
**Location**: `client/src/components/activities/UnifiedActivityDialog.tsx`

This is the single, centralized component for ALL activity operations. It handles:
- Activity type selection
- Template-based form rendering (especially for Email Activity)
- Action points management
- Activity creation, editing, and execution

**Key Props**:
```typescript
interface UnifiedActivityDialogProps {
  isOpen: boolean;
  onClose: () => void;
  leadId: string;
  mode?: 'create' | 'edit';
  activityId?: number;
  onSuccess?: () => void;
}
```

### Workflow Steps
1. **Type Selection**: User selects activity type (Email gets special treatment)
2. **Form Rendering**: Template structure renders as activity form
3. **Action Management**: Configure action points for lead progression

## Activity Template System

### Default Template Auto-Loading
- Each activity type can have one default template marked with `isDefault: true`
- Email Activity automatically loads its default template
- Template fields become the activity form structure
- No separate template selection step for Email Activity

### Template Field Types
Supported field types in templates:
- `text` - Single line text input
- `email` - Email address input with validation
- `textarea` - Multi-line text input
- `select` - Dropdown selection
- `boolean` - Checkbox input
- `number` - Numeric input
- `datetime` - Date and time picker

### Conditional Fields
Templates support conditional field display:
```json
{
  "id": "html_content",
  "type": "textarea",
  "label": "HTML Content",
  "showWhen": "HTML Email",
  "dependsOn": "email_type"
}
```

## Action Points System

### Process Actions
- Track activity completion and process adherence
- Multiple process actions can be selected
- Points accumulate for lead progression

### Outcome Actions
- Results-based actions tracking progression outcomes
- Typically only one outcome action is selected
- Higher point values than process actions

### Action Selection Logic
- Process actions: All selected actions contribute points
- Outcome actions: Maximum single action points counted
- Required actions must be selected for activity completion

## API Integration

### Activity Templates API
- `GET /api/activity-templates/default/{activityTypeId}` - Get default template
- `GET /api/activity-templates/{templateId}/actions` - Get template actions
- Template actions include process and outcome types

### Activity Creation API
- `POST /api/activities` - Create new activity with template data
- Includes template data, action selections, and attachments
- Automatic lead progression point calculation

## Usage Guidelines

### DO NOT:
- Create additional activity dialogs
- Bypass the template system for Email Activity
- Manually handle template selection for Email Activity
- Create separate forms for different activity types

### DO:
- Use UnifiedActivityDialog for ALL activity operations
- Leverage the automatic Email template loading
- Configure templates through the template management system
- Use action points for lead progression tracking

## Template Management

Templates are managed through:
- **Admin Interface**: Template creation and editing
- **Database Storage**: `activity_templates` table
- **Actions Configuration**: `activity_template_actions` table

### Default Template Requirements
- Each activity type should have exactly one default template
- Default templates are automatically loaded for Email Activity
- System templates cannot be deleted
- Custom templates can be created for specialized workflows

## Integration Points

### ActivityCharter.tsx
Uses UnifiedActivityDialog for:
- Custom activity creation
- Activity execution from configured workflows
- Lead progression tracking

### Lead Detail Views
UnifiedActivityDialog is imported and used in:
- `ComprehensiveLeadDetailView.tsx`
- Activity management interfaces
- Lead progression workflows

## Future Enhancements

1. **Email Template Integration**: Connect with email template system
2. **Advanced Conditional Logic**: More complex field dependencies
3. **Template Versioning**: Version control for template changes
4. **Bulk Actions**: Mass action point updates
5. **Activity Automation**: Trigger-based activity creation

## Troubleshooting

### Common Issues
1. **Template Not Loading**: Check default template configuration
2. **Action Points Not Calculating**: Verify action type (process vs outcome)
3. **Conditional Fields Not Showing**: Check dependsOn field values
4. **API Errors**: Verify template ID and activity type mapping

### Debug Mode
The system includes debug logging for:
- Template loading process
- Action point calculations
- Field dependency resolution
- API request/response cycles