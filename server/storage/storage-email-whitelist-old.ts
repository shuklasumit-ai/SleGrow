import { db } from '../db';
import { emailWhitelist, emailMessages, type EmailWhitelist, type InsertEmailWhitelist } from '../../shared/schema.js';
import { eq, and, sql } from 'drizzle-orm';

export class EmailWhitelistStorage {
  async getAll(): Promise<EmailWhitelist[]> {
    return await db.select()
      .from(emailWhitelist)
      .where(eq(emailWhitelist.isActive, true))
      .orderBy(emailWhitelist.createdAt);
  }

  async addEmail(data: { email: string; description?: string; createdBy: number }): Promise<EmailWhitelist> {
    // Check if email already exists
    const existing = await db.select()
      .from(emailWhitelist)
      .where(and(
        eq(emailWhitelist.type, 'email'),
        eq(emailWhitelist.email, data.email.toLowerCase()),
        eq(emailWhitelist.isActive, true)
      ));

    if (existing.length > 0) {
      throw new Error('Email address already exists in whitelist');
    }

    const [result] = await db.insert(emailWhitelist)
      .values({
        type: 'email',
        email: data.email.toLowerCase(),
        description: data.description,
        createdBy: data.createdBy,
      })
      .returning();

    return result;
  }

  async addDomain(data: { domain: string; description?: string; createdBy: number }): Promise<EmailWhitelist> {
    // Check if domain already exists
    const existing = await db.select()
      .from(emailWhitelist)
      .where(and(
        eq(emailWhitelist.type, 'domain'),
        eq(emailWhitelist.domain, data.domain.toLowerCase()),
        eq(emailWhitelist.isActive, true)
      ));

    if (existing.length > 0) {
      throw new Error('Domain already exists in whitelist');
    }

    const [result] = await db.insert(emailWhitelist)
      .values({
        type: 'domain',
        domain: data.domain.toLowerCase(),
        description: data.description,
        createdBy: data.createdBy,
      })
      .returning();

    return result;
  }

  async remove(id: number): Promise<boolean> {
    try {
      // First, get the entry to know what type it is
      const entry = await db.select()
        .from(emailWhitelist)
        .where(eq(emailWhitelist.id, id))
        .limit(1);
      
      if (entry.length === 0) {
        return false;
      }
      
      const whitelistEntry = entry[0];
      
      // Remove corresponding emails from inbox based on type
      if (whitelistEntry.type === 'email' && whitelistEntry.email) {
        // Remove emails from this specific email address - exact match or within angle brackets
        await db.delete(emailMessages)
          .where(sql`from_email = ${whitelistEntry.email}`);
        await db.delete(emailMessages)
          .where(sql`from_email LIKE ${'%<' + whitelistEntry.email + '>%'}`);
        console.log(`Removed emails from deleted whitelist email: ${whitelistEntry.email}`);
      } else if (whitelistEntry.type === 'domain' && whitelistEntry.domain) {
        // Remove emails from this domain
        await db.delete(emailMessages)
          .where(sql`from_email LIKE ${'%@' + whitelistEntry.domain + '%'}`);
        console.log(`Removed emails from deleted whitelist domain: ${whitelistEntry.domain}`);
      }
      
      // Soft delete the whitelist entry
      const result = await db.update(emailWhitelist)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(emailWhitelist.id, id))
        .returning();

      return result.length > 0;
    } catch (error) {
      console.error('Error removing whitelist entry and cleaning emails:', error);
      throw error;
    }
  }

  async hardDelete(id: number): Promise<boolean> {
    try {
      // First, get the entry to know what type it is
      const entry = await db.select()
        .from(emailWhitelist)
        .where(eq(emailWhitelist.id, id))
        .limit(1);
      
      if (entry.length === 0) {
        return false;
      }
      
      const whitelistEntry = entry[0];
      
      // Remove corresponding emails from inbox based on type
      if (whitelistEntry.type === 'email' && whitelistEntry.email) {
        // Remove emails from this specific email address - exact match or within angle brackets
        await db.delete(emailMessages)
          .where(sql`from_email = ${whitelistEntry.email}`);
        await db.delete(emailMessages)
          .where(sql`from_email LIKE ${'%<' + whitelistEntry.email + '>%'}`);
        console.log(`Removed emails from deleted whitelist email: ${whitelistEntry.email}`);
      } else if (whitelistEntry.type === 'domain' && whitelistEntry.domain) {
        // Remove emails from this domain
        await db.delete(emailMessages)
          .where(sql`from_email LIKE ${'%@' + whitelistEntry.domain + '%'}`);
        console.log(`Removed emails from deleted whitelist domain: ${whitelistEntry.domain}`);
      }
      
      // Hard delete the whitelist entry
      const result = await db.delete(emailWhitelist)
        .where(eq(emailWhitelist.id, id));
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error deleting whitelist entry and cleaning emails:', error);
      throw error;
    }
  }

  async isWhitelisted(emailAddress: string): Promise<boolean> {
    const cleanEmail = this.extractEmail(emailAddress);
    const domain = cleanEmail.split('@')[1];

    // Check for exact email match
    const emailMatch = await db.select()
      .from(emailWhitelist)
      .where(and(
        eq(emailWhitelist.type, 'email'),
        eq(emailWhitelist.email, cleanEmail),
        eq(emailWhitelist.isActive, true)
      ));

    if (emailMatch.length > 0) {
      return true;
    }

    // Check for domain match
    const domainMatch = await db.select()
      .from(emailWhitelist)
      .where(and(
        eq(emailWhitelist.type, 'domain'),
        eq(emailWhitelist.domain, domain),
        eq(emailWhitelist.isActive, true)
      ));

    return domainMatch.length > 0;
  }

  async getWhitelistedDomains(): Promise<string[]> {
    const domains = await db.select({ domain: emailWhitelist.domain })
      .from(emailWhitelist)
      .where(and(
        eq(emailWhitelist.type, 'domain'),
        eq(emailWhitelist.isActive, true)
      ));

    return domains.map(d => d.domain!).filter(Boolean);
  }

  async getWhitelistedEmails(): Promise<string[]> {
    const emails = await db.select({ email: emailWhitelist.email })
      .from(emailWhitelist)
      .where(and(
        eq(emailWhitelist.type, 'email'),
        eq(emailWhitelist.isActive, true)
      ));

    return emails.map(e => e.email!).filter(Boolean);
  }

  /**
   * Extract clean email from various formats:
   * - "Name <email@domain.com>" -> "email@domain.com"
   * - "email@domain.com" -> "email@domain.com"
   */
  private extractEmail(emailString: string): string {
    const emailMatch = emailString.match(/<(.+)>/);
    return emailMatch ? emailMatch[1].toLowerCase() : emailString.toLowerCase();
  }
}