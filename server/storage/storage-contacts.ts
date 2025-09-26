import { eq, desc, and, or, ilike, getTableColumns } from 'drizzle-orm';
import { db } from '../db';
import { contacts, accounts } from '../../shared/schema';
import type { Contact, InsertContact } from '../../shared/schema';
import { BaseStorage } from './base';
import { AdvancedSearchMixin, type AdvancedSearchGroup } from './advanced-search-base';

export class ContactStorage extends AdvancedSearchMixin {
  // Contact operations
  async getContacts(searchTerm?: string): Promise<Contact[]> {
    if (searchTerm) {
      // Enhanced search with account information
      const results = await db.select({
        id: contacts.id,
        accountId: contacts.accountId,
        firstName: contacts.firstName,
        lastName: contacts.lastName,
        title: contacts.title,
        department: contacts.department,
        email: contacts.email,
        phone: contacts.phone,
        contactType: contacts.contactType,
        contactSource: contacts.contactSource,
        isPrimary: contacts.isPrimary,
        isDecisionMaker: contacts.isDecisionMaker,
        preferredContactMethod: contacts.preferredContactMethod,
        isActive: contacts.isActive,
        createdBy: contacts.createdBy,
        createdAt: contacts.createdAt,
        updatedAt: contacts.updatedAt,
        accountName: accounts.accountName,
      })
      .from(contacts)
      .leftJoin(accounts, eq(contacts.accountId, accounts.id))
      .where(
        and(
          eq(contacts.isActive, true),
          or(
            ilike(contacts.firstName, `%${searchTerm}%`),
            ilike(contacts.lastName, `%${searchTerm}%`),
            ilike(contacts.email, `%${searchTerm}%`),
            ilike(contacts.phone, `%${searchTerm}%`),
            ilike(contacts.title, `%${searchTerm}%`),
            ilike(accounts.accountName, `%${searchTerm}%`)
          )
        )
      )
      .orderBy(desc(contacts.createdAt));
      
      return results;
    } else {
      return await db.select().from(contacts).where(eq(contacts.isActive, true)).orderBy(desc(contacts.createdAt));
    }
  }

  async getContact(id: number): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(and(eq(contacts.id, id), eq(contacts.isActive, true)));
    return contact || undefined;
  }

  async getContactsByAccount(accountId: number): Promise<Contact[]> {
    const start = performance.now();
    
    // Use raw SQL for maximum performance
    const result = await this.executeRawQuery(
      'SELECT * FROM contacts WHERE account_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT 100',
      [accountId]
    );
    
    const end = performance.now();
    console.log(`getContactsByAccount(${accountId}) took ${end - start}ms`);
    return result as Contact[];
  }

  async createContact(insertContact: InsertContact): Promise<Contact> {
    const [contact] = await db.insert(contacts).values(insertContact).returning();
    return contact;
  }

  async updateContact(id: number, updateData: Partial<InsertContact>): Promise<Contact | undefined> {
    const [contact] = await db.update(contacts)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    return contact || undefined;
  }

  async deleteContact(id: number): Promise<boolean> {
    const [contact] = await db.update(contacts)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    return !!contact;
  }

  // Advanced search for contacts
  async searchAdvanced(groups: AdvancedSearchGroup[]): Promise<any[]> {
    try {
      // Get table columns for building conditions
      const tableColumns = getTableColumns(contacts);
      
      // Build the advanced search conditions
      const searchConditions = this.buildAdvancedSearchConditions(groups, tableColumns);

      // Build and execute the query
      let query = db
        .select({
          ...getTableColumns(contacts),
          accountName: accounts.accountName,
        })
        .from(contacts)
        .leftJoin(accounts, eq(contacts.accountId, accounts.id))
        .where(eq(contacts.isActive, true));

      // Apply search conditions if they exist
      if (searchConditions) {
        query = query.where(and(eq(contacts.isActive, true), searchConditions));
      }

      // Execute query with ordering
      const result = await query.orderBy(desc(contacts.createdAt));
      
      return result;
    } catch (error) {
      console.error('Error in contacts advanced search:', error);
      throw new Error('Failed to execute advanced search on contacts');
    }
  }
}