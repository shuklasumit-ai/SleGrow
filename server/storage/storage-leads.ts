import { eq, desc, and, sql, getTableColumns } from 'drizzle-orm';
import { db } from '../db';
import { leads, leadProgressionTracking, leadProgressionPhases, leadStages, manualProgressionLeadTracking, accounts, currencies } from '../../shared/schema';
import type { Lead, InsertLead } from '../../shared/schema';
import { BaseStorage } from './base';
import { AdvancedSearchMixin, type AdvancedSearchGroup } from './advanced-search-base';

export class LeadStorage extends AdvancedSearchMixin {
  // Note: Lead Form operations are handled by LeadFormStorage in storage-lead-forms.ts

  // Lead operations
  async getLeads(): Promise<any[]> {
    const result = await db
      .select({
        ...getTableColumns(leads),
        currentStage: {
          id: leadStages.id,
          name: leadStages.name,
          code: leadStages.code,
          color: leadStages.color,
          isEndStage: leadStages.isEndStage,
        },
        accountCurrency: {
          id: currencies.id,
          code: currencies.code,
          name: currencies.name,
          symbol: currencies.symbol
        }
      })
      .from(leads)
      .leftJoin(leadStages, eq(leads.currentStageId, leadStages.id))
      .leftJoin(accounts, eq(leads.companyId, accounts.id))
      .leftJoin(currencies, eq(accounts.currencyId, currencies.id))
      .orderBy(desc(leads.createdAt));
    
    return result;
  }

  async getLeadsWithProgression(): Promise<any[]> {
    // First get all leads
    const allLeads = await this.getLeads();
    
    // For each lead, check if they have progression data (either configured or manual)
    const leadsWithProgression = await Promise.all(
      allLeads.map(async (lead) => {
        try {
          // Simplified approach: just check if any progression records exist
          const [configuredCount] = await db
            .select({ count: sql`count(*)` })
            .from(leadProgressionTracking)
            .where(and(
              eq(leadProgressionTracking.leadId, lead.id),
              eq(leadProgressionTracking.status, 'active')
            ));

          const [manualCount] = await db
            .select({ count: sql`count(*)` })
            .from(manualProgressionLeadTracking)
            .where(and(
              eq(manualProgressionLeadTracking.leadId, lead.id),
              eq(manualProgressionLeadTracking.status, 'active')
            ));

          const hasConfiguredProgression = Number(configuredCount?.count || 0) > 0;
          const hasManualProgression = Number(manualCount?.count || 0) > 0;
          const hasAnyProgression = hasConfiguredProgression || hasManualProgression;

          // If there's progression, get the detailed data
          let currentPhase = null;
          let progressionScore = null;

          if (hasConfiguredProgression) {
            const configData = await db
              .select({
                currentPoints: leadProgressionTracking.currentPoints,
                phaseName: leadProgressionPhases.name
              })
              .from(leadProgressionTracking)
              .leftJoin(leadProgressionPhases, eq(leadProgressionTracking.phaseId, leadProgressionPhases.id))
              .where(and(
                eq(leadProgressionTracking.leadId, lead.id),
                eq(leadProgressionTracking.status, 'active')
              ))
              .limit(1);
              
            if (configData.length > 0) {
              currentPhase = configData[0]?.phaseName || null;
              progressionScore = configData[0]?.currentPoints || null;
            }
          } else if (hasManualProgression) {
            const manualData = await db
              .select({
                totalPoints: manualProgressionLeadTracking.totalPoints,
                phaseName: leadProgressionPhases.name
              })
              .from(manualProgressionLeadTracking)
              .leftJoin(leadProgressionPhases, eq(manualProgressionLeadTracking.currentPhaseId, leadProgressionPhases.id))
              .where(and(
                eq(manualProgressionLeadTracking.leadId, lead.id),
                eq(manualProgressionLeadTracking.status, 'active')
              ))
              .limit(1);
              
            if (manualData.length > 0) {
              currentPhase = manualData[0]?.phaseName || null;
              progressionScore = manualData[0]?.totalPoints || null;
            }
          }

          return {
            ...lead,
            currentPhase,
            progressionScore,
            progressionStarted: hasAnyProgression
          };
        } catch (error) {
          // If there's an error querying progression data, return lead without progression
          return {
            ...lead,
            currentPhase: null,
            progressionScore: null,
            progressionStarted: false
          };
        }
      })
    );
    
    return leadsWithProgression;
  }

  async getLead(id: number): Promise<Lead | undefined> {
    const [result] = await db
      .select({
        ...getTableColumns(leads),
        currentStage: {
          id: leadStages.id,
          name: leadStages.name,
          code: leadStages.code,
          isEndStage: leadStages.isEndStage,
        },
        // Include progression scoring data
        currentPhase: leadProgressionPhases.name,
        totalPhaseScore: leadProgressionTracking.totalPhaseScore,
        totalLeadScore: leadProgressionTracking.totalLeadScore,
        currentPoints: leadProgressionTracking.currentPoints,
      })
      .from(leads)
      .leftJoin(leadStages, eq(leads.currentStageId, leadStages.id))
      .leftJoin(leadProgressionTracking, and(
        eq(leadProgressionTracking.leadId, leads.id),
        eq(leadProgressionTracking.status, 'active')
      ))
      .leftJoin(leadProgressionPhases, eq(leadProgressionTracking.phaseId, leadProgressionPhases.id))
      .where(eq(leads.id, id));
    
    return result || undefined;
  }

  async getLeadById(id: number): Promise<Lead | undefined> {
    return this.getLead(id);
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    // Generate unique Lead ID
    const leadId = await this.generateLeadId();
    
    // If no leadName provided, use default format "Lead Name - [Lead ID]"
    const finalLeadName = insertLead.leadName || `Lead Name - ${leadId}`;
    
    // Get the begin stage if no currentStageId is provided
    let currentStageId = insertLead.currentStageId;
    if (!currentStageId) {
      const [beginStage] = await db
        .select({ id: leadStages.id })
        .from(leadStages)
        .where(eq(leadStages.isBeginStage, true))
        .limit(1);
      
      if (beginStage) {
        currentStageId = beginStage.id;
      }
    }
    
    const leadData = {
      ...insertLead,
      leadId,
      leadName: finalLeadName,
      currentStageId,
    };
    
    const [lead] = await db.insert(leads).values(leadData).returning();
    return lead;
  }

  private async generateLeadId(): Promise<string> {
    // Get current year and month for ID format
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2); // Last 2 digits of year
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    
    // Get next sequence number for this month
    const prefix = `LD${year}${month}`;
    
    // Find the highest existing lead ID with this prefix
    const existingLeads = await db
      .select({ leadId: leads.leadId })
      .from(leads)
      .where(sql`${leads.leadId} LIKE ${prefix + '%'}`);
    
    let nextSequence = 1;
    if (existingLeads.length > 0) {
      const sequences = existingLeads
        .map(lead => {
          if (!lead.leadId) return 0;
          const seqPart = lead.leadId.replace(prefix, '');
          return parseInt(seqPart) || 0;
        })
        .filter(seq => seq > 0);
      
      if (sequences.length > 0) {
        nextSequence = Math.max(...sequences) + 1;
      }
    }
    
    // Format: LD[YY][MM][NNNN] (e.g., LD25070001)
    return `${prefix}${nextSequence.toString().padStart(4, '0')}`;
  }

  async updateLead(id: number, updateData: Partial<InsertLead>): Promise<Lead | undefined> {
    const [lead] = await db.update(leads)
      .set(updateData)
      .where(eq(leads.id, id))
      .returning();
    return lead || undefined;
  }

  async updateLeadFormData(id: number, formData: Record<string, any>): Promise<Lead | undefined> {
    const [lead] = await db.update(leads)
      .set({ formData })
      .where(eq(leads.id, id))
      .returning();
    return lead || undefined;
  }

  async deleteLead(id: number): Promise<boolean> {
    // Hard delete - remove all related data across the database
    try {
      // Start a transaction to ensure all deletions complete or none do
      await db.transaction(async (tx) => {
        // Delete lead progression tracking data if it exists
        await tx.execute(sql`DELETE FROM lead_progression_tracking WHERE lead_id = ${id}`);
        
        // Delete any lead custom field values
        await tx.execute(sql`DELETE FROM lead_custom_values WHERE lead_id = ${id}`);
        
        // Delete any account activities related to this lead (no lead_id column in account_activities)
        // await tx.execute(sql`DELETE FROM account_activities WHERE lead_id = ${id}`);
        
        // Delete any opportunities related to this lead (opportunities don't have lead_id column)
        // await tx.execute(sql`DELETE FROM opportunities WHERE lead_id = ${id}`);
        
        // Delete lead assignment executions if any
        await tx.execute(sql`DELETE FROM lead_action_execution WHERE lead_id = ${id}`);
        await tx.execute(sql`DELETE FROM lead_activity_execution WHERE lead_id = ${id}`);
        
        // Delete custom form submissions if any (custom_form_submissions don't have lead_id column)
        // await tx.execute(sql`DELETE FROM custom_form_submissions WHERE lead_id = ${id}`);
        
        // Finally delete the lead itself
        const [deletedLead] = await tx.delete(leads)
          .where(eq(leads.id, id))
          .returning();
          
        if (!deletedLead) {
          throw new Error('Lead not found');
        }
      });
      
      return true;
    } catch (error) {
      console.error('Error deleting lead:', error);
      return false;
    }
  }

  // Get leads with form details
  async getLeadsWithFormDetails(): Promise<any[]> {
    const result = await this.executeRawQuery(`
      SELECT 
        l.id, l.form_id, l.data, l.created_at as lead_created_at,
        lf.name as form_name, lf.description as form_description
      FROM leads l
      LEFT JOIN lead_forms lf ON l.form_id = lf.id
      ORDER BY l.created_at DESC
    `, []);
    
    return result;
  }

  // Advanced search for leads
  async searchAdvanced(groups: AdvancedSearchGroup[]): Promise<any[]> {
    try {
      // Get table columns for building conditions
      const tableColumns = getTableColumns(leads);
      
      // Build the advanced search conditions
      const searchConditions = this.buildAdvancedSearchConditions(groups, tableColumns);

      // Build and execute the query
      let query = db
        .select({
          ...getTableColumns(leads),
          currentStage: {
            id: leadStages.id,
            name: leadStages.name,
            code: leadStages.code,
            color: leadStages.color,
            isEndStage: leadStages.isEndStage,
          },
          accountCurrency: {
            id: currencies.id,
            code: currencies.code,
            name: currencies.name,
            symbol: currencies.symbol
          }
        })
        .from(leads)
        .leftJoin(leadStages, eq(leads.currentStageId, leadStages.id))
        .leftJoin(accounts, eq(leads.companyId, accounts.id))
        .leftJoin(currencies, eq(accounts.currencyId, currencies.id));

      // Apply search conditions if they exist
      if (searchConditions) {
        query = query.where(searchConditions);
      }

      // Execute query with ordering
      const result = await query.orderBy(desc(leads.createdAt));
      
      return result;
    } catch (error) {
      console.error('Error in leads advanced search:', error);
      throw new Error('Failed to execute advanced search on leads');
    }
  }
}