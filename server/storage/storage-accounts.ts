import { eq, desc, and, or, ilike, getTableColumns } from 'drizzle-orm';
import { db } from '../db';
import { accounts, contacts, opportunities, accountActivities, currencies, industries } from '../../shared/schema';
import type { Account, Contact, Opportunity, AccountActivity, InsertAccount, InsertContact, InsertOpportunity, InsertAccountActivity } from '../../shared/schema';
import { BaseStorage } from './base';
import { AdvancedSearchMixin, type AdvancedSearchGroup } from './advanced-search-base';

export class AccountStorage extends AdvancedSearchMixin {
  // Account operations
  async getAccounts(searchTerm?: string): Promise<Account[]> {
    
    const query = db.select({
      id: accounts.id,
      accountName: accounts.accountName,
      accountType: accounts.accountType,
      parentAccountId: accounts.parentAccountId,
      industry: industries.name,
      companySize: accounts.companySize,
      annualRevenue: accounts.annualRevenue,
      headOfficePhone: accounts.headOfficePhone,
      corporateEmail: accounts.corporateEmail,
      website: accounts.website,
      country: accounts.country,
      region: accounts.region,
      city: accounts.city,
      zipCode: accounts.zipCode,
      accountTier: accounts.accountTier,
      customerSegment: accounts.customerSegment,
      territory: accounts.territory,
      assignedAccountManager: accounts.assignedAccountManager,
      salesRegion: accounts.salesRegion,
      engagementScore: accounts.engagementScore,
      lastContactedDate: accounts.lastContactedDate,
      accountStage: accounts.accountStage,
      numberOfContacts: accounts.numberOfContacts,
      numberOfOpenOpportunities: accounts.numberOfOpenOpportunities,
      numberOfClosedWonDeals: accounts.numberOfClosedWonDeals,
      paymentTerms: accounts.paymentTerms,
      currencyId: accounts.currencyId,
      currency: currencies.code,
      totalLifetimeValue: accounts.totalLifetimeValue,
      // Account Owner Management fields
      ownerId: accounts.ownerId,
      ownerAssignedAt: accounts.ownerAssignedAt,
      ownerAssignedBy: accounts.ownerAssignedBy,
      isActive: accounts.isActive,
      createdBy: accounts.createdBy,
      createdAt: accounts.createdAt,
      updatedAt: accounts.updatedAt,
    })
    .from(accounts)
    .leftJoin(currencies, eq(accounts.currencyId, currencies.id))
    .leftJoin(industries, eq(accounts.industry, industries.code));

    // Build the query with search filter
    if (searchTerm) {
      const results = await query
        .where(
          and(
            eq(accounts.isActive, true),
            or(
              ilike(accounts.accountName, `%${searchTerm}%`),
              ilike(accounts.industry, `%${searchTerm}%`),
              ilike(accounts.city, `%${searchTerm}%`),
              ilike(accounts.corporateEmail, `%${searchTerm}%`)
            )
          )
        )
        .orderBy(desc(accounts.createdAt));
      
      return results;
    } else {
      const results = await query
        .where(eq(accounts.isActive, true))
        .orderBy(desc(accounts.createdAt));
      return results;
    }


  }

  async getAccount(id: number): Promise<Account | undefined> {
    const [account] = await db.select({
      id: accounts.id,
      accountName: accounts.accountName,
      accountType: accounts.accountType,
      parentAccountId: accounts.parentAccountId,
      industry: industries.name,
      companySize: accounts.companySize,
      annualRevenue: accounts.annualRevenue,
      headOfficePhone: accounts.headOfficePhone,
      corporateEmail: accounts.corporateEmail,
      website: accounts.website,
      country: accounts.country,
      region: accounts.region,
      city: accounts.city,
      zipCode: accounts.zipCode,
      accountTier: accounts.accountTier,
      customerSegment: accounts.customerSegment,
      territory: accounts.territory,
      assignedAccountManager: accounts.assignedAccountManager,
      salesRegion: accounts.salesRegion,
      engagementScore: accounts.engagementScore,
      lastContactedDate: accounts.lastContactedDate,
      accountStage: accounts.accountStage,
      numberOfContacts: accounts.numberOfContacts,
      numberOfOpenOpportunities: accounts.numberOfOpenOpportunities,
      numberOfClosedWonDeals: accounts.numberOfClosedWonDeals,
      paymentTerms: accounts.paymentTerms,
      currencyId: accounts.currencyId,
      currency: currencies.code,
      totalLifetimeValue: accounts.totalLifetimeValue,
      // Account Owner Management fields
      ownerId: accounts.ownerId,
      ownerAssignedAt: accounts.ownerAssignedAt,
      ownerAssignedBy: accounts.ownerAssignedBy,
      isActive: accounts.isActive,
      createdBy: accounts.createdBy,
      createdAt: accounts.createdAt,
      updatedAt: accounts.updatedAt,
    })
    .from(accounts)
    .leftJoin(currencies, eq(accounts.currencyId, currencies.id))
    .leftJoin(industries, eq(accounts.industry, industries.code))
    .where(and(eq(accounts.id, id), eq(accounts.isActive, true)));
    return account || undefined;
  }

  async createAccount(insertAccount: InsertAccount): Promise<Account> {
    const [account] = await db.insert(accounts).values(insertAccount).returning();
    return account;
  }

  async updateAccount(id: number, updateData: Partial<InsertAccount>): Promise<Account | undefined> {
    const [account] = await db.update(accounts)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(accounts.id, id))
      .returning();
    return account || undefined;
  }

  async deleteAccount(id: number): Promise<boolean> {
    const [account] = await db.update(accounts)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(accounts.id, id))
      .returning();
    return !!account;
  }

  async getAccountsByManager(managerId: number): Promise<Account[]> {
    return await db.select().from(accounts)
      .where(and(eq(accounts.assignedAccountManager, managerId), eq(accounts.isActive, true)))
      .orderBy(desc(accounts.createdAt));
  }

  // Ultra-fast single query that joins all related data in one database call
  async getCompleteAccountData(accountId: number): Promise<{
    account: Account | null;
    contacts: Contact[];
    leads: any[];
    activities: AccountActivity[];
  }> {
    const start = performance.now();
    
    // First get the account data with currency and industry information
    const accountResult = await this.executeRawQuery(`
      SELECT 
        a.id as account_id, a.account_name, a.account_type, a.account_stage, a.website, 
        a.head_office_phone, a.corporate_email, COALESCE(i.name, a.industry) as industry, a.company_size, 
        a.annual_revenue, a.currency_id, c.code as currency, c.symbol as currency_symbol,
        a.country, a.region, a.city, a.is_active,
        a.owner_id, a.owner_assigned_at, a.owner_assigned_by,
        a.created_at as account_created_at, a.updated_at as account_updated_at
      FROM accounts a
      LEFT JOIN currencies c ON a.currency_id = c.id
      LEFT JOIN industries i ON a.industry = i.code
      WHERE a.id = $1 AND a.is_active = true
    `, [accountId]);

    if (!accountResult.length) {
      return {
        account: null,
        contacts: [],
        leads: [],
        activities: []
      };
    }

    // Get contacts that belong specifically to this account
    const contactsResult = await this.executeRawQuery(`
      SELECT 
        id as contact_id, account_id as contact_account_id, first_name, last_name, email as contact_email, 
        phone as contact_phone, title, is_primary, is_active as contact_active,
        created_at as contact_created_at, updated_at as contact_updated_at
      FROM contacts 
      WHERE account_id = $1 AND is_active = true
      ORDER BY created_at DESC
    `, [accountId]);

    // Get leads for this account
    const leadsResult = await this.executeRawQuery(`
      SELECT 
        id as lead_id, lead_id as lead_identifier, lead_name, name as contact_name, 
        company, position, email, phone, status, value, source,
        assigned_to, current_stage_id, stage_set_at,
        created_at as lead_created_at
      FROM leads 
      WHERE company_id = $1
      ORDER BY created_at DESC
    `, [accountId]);

    // Get activities for this account
    const activitiesResult = await this.executeRawQuery(`
      SELECT 
        id as activity_id, activity_type, subject, description as activity_description,
        created_at as activity_created_at
      FROM account_activities 
      WHERE account_id = $1
      ORDER BY created_at DESC
    `, [accountId]);

    const result = accountResult; // Use account result for the main parsing
    
    // Parse the account data with all required fields
    const account = {
      id: result[0].account_id,
      accountName: result[0].account_name,
      accountType: result[0].account_type,
      parentAccountId: null, // Not included in this query
      industry: result[0].industry,
      companySize: result[0].company_size,
      annualRevenue: result[0].annual_revenue,
      headOfficePhone: result[0].head_office_phone,
      corporateEmail: result[0].corporate_email,
      website: result[0].website,
      country: result[0].country,
      region: result[0].region,
      city: result[0].city,
      zipCode: null, // Not included in this query
      accountTier: null, // Not included in this query
      customerSegment: null, // Not included in this query
      territory: null, // Not included in this query
      assignedAccountManager: null, // Not included in this query
      salesRegion: null, // Not included in this query
      engagementScore: 0, // Default value
      lastContactedDate: null, // Not included in this query
      accountStage: result[0].account_stage,
      numberOfContacts: 0, // Default value
      numberOfOpenOpportunities: 0, // Default value
      numberOfClosedWonDeals: 0, // Default value
      paymentTerms: null, // Not included in this query
      currencyId: result[0].currency_id,
      totalLifetimeValue: 0, // Default value
      // Account Owner Management fields  
      ownerId: result[0].owner_id,
      ownerAssignedAt: result[0].owner_assigned_at,
      ownerAssignedBy: result[0].owner_assigned_by,
      isActive: result[0].is_active,
      createdBy: null, // Not included in this query
      createdAt: result[0].account_created_at,
      updatedAt: result[0].account_updated_at
    } as Account;

    const end = performance.now();
    console.log(`getCompleteAccountData(${accountId}) MULTI QUERY took ${end - start}ms`);
    
    // Parse contacts
    const contacts = contactsResult.map(row => ({
      id: row.contact_id,
      accountId: row.contact_account_id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.contact_email,
      phone: row.contact_phone,
      title: row.title,
      isPrimary: row.is_primary,
      isActive: row.contact_active,
      createdAt: row.contact_created_at,
      updatedAt: row.contact_updated_at
    } as Contact));

    // Parse leads
    const leads = leadsResult.map(row => ({
      id: row.lead_id,
      leadId: row.lead_identifier,
      leadName: row.lead_name,
      name: row.contact_name,
      company: row.company,
      position: row.position,
      email: row.email,
      phone: row.phone,
      status: row.status,
      value: row.value,
      source: row.source,
      assignedTo: row.assigned_to,
      currentStageId: row.current_stage_id,
      stageSetAt: row.stage_set_at,
      createdAt: row.lead_created_at
    }));

    // Parse activities
    const activities = activitiesResult.map(row => ({
      id: row.activity_id,
      accountId: accountId,
      activityType: row.activity_type,
      subject: row.subject,
      description: row.activity_description,
      createdAt: row.activity_created_at
    } as AccountActivity));
    
    return {
      account,
      contacts,
      leads,
      activities
    };
  }

  // Advanced search for accounts
  async searchAdvanced(groups: AdvancedSearchGroup[]): Promise<any[]> {
    try {
      // Get table columns for building conditions
      const tableColumns = getTableColumns(accounts);
      
      // Build the advanced search conditions
      const searchConditions = this.buildAdvancedSearchConditions(groups, tableColumns);

      // Build and execute the query
      let query = db
        .select({
          ...getTableColumns(accounts),
          industry: industries.name,
          currency: currencies.code,
        })
        .from(accounts)
        .leftJoin(currencies, eq(accounts.currencyId, currencies.id))
        .leftJoin(industries, eq(accounts.industry, industries.code))
        .where(eq(accounts.isActive, true));

      // Apply search conditions if they exist
      if (searchConditions) {
        query = query.where(and(eq(accounts.isActive, true), searchConditions));
      }

      // Execute query with ordering
      const result = await query.orderBy(desc(accounts.createdAt));
      
      return result;
    } catch (error) {
      console.error('Error in accounts advanced search:', error);
      throw new Error('Failed to execute advanced search on accounts');
    }
  }
}