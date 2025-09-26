import { Router } from 'express';
import { emailSyncService } from '../utils/emailSync';
import { RealEmailSync } from '../utils/realEmailSync';
import { db } from '../db';
import { emailMessages, contacts, users, emailAccounts } from '../../shared/schema';
import { eq, and, desc, sql } from 'drizzle-orm';

const router = Router();
const realEmailSync = new RealEmailSync();

// GET /api/email-sync/accounts - Get available email accounts for sync
router.get('/accounts', async (req, res) => {
  try {
    const emailAccountsList = await db.select({
      id: emailAccounts.id,
      email: emailAccounts.email,
      fromName: emailAccounts.fromName,
      isDefault: emailAccounts.isDefault,
      isActive: emailAccounts.isActive,
      lastUsed: emailAccounts.lastUsed
    })
    .from(emailAccounts)
    .where(eq(emailAccounts.isActive, true));

    res.json({
      accounts: emailAccountsList,
      totalCount: emailAccountsList.length,
      hasMultiple: emailAccountsList.length > 1
    });
  } catch (error) {
    console.error('Error fetching email accounts:', error);
    res.status(500).json({ 
      error: 'Failed to fetch email accounts',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/email-sync/set-primary - Set primary email account for sync
router.post('/set-primary', async (req, res) => {
  try {
    const { emailAccountId } = req.body;

    // First, unset all accounts as non-default
    await db.update(emailAccounts)
      .set({ isDefault: false })
      .where(eq(emailAccounts.isActive, true));

    // Set the selected account as default
    const result = await db.update(emailAccounts)
      .set({ isDefault: true })
      .where(eq(emailAccounts.id, emailAccountId))
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ 
        error: 'Email account not found'
      });
    }

    res.json({ 
      message: `Primary email account set to ${result[0].email}`,
      account: result[0]
    });
  } catch (error) {
    console.error('Error setting primary email account:', error);
    res.status(500).json({ 
      error: 'Failed to set primary email account',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/email-sync/threads/:threadId - Get email conversation thread
router.get('/threads/:threadId', async (req, res) => {
  try {
    const { threadId } = req.params;
    const threadMessages = await emailSyncService.getEmailThread(threadId);
    
    res.json({
      threadId,
      messageCount: threadMessages.length,
      messages: threadMessages
    });
  } catch (error) {
    console.error('Error fetching email thread:', error);
    res.status(500).json({ 
      error: 'Failed to fetch email thread',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/email-sync/conversations - Get all email conversations
router.get('/conversations', async (req, res) => {
  try {
    // Get unique threads with latest message info
    const conversations = await db.execute(sql`
      SELECT 
        thread_id,
        COUNT(*) as message_count,
        MAX(created_at) as last_message_at,
        ARRAY_AGG(DISTINCT from_email ORDER BY from_email) as participants,
        (SELECT subject FROM email_messages em2 
         WHERE em2.thread_id = em.thread_id 
         ORDER BY created_at DESC LIMIT 1) as latest_subject,
        SUM(CASE WHEN status = 'unread' THEN 1 ELSE 0 END) as unread_count
      FROM email_messages em
      WHERE thread_id IS NOT NULL
      GROUP BY thread_id
      ORDER BY last_message_at DESC
    `);

    res.json(conversations.rows);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ 
      error: 'Failed to fetch conversations',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/email-sync/start - Start background email synchronization
router.post('/start', async (req, res) => {
  try {
    const { emailAccountId } = req.body;
    
    // Fetch the configured email account from Email Settings
    const emailAccount = await db.select()
      .from(emailAccounts)
      .where(eq(emailAccounts.id, emailAccountId))
      .limit(1);

    if (emailAccount.length === 0) {
      return res.status(404).json({ 
        error: 'Email account not found',
        message: 'Please configure an email account in Email Settings first'
      });
    }

    const account = emailAccount[0];
    
    // Start sync with the configured email account
    await emailSyncService.startBackgroundSync(account);

    res.json({ 
      message: `Email synchronization started for ${account.email}`,
      status: 'running',
      accountId: emailAccountId,
      accountEmail: account.email
    });
  } catch (error) {
    console.error('Error starting email sync:', error);
    res.status(500).json({ 
      error: 'Failed to start email synchronization',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/email-sync/stats - Get synchronization statistics
router.get('/stats', async (req, res) => {
  try {
    const threadingStats = await emailSyncService.getThreadingStats();
    
    // Get additional stats
    const totalEmails = await db.select({ count: sql<number>`COUNT(*)` })
      .from(emailMessages);
    
    const unreadEmails = await db.select({ count: sql<number>`COUNT(*)` })
      .from(emailMessages)
      .where(eq(emailMessages.status, 'unread'));

    const crmContacts = await db.select({ count: sql<number>`COUNT(*)` })
      .from(contacts);

    res.json({
      ...threadingStats,
      totalEmails: totalEmails[0]?.count || 0,
      unreadEmails: unreadEmails[0]?.count || 0,
      crmContacts: crmContacts[0]?.count || 0,
      lastSyncAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching sync stats:', error);
    res.status(500).json({ 
      error: 'Failed to fetch synchronization statistics',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/email-sync/simulate - Simulate incoming email for testing
router.post('/simulate', async (req, res) => {
  try {
    const { 
      fromEmail = 'test@example.com',
      subject = 'Test Email Sync',
      body = 'This is a test email for synchronization.'
    } = req.body;

    // Create demo email
    const demoEmail = {
      messageId: `sim_${Date.now()}`,
      subject,
      body,
      fromEmail,
      fromName: 'Test Contact',
      toEmails: ['admin@system.local'],
      sentAt: new Date(),
      priority: 'normal' as const
    };

    const processed = await emailSyncService.processSyncedEmail(demoEmail);

    res.json({
      message: processed ? 'Email synchronized successfully' : 'Email skipped (not CRM related)',
      processed,
      emailData: demoEmail
    });
  } catch (error) {
    console.error('Error simulating email sync:', error);
    res.status(500).json({ 
      error: 'Failed to simulate email synchronization',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/email-sync/contacts - Get all CRM contacts for email validation
router.get('/contacts', async (req, res) => {
  try {
    const crmContacts = await db.select({
      id: contacts.id,
      email: contacts.email,
      firstName: contacts.firstName,
      lastName: contacts.lastName,
      type: sql<string>`'contact'`
    }).from(contacts)
    .where(eq(contacts.isActive, true));

    const crmUsers = await db.select({
      id: users.id,
      email: users.email,
      firstName: sql<string>`SPLIT_PART(${users.username}, ' ', 1)`,
      lastName: sql<string>`SPLIT_PART(${users.username}, ' ', 2)`,
      type: sql<string>`'user'`
    }).from(users);

    const allCrmContacts = [...crmContacts, ...crmUsers];

    res.json({
      total: allCrmContacts.length,
      contacts: allCrmContacts
    });
  } catch (error) {
    console.error('Error fetching CRM contacts:', error);
    res.status(500).json({ 
      error: 'Failed to fetch CRM contacts',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/email-sync/start-real-sync - Start real email synchronization
// POST /api/email-sync/fix-base64 - Fix existing base64 encoded emails
router.post('/fix-base64', async (req, res) => {
  try {
    // Get all emails that might be base64 encoded
    const allEmails = await db.select()
      .from(emailMessages)
      .orderBy(desc(emailMessages.createdAt));

    let fixedCount = 0;
    const results = [];

    for (const email of allEmails) {
      // Check if body looks like base64
      if (email.body && isBase64Like(email.body)) {
        try {
          // Decode the base64 content
          const cleanedBase64 = email.body.replace(/[\s\n\r]/g, '');
          const paddedLength = Math.ceil(cleanedBase64.length / 4) * 4;
          const padded = cleanedBase64.padEnd(paddedLength, '=');
          
          const decodedContent = Buffer.from(padded, 'base64').toString('utf8');
          
          // Process the decoded content to extract proper text and HTML
          const processed = processEmailContent(decodedContent);
          
          // Update the email with decoded content
          await db.update(emailMessages)
            .set({
              body: processed.textBody,
              htmlBody: processed.htmlBody || null
            })
            .where(eq(emailMessages.id, email.id));

          fixedCount++;
          results.push({
            id: email.id,
            subject: email.subject,
            originalLength: email.body.length,
            decodedLength: processed.textBody.length,
            hasHtml: !!processed.htmlBody
          });
        } catch (error) {
          console.error(`Failed to decode email ${email.id}:`, error);
        }
      }
    }

    res.json({
      success: true,
      message: `Fixed ${fixedCount} base64 encoded emails`,
      fixedCount,
      results
    });
  } catch (error) {
    console.error('Error fixing base64 emails:', error);
    res.status(500).json({
      error: 'Failed to fix base64 emails',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Helper function to check if content looks like base64
function isBase64Like(content: string): boolean {
  const cleaned = content.replace(/[\s\n\r]/g, '');
  const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
  return cleaned.length > 50 && base64Pattern.test(cleaned);
}

// Helper function to process email content (simplified version)
function processEmailContent(content: string): { textBody: string; htmlBody?: string } {
  // Check if content contains HTML
  const hasHtml = content.includes('<html') || content.includes('<body') || content.includes('<div') || content.includes('<p>');
  
  if (hasHtml) {
    // Extract and clean HTML
    let html = content;
    html = html.replace(/<script[^>]*>.*?<\/script>/gi, '');
    html = html.replace(/<style[^>]*>.*?<\/style>/gi, '');
    
    // Extract text from HTML
    let text = html.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<\/p>/gi, '\n\n');
    text = text.replace(/<[^>]*>/g, ' ');
    text = text.replace(/\s+/g, ' ').trim();
    
    return { textBody: text, htmlBody: html };
  } else {
    // Clean up plain text
    let text = content;
    text = text.replace(/Content-Type:.*?\r?\n/gi, '');
    text = text.replace(/Content-Transfer-Encoding:.*?\r?\n/gi, '');
    text = text.replace(/\r\n/g, '\n');
    text = text.replace(/\s+/g, ' ').trim();
    
    return { textBody: text };
  }
}

router.post('/start-real-sync', async (req, res) => {
  try {
    console.log('Starting real email sync...');
    const result = await realEmailSync.startRealSync();
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        stats: result.stats
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('Real email sync error:', error);
    res.status(500).json({
      success: false,
      message: `Real email sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
});

// POST /api/email-sync/stop-real-sync - Stop real email synchronization
router.post('/stop-real-sync', async (req, res) => {
  try {
    const result = await realEmailSync.stopSync();
    res.json(result);
  } catch (error) {
    console.error('Stop email sync error:', error);
    res.status(500).json({
      success: false,
      message: `Failed to stop email sync: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }
});

// GET /api/email-sync/status - Get real email sync status
router.get('/real-sync-status', async (req, res) => {
  try {
    const status = await realEmailSync.getSyncStatus();
    res.json(status);
  } catch (error) {
    console.error('Get sync status error:', error);
    res.status(500).json({
      isRunning: false,
      activeConnections: 0,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;