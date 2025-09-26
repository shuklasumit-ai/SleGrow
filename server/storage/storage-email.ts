import { eq, desc, and } from 'drizzle-orm';
import { db } from '../db';
import { domains, emailProviders, emailAccounts, auditLogs } from '../../shared/schema';
import type { Domain, InsertDomain, EmailProvider, InsertEmailProvider, EmailAccount, InsertEmailAccount, AuditLog, InsertAuditLog } from '../../shared/schema';
import { BaseStorage } from './base';
import { encryptCredentials, decryptCredentials, isEncrypted } from '../utils/encryption';

export class EmailStorage extends BaseStorage {
  // Domain operations
  async getDomains(): Promise<Domain[]> {
    return await db.select().from(domains).where(eq(domains.isActive, true)).orderBy(desc(domains.createdAt));
  }

  async getDomain(id: number): Promise<Domain | undefined> {
    const [domain] = await db.select().from(domains).where(and(eq(domains.id, id), eq(domains.isActive, true)));
    return domain || undefined;
  }

  async createDomain(insertDomain: InsertDomain): Promise<Domain> {
    const [domain] = await db.insert(domains).values(insertDomain).returning();
    return domain;
  }

  async updateDomain(id: number, updateData: Partial<InsertDomain>): Promise<Domain | undefined> {
    const [domain] = await db.update(domains)
      .set(updateData)
      .where(eq(domains.id, id))
      .returning();
    return domain || undefined;
  }

  async deactivateDomain(id: number): Promise<boolean> {
    const [domain] = await db.update(domains)
      .set({ isActive: false })
      .where(eq(domains.id, id))
      .returning();
    return !!domain;
  }

  // Email Provider operations
  async getEmailProviders(): Promise<EmailProvider[]> {
    return await db.select().from(emailProviders).where(eq(emailProviders.isActive, true)).orderBy(desc(emailProviders.createdAt));
  }

  async getEmailProvider(id: number): Promise<EmailProvider | undefined> {
    const [provider] = await db.select().from(emailProviders).where(and(eq(emailProviders.id, id), eq(emailProviders.isActive, true)));
    return provider || undefined;
  }

  async createEmailProvider(insertProvider: InsertEmailProvider): Promise<EmailProvider> {
    // Encrypt sensitive configuration data
    if (insertProvider.configuration) {
      insertProvider.configuration = encryptCredentials(insertProvider.configuration);
    }
    
    const [provider] = await db.insert(emailProviders).values(insertProvider).returning();
    return provider;
  }

  async updateEmailProvider(id: number, updateData: Partial<InsertEmailProvider>): Promise<EmailProvider | undefined> {
    // Encrypt sensitive configuration data
    if (updateData.configuration) {
      updateData.configuration = encryptCredentials(updateData.configuration);
    }
    
    const [provider] = await db.update(emailProviders)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(emailProviders.id, id))
      .returning();
    return provider || undefined;
  }

  async deactivateEmailProvider(id: number): Promise<boolean> {
    const [provider] = await db.update(emailProviders)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(emailProviders.id, id))
      .returning();
    return !!provider;
  }

  // Email Account operations
  async getEmailAccounts(): Promise<EmailAccount[]> {
    return await db.select().from(emailAccounts).where(eq(emailAccounts.isActive, true)).orderBy(desc(emailAccounts.createdAt));
  }

  async getEmailAccount(id: number): Promise<EmailAccount | undefined> {
    const [account] = await db.select().from(emailAccounts).where(and(eq(emailAccounts.id, id), eq(emailAccounts.isActive, true)));
    return account || undefined;
  }

  async getEmailAccountForSending(id: number): Promise<EmailAccount | undefined> {
    const account = await this.getEmailAccount(id);
    if (!account) return undefined;
    
    // Decrypt credentials for sending
    if (account.credentials && typeof account.credentials === 'string' && isEncrypted(account.credentials)) {
      account.credentials = decryptCredentials(account.credentials);
    }
    
    return account;
  }

  async createEmailAccount(insertAccount: InsertEmailAccount): Promise<EmailAccount> {
    // Encrypt sensitive credentials
    if (insertAccount.credentials) {
      insertAccount.credentials = encryptCredentials(insertAccount.credentials);
    }
    
    const [account] = await db.insert(emailAccounts).values(insertAccount).returning();
    return account;
  }

  async updateEmailAccount(id: number, updateData: Partial<InsertEmailAccount>): Promise<EmailAccount | undefined> {
    // Encrypt sensitive credentials
    if (updateData.credentials) {
      updateData.credentials = encryptCredentials(updateData.credentials);
    }
    
    const [account] = await db.update(emailAccounts)
      .set(updateData)
      .where(eq(emailAccounts.id, id))
      .returning();
    return account || undefined;
  }

  async deactivateEmailAccount(id: number): Promise<boolean> {
    const [account] = await db.update(emailAccounts)
      .set({ isActive: false })
      .where(eq(emailAccounts.id, id))
      .returning();
    return !!account;
  }

  // Audit Log operations
  async getAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    return await db.select().from(auditLogs)
      .where(eq(auditLogs.isArchived, false))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(insertLog).returning();
    return log;
  }

  async archiveOldAuditLogs(daysOld: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
    const result = await db.update(auditLogs)
      .set({ isArchived: true })
      .where(and(
        eq(auditLogs.isArchived, false),
        // lt(auditLogs.createdAt, cutoffDate)
      ))
      .returning();
    
    return result.length;
  }

  // Email Message operations (for tracking/inbox)
  async createEmailMessage(messageData: any): Promise<any> {
    // This method is used for logging sent emails to the inbox system
    // For now, we'll return a success indicator since the inbox system handles this
    console.log('Email message logged:', messageData);
    return {
      id: Date.now(),
      success: true,
      messageId: messageData.messageId || `msg_${Date.now()}`,
      sentAt: messageData.sentAt || new Date()
    };
  }
}