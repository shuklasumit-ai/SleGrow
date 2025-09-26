import { db } from "../db";
import { 
  emailMessages, 
  emailAttachments, 
  emailDrafts,
  contacts,
  users,
  leads,
  type EmailMessage,
  type InsertEmailMessage,
  type EmailAttachment,
  type InsertEmailAttachment,
  type EmailDraft,
  type InsertEmailDraft
} from "../../shared/schema";
import { eq, desc, and, or, inArray, like, count, isNull, isNotNull, ne } from "drizzle-orm";

export class InboxStorage {
  // Email Messages CRUD Operations
  
  async getAllMessages(
    filters?: {
      limit?: number;
      offset?: number;
      search?: string;
    }
  ): Promise<EmailMessage[]> {
    const whereConditions: any[] = [];
    
    // Only show active messages (not deleted or archived)
    whereConditions.push(
      and(
        ne(emailMessages.status, 'deleted'),
        ne(emailMessages.status, 'archived')
      )
    );
    
    // Search functionality
    if (filters?.search) {
      whereConditions.push(
        or(
          like(emailMessages.subject, `%${filters.search}%`),
          like(emailMessages.body, `%${filters.search}%`),
          like(emailMessages.fromEmail, `%${filters.search}%`)
        )
      );
    }
    
    // Build query
    let query = db.select().from(emailMessages);
    
    if (whereConditions.length > 0) {
      query = query.where(and(...whereConditions)) as any;
    }
    
    // Apply ordering and pagination
    query = query.orderBy(desc(emailMessages.createdAt)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset) as any;
    }
    
    return query;
  }

  async getInboxMessages(
    userId?: number, 
    filters?: {
      status?: string;
      direction?: string;
      contactId?: number;
      leadId?: number;
      limit?: number;
      offset?: number;
      search?: string;
    }
  ): Promise<EmailMessage[]> {
    const whereConditions: any[] = [];
    
    // User-specific filtering (user's sent emails or emails involving their contacts)
    if (userId) {
      whereConditions.push(
        or(
          eq(emailMessages.userId, userId),
          // Include emails from contacts in CRM
          isNotNull(emailMessages.contactId)
        )
      );
    }
    
    // Apply filters
    if (filters?.status) {
      whereConditions.push(eq(emailMessages.status, filters.status));
    }
    
    if (filters?.direction) {
      whereConditions.push(eq(emailMessages.direction, filters.direction));
    }
    
    if (filters?.contactId) {
      whereConditions.push(eq(emailMessages.contactId, filters.contactId));
    }
    
    if (filters?.leadId) {
      whereConditions.push(eq(emailMessages.leadId, filters.leadId));
    }
    
    // Search functionality
    if (filters?.search) {
      whereConditions.push(
        or(
          like(emailMessages.subject, `%${filters.search}%`),
          like(emailMessages.body, `%${filters.search}%`),
          like(emailMessages.fromEmail, `%${filters.search}%`)
        )
      );
    }
    
    // Build query
    let query = db.select().from(emailMessages);
    
    if (whereConditions.length > 0) {
      query = query.where(and(...whereConditions)) as any;
    }
    
    // Apply ordering and pagination
    query = query.orderBy(desc(emailMessages.createdAt)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset || 0) as any;
    }
    
    return await query;
  }
  
  async getEmailMessage(id: number): Promise<EmailMessage | undefined> {
    const [message] = await db.select()
      .from(emailMessages)
      .where(eq(emailMessages.id, id));
    return message || undefined;
  }
  
  async createEmailMessage(insertMessage: InsertEmailMessage): Promise<EmailMessage> {
    // Import whitelist storage for dynamic checking
    const { EmailWhitelistStorage } = await import('./storage-email-whitelist');
    const whitelistStorage = new EmailWhitelistStorage();
    
    // Check if the sender email is whitelisted
    const isWhitelisted = await whitelistStorage.isWhitelisted(insertMessage.fromEmail);
    
    // Only validate CRM contacts if email is not whitelisted
    if (!isWhitelisted) {
      const allEmails = [
        insertMessage.fromEmail,
        ...insertMessage.toEmails,
        ...(insertMessage.ccEmails || []),
        ...(insertMessage.bccEmails || [])
      ];
      await this.validateCRMContacts(allEmails);
    } else {
      console.log(`Bypassing CRM validation for whitelisted email: ${insertMessage.fromEmail}`);
    }
    
    const [message] = await db.insert(emailMessages)
      .values(insertMessage)
      .returning();
    return message;
  }
  
  async updateEmailMessage(id: number, updates: Partial<InsertEmailMessage>): Promise<EmailMessage | undefined> {
    const [message] = await db.update(emailMessages)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(emailMessages.id, id))
      .returning();
    return message || undefined;
  }
  
  async markAsRead(id: number): Promise<EmailMessage | undefined> {
    return this.updateEmailMessage(id, { 
      status: 'read', 
      readAt: new Date() 
    });
  }
  
  async archiveMessage(id: number): Promise<EmailMessage | undefined> {
    return this.updateEmailMessage(id, { status: 'archived' });
  }
  
  async deleteMessage(id: number): Promise<EmailMessage | undefined> {
    return this.updateEmailMessage(id, { status: 'deleted' });
  }
  
  // Email Attachments Operations
  
  async getMessageAttachments(messageId: number): Promise<EmailAttachment[]> {
    return await db.select()
      .from(emailAttachments)
      .where(eq(emailAttachments.messageId, messageId));
  }
  
  async createAttachment(insertAttachment: InsertEmailAttachment): Promise<EmailAttachment> {
    const [attachment] = await db.insert(emailAttachments)
      .values(insertAttachment)
      .returning();
    return attachment;
  }
  
  // Email Drafts Operations
  
  async getUserDrafts(userId: number): Promise<EmailDraft[]> {
    return await db.select()
      .from(emailDrafts)
      .where(eq(emailDrafts.userId, userId))
      .orderBy(desc(emailDrafts.updatedAt));
  }
  
  async createDraft(insertDraft: InsertEmailDraft): Promise<EmailDraft> {
    // Validate CRM-only policy for draft recipients
    const allEmails = [
      ...insertDraft.toEmails,
      ...(insertDraft.ccEmails || []),
      ...(insertDraft.bccEmails || [])
    ];
    
    await this.validateCRMContacts(allEmails);
    
    const [draft] = await db.insert(emailDrafts)
      .values(insertDraft)
      .returning();
    return draft;
  }
  
  async updateDraft(id: number, updates: Partial<InsertEmailDraft>): Promise<EmailDraft | undefined> {
    const [draft] = await db.update(emailDrafts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(emailDrafts.id, id))
      .returning();
    return draft || undefined;
  }
  
  async deleteDraft(id: number): Promise<boolean> {
    const result = await db.delete(emailDrafts)
      .where(eq(emailDrafts.id, id))
      .returning();
    return result.length > 0;
  }
  
  // Utility Methods
  
  async getUnreadCount(userId?: number): Promise<number> {
    let query = db.select({ count: count() }).from(emailMessages);
    
    const whereConditions: any[] = [
      eq(emailMessages.status, 'unread'),
      ne(emailMessages.status, 'deleted'),
      ne(emailMessages.status, 'archived')
    ];
    
    if (userId) {
      whereConditions.push(
        or(
          eq(emailMessages.userId, userId),
          isNotNull(emailMessages.contactId)
        )
      );
    }
    
    const result = await query.where(and(...whereConditions));
    return result[0]?.count || 0;
  }
  
  async getEmailThread(threadId: string): Promise<EmailMessage[]> {
    return await db.select()
      .from(emailMessages)
      .where(eq(emailMessages.threadId, threadId))
      .orderBy(emailMessages.sentAt || emailMessages.createdAt);
  }
  
  async getCRMContacts(): Promise<Array<{email: string, name: string, type: 'user' | 'contact' | 'lead'}>> {
    const allContacts: Array<{email: string, name: string, type: 'user' | 'contact' | 'lead'}> = [];
    
    // Get all users
    const userResults = await db.select({
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName
    }).from(users).where(eq(users.isActive, true));
    
    userResults.forEach(user => {
      if (user.email) {
        allContacts.push({
          email: user.email,
          name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
          type: 'user'
        });
      }
    });
    
    // Get all contacts
    const contactResults = await db.select({
      email: contacts.email,
      firstName: contacts.firstName,
      lastName: contacts.lastName
    }).from(contacts).where(eq(contacts.isActive, true));
    
    contactResults.forEach(contact => {
      if (contact.email) {
        allContacts.push({
          email: contact.email,
          name: `${contact.firstName} ${contact.lastName}`.trim(),
          type: 'contact'
        });
      }
    });
    
    // Get all leads
    const leadResults = await db.select({
      email: leads.email,
      name: leads.name
    }).from(leads);
    
    leadResults.forEach(lead => {
      if (lead.email) {
        allContacts.push({
          email: lead.email,
          name: lead.name,
          type: 'lead'
        });
      }
    });
    
    return allContacts;
  }
  
  private async validateCRMContacts(emails: string[]): Promise<void> {
    if (!emails || emails.length === 0) return;
    
    // Allow emails from whitelisted domains (like bidnet.com, smopl.biz) regardless of CRM status
    const whitelistedDomains = ['bidnet.com', 'smopl.biz'];
    
    // Check if any email is from whitelisted domain - if so, bypass all validation
    const hasWhitelistedEmail = emails.some(email => {
      // Extract email from "Name <email@domain.com>" format
      const emailMatch = email.match(/<(.+)>/);
      const actualEmail = emailMatch ? emailMatch[1] : email;
      const domain = actualEmail.split('@')[1];
      return whitelistedDomains.includes(domain);
    });
    
    if (hasWhitelistedEmail) {
      console.log('Email contains whitelisted domain, bypassing CRM validation');
      return; // Allow all emails if any are from whitelisted domains
    }
    
    // Only validate CRM contacts for non-whitelisted emails
    const crmContacts = await this.getCRMContacts();
    const crmEmails = new Set(crmContacts.map(c => c.email.toLowerCase()));
    
    const invalidEmails = emails.filter(email => {
      const emailMatch = email.match(/<(.+)>/);
      const actualEmail = emailMatch ? emailMatch[1] : email;
      return !crmEmails.has(actualEmail.toLowerCase());
    });
    
    if (invalidEmails.length > 0) {
      throw new Error(
        `CRM-Only Policy Violation: The following email addresses are not in the CRM system or whitelisted domains: ${invalidEmails.join(', ')}. ` +
        'Only emails involving users, contacts, leads, or whitelisted domains (bidnet.com, smopl.biz) are allowed.'
      );
    }
  }
}