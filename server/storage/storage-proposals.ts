import { db } from '../db';
import { 
  proposalTemplates, 
  proposalComponents, 
  proposals, 
  proposalComponentInstances,
  proposalActivityLog,
  proposalTemplateVersions
} from '@shared/schema';
import { 
  type InsertProposalTemplate, 
  type UpdateProposalTemplate,
  type InsertProposalComponent,
  type UpdateProposalComponent,
  type InsertProposal,
  type UpdateProposal,
  type InsertProposalComponentInstance,
  type UpdateProposalComponentInstance,
  type InsertProposalActivityLog,
  type InsertProposalTemplateVersion
} from '@shared/schema';
import { eq, and, desc, sql, count } from 'drizzle-orm';
import { generateProposalNumber } from '../utils/proposal-utils';

export class ProposalTemplateStorage {
  async getAll(filters: any = {}) {
    const query = db.select().from(proposalTemplates);
    
    const conditions = [];
    if (filters.industry) conditions.push(eq(proposalTemplates.industry, filters.industry));
    if (filters.templateType) conditions.push(eq(proposalTemplates.templateType, filters.templateType));
    if (typeof filters.isActive === 'boolean') conditions.push(eq(proposalTemplates.isActive, filters.isActive));
    
    if (conditions.length > 0) {
      query.where(and(...conditions));
    }
    
    return query.orderBy(desc(proposalTemplates.createdAt));
  }

  async getById(id: number) {
    const result = await db.select().from(proposalTemplates).where(eq(proposalTemplates.id, id));
    return result[0] || null;
  }

  async create(data: InsertProposalTemplate) {
    // JSONB columns handle objects directly, no need to stringify/parse
    const result = await db.insert(proposalTemplates).values(data).returning();
    return result[0];
  }

  async update(id: number, data: UpdateProposalTemplate) {
    // JSONB columns handle objects directly, no need to stringify/parse
    const processedData = {
      ...data,
      updatedAt: new Date()
    };
    
    const result = await db.update(proposalTemplates)
      .set(processedData)
      .where(eq(proposalTemplates.id, id))
      .returning();
      
    return result[0];
  }

  async delete(id: number) {
    const result = await db.delete(proposalTemplates).where(eq(proposalTemplates.id, id));
    return result.rowCount > 0;
  }

  async incrementUsage(id: number) {
    await db.update(proposalTemplates)
      .set({ 
        usageCount: sql`${proposalTemplates.usageCount} + 1`,
        lastUsedAt: new Date()
      })
      .where(eq(proposalTemplates.id, id));
  }

  async getStatistics() {
    // Get total templates count
    const totalResult = await db.select({ count: count() }).from(proposalTemplates);
    const total = totalResult[0]?.count || 0;

    // Get active templates count
    const activeResult = await db.select({ count: count() })
      .from(proposalTemplates)
      .where(eq(proposalTemplates.isActive, true));
    const active = activeResult[0]?.count || 0;

    // Get draft templates count
    const draftResult = await db.select({ count: count() })
      .from(proposalTemplates)
      .where(eq(proposalTemplates.isActive, false));
    const draft = draftResult[0]?.count || 0;

    // Get component type statistics by counting components grouped by type
    const componentStats = await db.select({
      componentType: proposalComponents.componentType,
      count: count()
    })
    .from(proposalComponents)
    .groupBy(proposalComponents.componentType);

    // Build component type counts
    const componentCounts = {
      coverPages: 0,
      executiveSummaries: 0,
      productSpecs: 0,
      specialConditions: 0,
      conclusionPages: 0
    };

    componentStats.forEach(stat => {
      switch (stat.componentType) {
        case 'cover_page':
          componentCounts.coverPages = stat.count;
          break;
        case 'executive_summary':
          componentCounts.executiveSummaries = stat.count;
          break;
        case 'product_specification':
          componentCounts.productSpecs = stat.count;
          break;
        case 'special_conditions':
          componentCounts.specialConditions = stat.count;
          break;
        case 'conclusion_page':
          componentCounts.conclusionPages = stat.count;
          break;
      }
    });

    return {
      total,
      active,
      draft,
      ...componentCounts
    };
  }
}

export class ProposalComponentStorage {
  async getByTemplateId(templateId: number) {
    return db.select()
      .from(proposalComponents)
      .where(eq(proposalComponents.templateId, templateId))
      .orderBy(proposalComponents.sortOrder);
  }

  async getById(id: number) {
    const result = await db.select().from(proposalComponents).where(eq(proposalComponents.id, id));
    return result[0] || null;
  }

  async create(data: InsertProposalComponent) {
    const result = await db.insert(proposalComponents).values(data).returning();
    return result[0];
  }

  async update(id: number, data: UpdateProposalComponent) {
    const result = await db.update(proposalComponents)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(proposalComponents.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: number) {
    const result = await db.delete(proposalComponents).where(eq(proposalComponents.id, id));
    return result.rowCount > 0;
  }

  async updateSortOrder(componentUpdates: { id: number; sortOrder: number }[]) {
    for (const update of componentUpdates) {
      await db.update(proposalComponents)
        .set({ sortOrder: update.sortOrder })
        .where(eq(proposalComponents.id, update.id));
    }
  }
}

export class ProposalStorage {
  // New methods for proposal workflow
  async getLeadsForProposals() {
    const result = await db.execute(sql`
      SELECT 
        l.id,
        COALESCE(l.lead_name, l.name) as "leadName",
        l.name as "contactName",
        a.account_name as "accountName",
        l.status,
        l.value as "potentialValue",
        curr.symbol as "currency"
      FROM leads l
      LEFT JOIN accounts a ON l.company_id = a.id
      LEFT JOIN currencies curr ON a.currency_id = curr.id
      WHERE l.status IN ('qualified', 'negotiation', 'proposal_sent', 'new', 'contacted')
      ORDER BY COALESCE(l.lead_name, l.name), l.name
    `);
    return result.rows;
  }

  async getProposalOrganization(leadId: number) {
    // Ensure table exists first
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS proposal_organizations (
        id SERIAL PRIMARY KEY,
        lead_id INTEGER NOT NULL UNIQUE,
        component_settings JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    const existingOrganization = await db.execute(sql`
      SELECT 
        lead_id as "leadId",
        component_settings as "components",
        created_at as "createdAt"
      FROM proposal_organizations 
      WHERE lead_id = ${leadId}
    `);

    if (existingOrganization.rows.length === 0) {
      return { hasOrganization: false };
    }

    const versions = await db.execute(sql`
      SELECT version, created_at
      FROM proposals 
      WHERE lead_id = ${leadId}
      ORDER BY version DESC
    `);

    return {
      hasOrganization: true,
      components: existingOrganization.rows[0].components,
      latestVersion: versions.rows[0]?.version || null,
      totalVersions: versions.rows.length
    };
  }

  async saveProposalOrganization(leadId: number, components: any) {
    // First create proposal_organizations table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS proposal_organizations (
        id SERIAL PRIMARY KEY,
        lead_id INTEGER NOT NULL UNIQUE,
        component_settings JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    const result = await db.execute(sql`
      INSERT INTO proposal_organizations (lead_id, component_settings)
      VALUES (${leadId}, ${JSON.stringify(components)})
      ON CONFLICT (lead_id) DO UPDATE SET
        component_settings = ${JSON.stringify(components)},
        updated_at = NOW()
      RETURNING *
    `);

    return result.rows[0];
  }

  async createProposalVersion(leadId: number, createdBy: number) {
    // Get existing versions to determine next version number
    const existingVersions = await db.execute(sql`
      SELECT version FROM proposals WHERE lead_id = ${leadId} ORDER BY version DESC LIMIT 1
    `);

    let nextVersion = '1.0';
    if (existingVersions.rows.length > 0) {
      const lastVersion = existingVersions.rows[0].version;
      const [major, minor] = lastVersion.split('.').map(Number);
      nextVersion = `${major}.${minor + 1}`;
    }

    // Get lead and account information
    const leadInfo = await db.execute(sql`
      SELECT l.lead_name, l.account_id, a.account_name
      FROM leads l
      LEFT JOIN accounts a ON l.account_id = a.id
      WHERE l.id = ${leadId}
    `);

    if (leadInfo.rows.length === 0) {
      throw new Error('Lead not found');
    }

    const { lead_name, account_id, account_name } = leadInfo.rows[0];
    const proposalNumber = generateProposalNumber();

    const result = await db.insert(proposals).values({
      proposalNumber,
      leadId,
      accountId: account_id,
      version: nextVersion,
      title: `Proposal for ${lead_name}`,
      status: 'draft',
      createdBy,
      updatedBy: createdBy
    }).returning();

    return {
      proposalId: result[0].id,
      version: nextVersion,
      proposalNumber
    };
  }

  async getAll(filters: any = {}) {
    const query = db.select({
      proposal: proposals,
      template: {
        id: proposalTemplates.id,
        name: proposalTemplates.name,
        templateType: proposalTemplates.templateType
      }
    })
    .from(proposals)
    .leftJoin(proposalTemplates, eq(proposals.templateId, proposalTemplates.id));
    
    const conditions = [];
    if (filters.leadId) conditions.push(eq(proposals.leadId, filters.leadId));
    if (filters.accountId) conditions.push(eq(proposals.accountId, filters.accountId));
    if (filters.status) conditions.push(eq(proposals.status, filters.status));
    if (filters.createdBy) conditions.push(eq(proposals.createdBy, filters.createdBy));
    
    if (conditions.length > 0) {
      query.where(and(...conditions));
    }
    
    return query.orderBy(desc(proposals.createdAt));
  }

  async getById(id: number) {
    const result = await db.select({
      proposal: proposals,
      template: proposalTemplates
    })
    .from(proposals)
    .leftJoin(proposalTemplates, eq(proposals.templateId, proposalTemplates.id))
    .where(eq(proposals.id, id));
    
    return result[0] || null;
  }

  async create(data: InsertProposal) {
    // Generate proposal number
    const proposalNumber = await generateProposalNumber();
    
    const result = await db.insert(proposals).values({
      ...data,
      proposalNumber
    }).returning();
    
    return result[0];
  }

  async update(id: number, data: UpdateProposal) {
    const result = await db.update(proposals)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(proposals.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: number) {
    const result = await db.delete(proposals).where(eq(proposals.id, id));
    return result.rowCount > 0;
  }

  async updateStatus(id: number, status: string, metadata?: any) {
    const updateData: any = { status, updatedAt: new Date() };
    
    // Set specific timestamps based on status
    if (status === 'sent') updateData.sentAt = new Date();
    if (status === 'viewed') updateData.viewedAt = new Date();
    if (status === 'approved') updateData.approvedAt = new Date();
    if (status === 'accepted') updateData.acceptedAt = new Date();
    if (status === 'rejected') updateData.clientRejectedAt = new Date();

    const result = await db.update(proposals)
      .set(updateData)
      .where(eq(proposals.id, id))
      .returning();
    
    return result[0] || null;
  }

  async incrementViewCount(id: number) {
    await db.update(proposals)
      .set({ 
        viewCount: sql`${proposals.viewCount} + 1`,
        lastViewedAt: new Date()
      })
      .where(eq(proposals.id, id));
  }

  async getStatistics() {
    const totalProposals = await db.select({ count: count() }).from(proposals);
    const draftProposals = await db.select({ count: count() }).from(proposals).where(eq(proposals.status, 'draft'));
    const sentProposals = await db.select({ count: count() }).from(proposals).where(eq(proposals.status, 'sent'));
    const acceptedProposals = await db.select({ count: count() }).from(proposals).where(eq(proposals.status, 'accepted'));
    
    return {
      total: totalProposals[0]?.count || 0,
      draft: draftProposals[0]?.count || 0,
      sent: sentProposals[0]?.count || 0,
      accepted: acceptedProposals[0]?.count || 0,
      conversionRate: sentProposals[0]?.count > 0 
        ? ((acceptedProposals[0]?.count || 0) / (sentProposals[0]?.count || 1) * 100).toFixed(2)
        : '0.00'
    };
  }
}

export class ProposalComponentInstanceStorage {
  async getByProposalId(proposalId: number) {
    return db.select({
      instance: proposalComponentInstances,
      component: proposalComponents
    })
    .from(proposalComponentInstances)
    .leftJoin(proposalComponents, eq(proposalComponentInstances.componentId, proposalComponents.id))
    .where(eq(proposalComponentInstances.proposalId, proposalId))
    .orderBy(proposalComponentInstances.sortOrder);
  }

  async create(data: InsertProposalComponentInstance) {
    const result = await db.insert(proposalComponentInstances).values(data).returning();
    return result[0];
  }

  async update(id: number, data: UpdateProposalComponentInstance) {
    const result = await db.update(proposalComponentInstances)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(proposalComponentInstances.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: number) {
    const result = await db.delete(proposalComponentInstances).where(eq(proposalComponentInstances.id, id));
    return result.rowCount > 0;
  }

  async bulkCreate(instances: InsertProposalComponentInstance[]) {
    const result = await db.insert(proposalComponentInstances).values(instances).returning();
    return result;
  }
}

export class ProposalActivityLogStorage {
  async getByProposalId(proposalId: number) {
    return db.select()
      .from(proposalActivityLog)
      .where(eq(proposalActivityLog.proposalId, proposalId))
      .orderBy(desc(proposalActivityLog.createdAt));
  }

  async create(data: InsertProposalActivityLog) {
    const result = await db.insert(proposalActivityLog).values(data).returning();
    return result[0];
  }
}

export class ProposalTemplateVersionStorage {
  async getByTemplateId(templateId: number) {
    return db.select()
      .from(proposalTemplateVersions)
      .where(eq(proposalTemplateVersions.templateId, templateId))
      .orderBy(desc(proposalTemplateVersions.createdAt));
  }

  async create(data: InsertProposalTemplateVersion) {
    const result = await db.insert(proposalTemplateVersions).values(data).returning();
    return result[0];
  }

  async setActiveVersion(templateId: number, versionId: number) {
    // Deactivate all versions for this template
    await db.update(proposalTemplateVersions)
      .set({ isActive: false })
      .where(eq(proposalTemplateVersions.templateId, templateId));
    
    // Activate the specified version
    await db.update(proposalTemplateVersions)
      .set({ isActive: true })
      .where(eq(proposalTemplateVersions.id, versionId));
  }
}