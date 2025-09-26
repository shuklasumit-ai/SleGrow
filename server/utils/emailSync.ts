import { db } from '../db';
import { emailMessages, contacts, users } from '../../shared/schema';
import { eq, or, and, desc } from 'drizzle-orm';
import * as crypto from 'crypto';

interface EmailSyncConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  provider: string;
}

interface ParsedEmail {
  messageId: string;
  threadId?: string;
  subject: string;
  body: string;
  htmlBody?: string;
  fromEmail: string;
  fromName?: string;
  toEmails: string[];
  ccEmails?: string[];
  bccEmails?: string[];
  sentAt: Date;
  priority: 'low' | 'normal' | 'high';
}

export class EmailSyncService {
  private syncConfigs: Map<string, EmailSyncConfig> = new Map();

  constructor() {
    // Initialize with common provider configurations
    this.initializeProviderConfigs();
  }

  private initializeProviderConfigs() {
    // Gmail/Google Workspace
    this.syncConfigs.set('gmail', {
      host: 'imap.gmail.com',
      port: 993,
      secure: true,
      auth: { user: '', pass: '' },
      provider: 'gmail'
    });

    // Microsoft Office 365
    this.syncConfigs.set('office365', {
      host: 'outlook.office365.com',
      port: 993,
      secure: true,
      auth: { user: '', pass: '' },
      provider: 'office365'
    });

    // Outlook.com
    this.syncConfigs.set('outlook', {
      host: 'imap-mail.outlook.com',
      port: 993,
      secure: true,
      auth: { user: '', pass: '' },
      provider: 'outlook'
    });
  }

  /**
   * Generate thread ID for email conversation grouping
   */
  private generateThreadId(subject: string, participants: string[]): string {
    // Normalize subject by removing Re:, Fwd:, etc.
    const normalizedSubject = subject
      .replace(/^(Re:|Fwd:|RE:|FWD:)\s*/i, '')
      .trim()
      .toLowerCase();

    // Sort participants for consistent thread ID
    const sortedParticipants = participants.sort().join(',');
    
    // Create hash for thread ID
    const threadData = `${normalizedSubject}:${sortedParticipants}`;
    return crypto.createHash('md5').update(threadData).digest('hex');
  }

  /**
   * Check if email involves CRM contacts only
   */
  private async validateCrmContact(email: string): Promise<boolean> {
    try {
      // Check if email belongs to internal user
      const user = await db.select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (user.length > 0) return true;

      // Check if email belongs to CRM contact
      const contact = await db.select()
        .from(contacts)
        .where(eq(contacts.email, email))
        .limit(1);

      return contact.length > 0;
    } catch (error) {
      console.error('Error validating CRM contact:', error);
      return false;
    }
  }

  /**
   * Validate if email should be processed (CRM-only policy)
   */
  private async validateEmailForProcessing(parsedEmail: ParsedEmail): Promise<boolean> {
    const allEmails = [
      parsedEmail.fromEmail,
      ...parsedEmail.toEmails,
      ...(parsedEmail.ccEmails || []),
      ...(parsedEmail.bccEmails || [])
    ];

    // Check if at least one participant is a CRM contact
    for (const email of allEmails) {
      if (await this.validateCrmContact(email)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get associated CRM entities for an email
   */
  private async getCrmAssociations(email: string): Promise<{ userId: number | null, contactId: number | null }> {
    let userId: number | null = null;
    let contactId: number | null = null;

    try {
      // Check for internal user
      const user = await db.select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (user.length > 0 && user[0].id) {
        userId = user[0].id;
        console.log(`Found user association: ${email} -> userId: ${userId}`);
      }

      // Check for CRM contact
      const contact = await db.select()
        .from(contacts)
        .where(eq(contacts.email, email))
        .limit(1);

      if (contact.length > 0 && contact[0].id) {
        contactId = contact[0].id;
        console.log(`Found contact association: ${email} -> contactId: ${contactId}`);
      }

      console.log(`CRM associations for ${email}: userId=${userId}, contactId=${contactId}`);
      return { userId, contactId };
    } catch (error) {
      console.error(`Error getting CRM associations for ${email}:`, error);
      return { userId: null, contactId: null };
    }
  }

  /**
   * Process and store synchronized email
   */
  async processSyncedEmail(parsedEmail: ParsedEmail): Promise<boolean> {
    try {
      // Validate CRM-only policy
      if (!(await this.validateEmailForProcessing(parsedEmail))) {
        console.log(`Email ${parsedEmail.messageId} skipped - not CRM related`);
        return false;
      }

      // Check if email already exists by matching subject, fromEmail, and sentAt
      // Since we don't store external messageId in the schema, we use content matching
      const existingEmail = await db.select()
        .from(emailMessages)
        .where(
          and(
            eq(emailMessages.subject, parsedEmail.subject),
            eq(emailMessages.fromEmail, parsedEmail.fromEmail),
            eq(emailMessages.sentAt, parsedEmail.sentAt)
          )
        )
        .limit(1);

      if (existingEmail.length > 0) {
        console.log(`Email with subject "${parsedEmail.subject}" from ${parsedEmail.fromEmail} already exists, skipping`);
        return false;
      }

      // Generate thread ID for conversation grouping
      const allParticipants = [
        parsedEmail.fromEmail,
        ...parsedEmail.toEmails
      ];
      const threadId = this.generateThreadId(parsedEmail.subject, allParticipants);

      // Get CRM associations
      const associations = await this.getCrmAssociations(parsedEmail.fromEmail);

      // Store email in database
      await db.insert(emailMessages).values({
        threadId,
        subject: parsedEmail.subject,
        body: parsedEmail.body,
        htmlBody: parsedEmail.htmlBody,
        fromEmail: parsedEmail.fromEmail,
        fromName: parsedEmail.fromName,
        toEmails: parsedEmail.toEmails,
        ccEmails: parsedEmail.ccEmails || [],
        bccEmails: parsedEmail.bccEmails || [],
        userId: associations.userId,
        contactId: associations.contactId,
        direction: 'received',
        status: 'unread',
        priority: parsedEmail.priority,
        sentAt: parsedEmail.sentAt,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      console.log(`Email ${parsedEmail.messageId} successfully synchronized`);
      return true;
    } catch (error) {
      console.error('Error processing synced email:', error);
      return false;
    }
  }

  /**
   * Get email conversations (threaded messages)
   */
  async getEmailThread(threadId: string) {
    try {
      const threadMessages = await db.select()
        .from(emailMessages)
        .where(eq(emailMessages.threadId, threadId))
        .orderBy(desc(emailMessages.createdAt));

      return threadMessages;
    } catch (error) {
      console.error('Error fetching email thread:', error);
      return [];
    }
  }

  /**
   * Start background email synchronization
   */
  async startBackgroundSync(emailAccount: any): Promise<void> {
    console.log(`Starting background sync for configured email account: ${emailAccount.email}`);
    
    // In a real implementation, this would:
    // 1. Connect to IMAP server using emailAccount credentials
    // 2. Fetch new emails since last sync
    // 3. Parse email content and headers
    // 4. Process each email through processSyncedEmail()
    // 5. Update last sync timestamp
    
    // For demo purposes, we'll simulate receiving a new email to the configured account
    await this.simulateIncomingEmail(emailAccount.email);
  }

  /**
   * Simulate incoming email for demo purposes
   */
  private async simulateIncomingEmail(targetEmail?: string): Promise<void> {
    const recipientEmail = targetEmail || 'admin@system.local';
    
    const demoEmail: ParsedEmail = {
      messageId: `demo_${Date.now()}`,
      subject: 'New Lead Inquiry - Manufacturing Equipment',
      body: 'Hello, I am interested in your manufacturing equipment solutions. Could we schedule a call to discuss our requirements?',
      fromEmail: 'prospect@manufacturing.com',
      fromName: 'John Smith',
      toEmails: [recipientEmail],
      sentAt: new Date(),
      priority: 'normal'
    };

    // Add demo contact if not exists
    try {
      await db.insert(contacts).values({
        accountId: 1, // Assuming first account exists
        firstName: 'John',
        lastName: 'Smith',
        email: 'prospect@manufacturing.com',
        title: 'Operations Manager',
        department: 'Operations',
        contactType: 'business',
        contactSource: 'email',
        isPrimary: false,
        isDecisionMaker: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      // Contact might already exist, continue
    }

    await this.processSyncedEmail(demoEmail);
  }

  /**
   * Get threading statistics
   */
  async getThreadingStats() {
    try {
      const stats = await db.select({
        totalThreads: db.$count(emailMessages, eq(emailMessages.threadId, emailMessages.threadId)),
        totalMessages: db.$count(emailMessages)
      }).from(emailMessages);

      return stats[0] || { totalThreads: 0, totalMessages: 0 };
    } catch (error) {
      console.error('Error getting threading stats:', error);
      return { totalThreads: 0, totalMessages: 0 };
    }
  }
}

export const emailSyncService = new EmailSyncService();