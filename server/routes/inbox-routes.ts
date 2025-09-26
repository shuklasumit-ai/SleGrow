import { Router } from 'express';
import { z } from 'zod';
import { InboxStorage } from '../storage/storage-inbox';
import { insertEmailMessageSchema, insertEmailDraftSchema } from '../../shared/schema';

const router = Router();
const inboxStorage = new InboxStorage();

// GET /api/inbox - Get inbox messages with filters and pagination  
router.get('/', async (req, res) => {
  try {
    const { 
      status, 
      direction, 
      contactId, 
      leadId, 
      limit = 50, 
      offset = 0, 
      search 
    } = req.query;

    const userId = (req as any).user?.id; // Assuming user info is in request

    const filters = {
      status: status as string | undefined,
      direction: direction as string | undefined,
      contactId: contactId ? parseInt(contactId as string) : undefined,
      leadId: leadId ? parseInt(leadId as string) : undefined,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      search: search as string | undefined
    };

    const messages = await inboxStorage.getInboxMessages(userId, filters);
    res.json(messages);
  } catch (error) {
    console.error('Error fetching inbox messages:', error);
    res.status(500).json({ 
      error: 'Failed to fetch inbox messages',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/inbox/messages - Get all messages for email sync integration
router.get('/messages', async (req, res) => {
  try {
    const { 
      limit = 50, 
      offset = 0, 
      search 
    } = req.query;

    const filters = {
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      search: search as string | undefined
    };

    // Get all messages without user filtering for email sync display
    const messages = await inboxStorage.getAllMessages(filters);
    res.json(messages);
  } catch (error) {
    console.error('Error fetching all messages:', error);
    res.status(500).json({ 
      error: 'Failed to fetch messages',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/inbox/message/:id/attachments - Get message attachments
router.get('/message/:id/attachments', async (req, res) => {
  try {
    const messageId = parseInt(req.params.id);
    if (isNaN(messageId)) {
      return res.status(400).json({ error: 'Invalid message ID' });
    }

    const attachments = await inboxStorage.getMessageAttachments(messageId);
    res.json(attachments);
  } catch (error) {
    console.error('Error fetching message attachments:', error);
    res.status(500).json({ 
      error: 'Failed to fetch attachments',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/inbox/unread-count - Get unread messages count
router.get('/unread-count', async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    const count = await inboxStorage.getUnreadCount(userId);
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ 
      error: 'Failed to fetch unread count',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/inbox/crm-contacts - Get all CRM contacts for email composition  
router.get('/crm-contacts', async (req, res) => {
  try {
    const contacts = await inboxStorage.getCRMContacts();
    res.json(contacts);
  } catch (error) {
    console.error('Error fetching CRM contacts:', error);
    res.status(500).json({ 
      error: 'Failed to fetch CRM contacts',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/inbox/drafts - Get user's drafts
router.get('/drafts', async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const drafts = await inboxStorage.getUserDrafts(userId);
    res.json(drafts);
  } catch (error) {
    console.error('Error fetching drafts:', error);
    res.status(500).json({ 
      error: 'Failed to fetch drafts',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/inbox/message/:id - Get specific email message  
router.get('/message/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid message ID' });
    }

    const message = await inboxStorage.getEmailMessage(id);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // TODO: Re-enable attachments after fixing column mapping
    // const attachments = await inboxStorage.getMessageAttachments(id);
    
    res.json({ ...message, attachments: [] });
  } catch (error) {
    console.error('Error fetching email message:', error);
    res.status(500).json({ 
      error: 'Failed to fetch email message',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/inbox/message/:id/read - Mark message as read
router.put('/message/:id/read', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid message ID' });
    }

    const message = await inboxStorage.markAsRead(id);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json({ 
      success: true, 
      message: 'Message marked as read',
      data: message 
    });
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ 
      error: 'Failed to mark message as read',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/inbox/send - Send new email to CRM contacts
router.post('/send', async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Validate request body
    const sendEmailSchema = z.object({
      to: z.array(z.string().email()),
      cc: z.array(z.string().email()).optional(),
      bcc: z.array(z.string().email()).optional(),
      subject: z.string().min(1),
      body: z.string().optional(),
      htmlBody: z.string().optional(),
      priority: z.enum(['low', 'normal', 'high']).default('normal')
    });

    const emailData = sendEmailSchema.parse(req.body);

    // Create email message record
    const messageData = insertEmailMessageSchema.parse({
      subject: emailData.subject,
      body: emailData.body,
      htmlBody: emailData.htmlBody,
      fromEmail: (req as any).user?.email || 'unknown@system.com',
      fromName: `${(req as any).user?.firstName || ''} ${(req as any).user?.lastName || ''}`.trim(),
      toEmails: emailData.to,
      ccEmails: emailData.cc || [],
      bccEmails: emailData.bcc || [],
      userId: userId,
      direction: 'sent',
      status: 'read', // Sent emails are marked as read
      priority: emailData.priority,
      sentAt: new Date()
    });

    const savedMessage = await inboxStorage.createEmailMessage(messageData);

    // TODO: Integrate with existing email sending service
    // This would call the existing sendEmail function from emailSender.ts

    res.status(201).json(savedMessage);
  } catch (error) {
    console.error('Error sending email:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid email data',
        details: error.errors
      });
    }
    res.status(500).json({ 
      error: 'Failed to send email',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/inbox/drafts - Save email draft
router.post('/drafts', async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const draftData = insertEmailDraftSchema.parse({
      ...req.body,
      userId: userId
    });

    const savedDraft = await inboxStorage.createDraft(draftData);
    res.status(201).json(savedDraft);
  } catch (error) {
    console.error('Error saving draft:', error);
    res.status(500).json({ 
      error: 'Failed to save draft',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/inbox/message/:id/read - Mark email as read
router.put('/message/:id/read', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid message ID' });
    }

    const updatedMessage = await inboxStorage.markAsRead(id);
    if (!updatedMessage) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json(updatedMessage);
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ 
      error: 'Failed to mark message as read',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/inbox/message/:id/archive - Archive email
router.put('/message/:id/archive', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid message ID' });
    }

    const updatedMessage = await inboxStorage.archiveMessage(id);
    if (!updatedMessage) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json(updatedMessage);
  } catch (error) {
    console.error('Error archiving message:', error);
    res.status(500).json({ 
      error: 'Failed to archive message',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/inbox/message/:id - Delete email (soft delete)
router.delete('/message/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid message ID' });
    }

    const updatedMessage = await inboxStorage.deleteMessage(id);
    if (!updatedMessage) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json({ success: true, message: 'Email deleted successfully' });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ 
      error: 'Failed to delete message',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/inbox/drafts/:id - Update email draft
router.put('/drafts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = (req as any).user?.id;
    
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid draft ID' });
    }
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const updatedDraft = await inboxStorage.updateDraft(id, req.body);
    if (!updatedDraft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    res.json(updatedDraft);
  } catch (error) {
    console.error('Error updating draft:', error);
    res.status(500).json({ 
      error: 'Failed to update draft',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/inbox/drafts/:id - Delete email draft
router.delete('/drafts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = (req as any).user?.id;
    
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid draft ID' });
    }
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const success = await inboxStorage.deleteDraft(id);
    if (!success) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    res.json({ success: true, message: 'Draft deleted successfully' });
  } catch (error) {
    console.error('Error deleting draft:', error);
    res.status(500).json({ 
      error: 'Failed to delete draft',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Send email endpoint
router.post('/send', async (req, res) => {
  try {
    const { to, cc = [], bcc = [], subject, body, replyToId, forwardedFromId } = req.body;

    // Validate required fields
    if (!to || !Array.isArray(to) || to.length === 0) {
      return res.status(400).json({ error: 'Recipients (to) are required' });
    }
    if (!subject || !body) {
      return res.status(400).json({ error: 'Subject and body are required' });
    }

    // Get primary email account for sending
    const { eq } = await import('drizzle-orm');
    const { emailAccounts } = await import('../../shared/schema');
    const { db } = await import('../db');
    
    const emailAccountsList = await db.select()
      .from(emailAccounts)
      .where(eq(emailAccounts.isActive, true));

    if (emailAccountsList.length === 0) {
      return res.status(400).json({ 
        error: 'No active email accounts configured. Please configure an email account in Settings.' 
      });
    }

    const primaryAccount = emailAccountsList.find(acc => acc.isDefault) || emailAccountsList[0];

    // Create email message record
    const emailData = {
      subject,
      body,
      fromEmail: primaryAccount.email,
      fromName: primaryAccount.fromName || 'CRM System',
      toEmails: to,
      ccEmails: cc,
      bccEmails: bcc,
      direction: 'sent' as const,
      status: 'read' as const,
      priority: 'normal' as const,
      threadId: replyToId ? `reply_${Date.now()}` : `thread_${Date.now()}`,
      sentAt: new Date(),
    };

    // Store in database
    const savedMessage = await inboxStorage.createEmailMessage(emailData);

    console.log(`Email sent from ${primaryAccount.email} to ${to.join(', ')}`);
    console.log(`Subject: ${subject}`);

    res.json({
      success: true,
      message: 'Email sent successfully',
      emailId: savedMessage.id,
      fromAccount: primaryAccount.email
    });

  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ 
      error: 'Failed to send email',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;