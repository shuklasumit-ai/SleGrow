# Email Inbox System Implementation Guide

## Overview
Complete email inbox system for CRM-only communications, integrated into the existing lead management platform.

## Architecture Principles

### Security & Restrictions
- **CRM-Only Policy**: Only emails involving organization's CRM contacts are processed
- **No Personal Emails**: System blocks any non-CRM email interactions
- **Contact Whitelist**: Email sending restricted to users and contacts in database
- **Privacy Protection**: No access to personal email accounts outside CRM scope

### Database Design

#### Core Tables

**emailMessages Table**
```sql
- id: Primary key
- messageId: External message ID from email provider (unique)
- threadId: For email conversation threading
- subject: Email subject line
- body: Plain text content
- htmlBody: HTML content
- fromEmail: Sender email address
- fromName: Sender display name
- toEmails: Array of recipient emails
- ccEmails: Array of CC recipients
- bccEmails: Array of BCC recipients
- userId: Reference to internal user (nullable)
- contactId: Reference to CRM contact (nullable)
- leadId: Reference to associated lead (nullable)
- direction: 'sent' or 'received'
- status: 'unread', 'read', 'archived', 'deleted'
- priority: 'low', 'normal', 'high'
- emailAccountId: Reference to email account used
- providerId: Reference to email provider
- sentAt: When email was sent
- receivedAt: When email was received
- readAt: When email was marked as read
- createdAt: Record creation timestamp
```

**emailAttachments Table**
```sql
- id: Primary key
- messageId: Reference to email message
- fileName: Original file name
- fileSize: File size in bytes
- mimeType: File MIME type
- contentId: For inline attachments
- filePath: Storage path for uploaded files
- createdAt: Record creation timestamp
```

## Implementation Phases

### Phase 1: Core Infrastructure ✅ PLANNED
1. **Database Schema Creation**
   - Create emailMessages table with CRM contact constraints
   - Create emailAttachments table for file management
   - Add proper indexes for performance
   - Create Zod validation schemas

2. **Storage Layer Extensions**
   - Extend storage interface with email operations
   - Implement CRUD operations for email messages
   - Add email-specific query methods
   - Implement contact validation for CRM-only policy

3. **API Endpoints**
   - GET /api/inbox - Paginated inbox emails with filters
   - GET /api/inbox/:id - Specific email with full content
   - POST /api/inbox/send - Send email to CRM contacts
   - PUT /api/inbox/:id/read - Mark as read
   - PUT /api/inbox/:id/archive - Archive email
   - DELETE /api/inbox/:id - Soft delete email

4. **Header Integration**
   - Add email inbox icon next to notification bell
   - Implement unread count badge
   - Create inbox modal or navigation

### Phase 2: Email Composition ⏳ NEXT
1. **Email Composer Component**
   - HTML email editor (rich text)
   - Contact picker (CRM contacts only)
   - Subject line and recipient fields
   - Attachment handling

2. **Integration with Existing Email Service**
   - Hook into current sendEmail function
   - Log sent emails to inbox system
   - Associate with CRM contacts and leads

3. **Draft Management**
   - Save email drafts
   - Resume draft editing
   - Auto-save functionality

### Phase 3: Email Synchronization 📋 FUTURE
1. **Inbound Email Processing**
   - IMAP/POP3 integration for receiving emails
   - Email filtering for CRM contacts only
   - Automatic contact matching by email address
   - Background sync service

2. **Email Threading**
   - Conversation history management
   - Thread grouping by subject/participants
   - Reply tracking and organization

### Phase 4: Advanced Features 🔮 FUTURE
1. **Email Templates**
   - Pre-built templates for common responses
   - Custom template creation
   - Template variable substitution

2. **Analytics & Tracking**
   - Email open tracking
   - Response rate analytics
   - Contact engagement metrics

3. **Advanced Search & Filtering**
   - Full-text search across email content
   - Filter by date, contact, status
   - Advanced query capabilities

## Integration Points

### Existing Email Infrastructure
- **Email Providers**: Leverage configured providers (Google Workspace, Office365, etc.)
- **Email Accounts**: Use existing encrypted credential system
- **Domain Verification**: Utilize current domain verification system

### CRM Integration
- **Contacts Table**: Link emails to existing contact records
- **Users Table**: Associate internal team member emails
- **Leads Table**: Connect emails to lead generation activities

### Security Integration
- **Credential Encryption**: Use existing encryption utilities
- **Audit Logging**: Extend current audit system for email activities
- **Role-Based Access**: Implement based on existing user roles

## Technical Implementation Details

### Database Constraints
- Foreign key constraints ensure CRM-only email processing
- Unique constraints prevent duplicate message processing
- Indexes on fromEmail, toEmails for fast contact matching

### API Security
- Validate all email recipients against CRM contact database
- Block external email addresses not in system
- Implement rate limiting for email sending

### Performance Considerations
- Pagination for large inbox views
- Background processing for email synchronization
- Efficient indexing for search operations

## Success Criteria

### Phase 1 Completion
- ✅ Email messages stored in database
- ✅ Inbox icon appears in header with unread count
- ✅ Basic inbox view shows sent/received emails
- ✅ CRM-only email restriction enforced

### Phase 2 Completion
- ✅ Users can compose HTML emails to CRM contacts
- ✅ Email sending integrated with existing infrastructure
- ✅ Draft management functional

### Phase 3 Completion
- ✅ Automatic email synchronization working
- ✅ Email threading implemented
- ✅ Contact-based filtering operational

## Development Status
- **Current Phase**: Phase 1 - Core Infrastructure
- **Next Steps**: Database schema implementation and storage layer
- **Target Completion**: Phase 1 within current session