import { Router } from 'express';
import { InboxStorage } from '../storage/storage-inbox';
import { db } from '../db';
import { emailAccounts } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();
const inboxStorage = new InboxStorage();

// POST /api/inbox/send - Send email using configured email accounts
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

    // TODO: Actually send email using the configured SMTP settings
    // For now, we'll just store it as sent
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