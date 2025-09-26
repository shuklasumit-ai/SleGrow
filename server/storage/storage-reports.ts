import { BaseStorage } from './base-storage';
import { db } from '../db';
import { 
  reportCategories, 
  reports, 
  reportBookmarks, 
  reportSchedules,
  type ReportCategory,
  type Report,
  type ReportBookmark,
  type ReportSchedule,
  type InsertReportCategory,
  type InsertReport,
  type InsertReportBookmark,
  type InsertReportSchedule
} from '@shared/schema';
import { eq, desc, asc, and, sql } from 'drizzle-orm';

export class ReportStorage extends BaseStorage {
  protected get db() {
    return db;
  }

  // Report Categories
  async createReportCategory(data: InsertReportCategory): Promise<ReportCategory> {
    const [category] = await this.db.insert(reportCategories)
      .values(data)
      .returning();
    return category;
  }

  async getReportCategories(): Promise<ReportCategory[]> {
    return await this.db.select()
      .from(reportCategories)
      .where(eq(reportCategories.isActive, true))
      .orderBy(asc(reportCategories.sortOrder), asc(reportCategories.name));
  }

  async getReportCategoryById(id: number): Promise<ReportCategory | null> {
    const [category] = await this.db.select()
      .from(reportCategories)
      .where(eq(reportCategories.id, id));
    return category || null;
  }

  async updateReportCategory(id: number, data: Partial<InsertReportCategory>): Promise<ReportCategory> {
    const [category] = await this.db.update(reportCategories)
      .set(data)
      .where(eq(reportCategories.id, id))
      .returning();
    return category;
  }

  async deleteReportCategory(id: number): Promise<void> {
    await this.db.update(reportCategories)
      .set({ isActive: false })
      .where(eq(reportCategories.id, id));
  }

  // Reports
  async createReport(data: InsertReport): Promise<Report> {
    const [report] = await this.db.insert(reports)
      .values({
        ...data,
        updatedAt: new Date()
      })
      .returning();
    return report;
  }

  async getReports(): Promise<Report[]> {
    return await this.db.select()
      .from(reports)
      .where(eq(reports.isActive, true))
      .orderBy(asc(reports.name));
  }

  async getReportsByCategory(categoryId: number): Promise<Report[]> {
    return await this.db.select()
      .from(reports)
      .where(and(
        eq(reports.categoryId, categoryId),
        eq(reports.isActive, true)
      ))
      .orderBy(asc(reports.name));
  }

  async getReportById(id: number): Promise<Report | null> {
    const [report] = await this.db.select()
      .from(reports)
      .where(eq(reports.id, id));
    return report || null;
  }

  async getPublicReports(): Promise<Report[]> {
    return await this.db.select()
      .from(reports)
      .where(and(
        eq(reports.isPublic, true),
        eq(reports.isActive, true)
      ))
      .orderBy(asc(reports.name));
  }

  async updateReport(id: number, data: Partial<InsertReport>): Promise<Report> {
    const [report] = await this.db.update(reports)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(eq(reports.id, id))
      .returning();
    return report;
  }

  async deleteReport(id: number): Promise<void> {
    await this.db.update(reports)
      .set({ isActive: false })
      .where(eq(reports.id, id));
  }

  // Report Bookmarks
  async createBookmark(data: InsertReportBookmark): Promise<ReportBookmark> {
    const [bookmark] = await this.db.insert(reportBookmarks)
      .values(data)
      .returning();
    return bookmark;
  }

  async getUserBookmarks(userId: number): Promise<ReportBookmark[]> {
    return await this.db.select()
      .from(reportBookmarks)
      .where(eq(reportBookmarks.userId, userId))
      .orderBy(desc(reportBookmarks.createdAt));
  }

  async removeBookmark(userId: number, reportId: number): Promise<void> {
    await this.db.delete(reportBookmarks)
      .where(and(
        eq(reportBookmarks.userId, userId),
        eq(reportBookmarks.reportId, reportId)
      ));
  }

  async isBookmarked(userId: number, reportId: number): Promise<boolean> {
    const [bookmark] = await this.db.select()
      .from(reportBookmarks)
      .where(and(
        eq(reportBookmarks.userId, userId),
        eq(reportBookmarks.reportId, reportId)
      ))
      .limit(1);
    return !!bookmark;
  }

  // Report Schedules
  async createSchedule(data: InsertReportSchedule): Promise<ReportSchedule> {
    const [schedule] = await this.db.insert(reportSchedules)
      .values(data)
      .returning();
    return schedule;
  }

  async getSchedulesByUser(userId: number): Promise<ReportSchedule[]> {
    return await this.db.select()
      .from(reportSchedules)
      .where(and(
        eq(reportSchedules.userId, userId),
        eq(reportSchedules.isActive, true)
      ))
      .orderBy(desc(reportSchedules.createdAt));
  }

  async updateSchedule(id: number, data: Partial<InsertReportSchedule>): Promise<ReportSchedule> {
    const [schedule] = await this.db.update(reportSchedules)
      .set(data)
      .where(eq(reportSchedules.id, id))
      .returning();
    return schedule;
  }

  async deleteSchedule(id: number): Promise<void> {
    await this.db.update(reportSchedules)
      .set({ isActive: false })
      .where(eq(reportSchedules.id, id));
  }

  // Report Data Generation
  async executeReportQuery(report: Report, filters: Record<string, any> = {}): Promise<any[]> {
    // Special handling for Lead List Report (ID: 23)
    if (report.id === 23) {
      return this.executeLeadListReport(filters);
    }

    // Special handling for Task Completion Analysis Report (ID: 11)
    if (report.id === 11) {
      return this.executeTaskCompletionAnalysisReport(filters);
    }

    const { queryConfig } = report;
    
    if (!queryConfig || typeof queryConfig !== 'object') {
      throw new Error('Invalid query configuration');
    }

    // Build dynamic query based on configuration
    const config = queryConfig as any;
    let query = config.baseQuery || '';
    
    // Apply filters if provided
    if (filters && Object.keys(filters).length > 0) {
      const filterConditions = [];
      
      for (const [key, value] of Object.entries(filters)) {
        if (value !== null && value !== undefined && value !== '') {
          if (config.filterMappings && config.filterMappings[key]) {
            filterConditions.push(`${config.filterMappings[key]} = '${value}'`);
          }
        }
      }
      
      if (filterConditions.length > 0) {
        query += ` WHERE ${filterConditions.join(' AND ')}`;
      }
    }
    
    // Add ordering if specified
    if (config.orderBy) {
      query += ` ORDER BY ${config.orderBy}`;
    }
    
    // Add limit if specified
    if (config.limit) {
      query += ` LIMIT ${config.limit}`;
    }

    try {
      const result = await this.db.execute(sql.raw(query));
      return result.rows || [];
    } catch (error) {
      console.error('Error executing report query:', error);
      throw new Error('Failed to execute report query');
    }
  }

  // Specialized Lead List Report execution
  async executeLeadListReport(filters: Record<string, any> = {}): Promise<any[]> {
    try {
      // Build base query for leads with joins using simple string concatenation to avoid parameter issues
      let baseQuery = `
        SELECT DISTINCT 
          l.id,
          l.lead_id,
          l.name,
          l.company,
          l.email,
          l.phone,
          l.status,
          l.value,
          l.source,
          l.created_at,
          l.assigned_to,
          u.username as assigned_rep_name,
          a.account_name as company_name,
          COALESCE(i.name, a.industry) as industry_name,
          c.code as currency_code,
          c.symbol as currency_symbol
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        LEFT JOIN accounts a ON l.company_id = a.id
        LEFT JOIN industries i ON a.industry = i.code
        LEFT JOIN currencies c ON a.currency_id = c.id
      `;

      const conditions = [];

      // Apply filters using safe string interpolation (since we control the inputs)
      if (filters.search && filters.search.trim()) {
        const searchTerm = filters.search.trim().replace(/'/g, "''"); // Escape single quotes
        conditions.push(`(
          LOWER(l.name) LIKE LOWER('%${searchTerm}%') OR 
          LOWER(l.company) LIKE LOWER('%${searchTerm}%') OR 
          LOWER(l.email) LIKE LOWER('%${searchTerm}%') OR
          LOWER(a.account_name) LIKE LOWER('%${searchTerm}%')
        )`);
      }

      if (filters.status) {
        const status = filters.status.replace(/'/g, "''"); // Escape single quotes
        conditions.push(`l.status = '${status}'`);
      }

      if (filters.industry_id) {
        try {
          // First, lookup the industry code with a separate query
          const industryId = parseInt(filters.industry_id);
          if (!isNaN(industryId)) {
            const industryResult = await this.db.execute(sql.raw(`SELECT code FROM industries WHERE id = ${industryId}`));
            if (industryResult.rows && industryResult.rows.length > 0) {
              const industryCode = industryResult.rows[0].code.replace(/'/g, "''"); // Escape single quotes
              conditions.push(`a.industry = '${industryCode}'`);
            }
          }
        } catch (error) {
          console.warn('Failed to lookup industry code:', error);
          // Skip industry filter if lookup fails
        }
      }

      if (filters.assigned_to) {
        const assignedTo = parseInt(filters.assigned_to);
        if (!isNaN(assignedTo)) {
          conditions.push(`l.assigned_to = ${assignedTo}`);
        }
      }

      // Date range filtering
      if (filters.start_date) {
        const startDate = filters.start_date.replace(/'/g, "''"); // Escape single quotes
        conditions.push(`l.created_at >= '${startDate} 00:00:00'`);
      }

      if (filters.end_date) {
        const endDate = filters.end_date.replace(/'/g, "''"); // Escape single quotes
        conditions.push(`l.created_at <= '${endDate} 23:59:59'`);
      }

      // Team filtering (assuming users have a team_id field)
      if (filters.team) {
        const teamId = parseInt(filters.team);
        if (!isNaN(teamId)) {
          conditions.push(`u.team_id = ${teamId}`);
        }
      }

      // Add WHERE clause if we have conditions
      if (conditions.length > 0) {
        baseQuery += ` WHERE ${conditions.join(' AND ')}`;
      }

      // Add ordering
      baseQuery += ` ORDER BY l.created_at DESC`;

      // Add limit if specified
      if (filters.limit && !isNaN(parseInt(filters.limit))) {
        baseQuery += ` LIMIT ${parseInt(filters.limit)}`;
      }

      console.log('Executing Lead List Report query:', baseQuery);

      const result = await this.db.execute(sql.raw(baseQuery));
      const leads = result.rows || [];

      // If we have leads and an industry filter, fetch custom field values
      if (leads.length > 0 && filters.industry_id) {
        const leadIds = leads.map(lead => lead.id);
        
        // Get custom field values for these leads
        const leadIdList = leadIds.join(',');
        const customFieldResult = await this.db.execute(sql.raw(`
          SELECT 
            lcv.lead_id,
            cfd.name as field_name,
            cfd.label as field_label,
            lcv.value_text,
            lcv.value_number,
            lcv.value_date,
            lcv.value_boolean,
            lcv.value_json
          FROM lead_custom_values lcv
          JOIN custom_field_definitions cfd ON lcv.field_definition_id = cfd.id
          WHERE lcv.lead_id IN (${leadIdList})
          AND cfd.is_active = true
        `));
        
        const customFields = customFieldResult.rows || [];

        // Organize custom fields by lead_id
        const customFieldsByLead = new Map();
        customFields.forEach(field => {
          if (!customFieldsByLead.has(field.lead_id)) {
            customFieldsByLead.set(field.lead_id, {});
          }
          
          // Determine the actual value based on field type
          let value = field.value_text || field.value_number || field.value_date || field.value_boolean;
          if (field.value_json) {
            try {
              value = JSON.parse(field.value_json);
              if (Array.isArray(value)) {
                value = value.join(', ');
              }
            } catch (e) {
              value = field.value_json;
            }
          }
          
          customFieldsByLead.get(field.lead_id)[field.field_name] = value;
        });

        // Add custom fields to leads
        leads.forEach(lead => {
          lead.custom_fields = customFieldsByLead.get(lead.id) || {};
        });
      } else {
        // Ensure all leads have empty custom_fields object
        leads.forEach(lead => {
          lead.custom_fields = {};
        });
      }

      console.log(`Lead List Report executed: ${leads.length} leads found`);
      return leads;

    } catch (error) {
      console.error('Error executing Lead List Report:', error);
      throw new Error('Failed to execute Lead List Report');
    }
  }

  // Specialized Task Completion Analysis Report execution
  async executeTaskCompletionAnalysisReport(filters: Record<string, any> = {}): Promise<any[]> {
    try {
      // Build base query for sales person task completion analysis
      let baseQuery = `
        SELECT 
          CASE 
            WHEN u.first_name IS NOT NULL AND u.last_name IS NOT NULL 
            THEN CONCAT(u.first_name, ' ', u.last_name)
            WHEN u.first_name IS NOT NULL 
            THEN u.first_name
            ELSE u.username 
          END as sales_person,
          u.id as user_id,
          COUNT(DISTINCT l.id) as total_leads,
          COUNT(ft.id) as total_followup_tasks,
          COUNT(CASE WHEN ft.completed_at IS NOT NULL THEN 1 END) as completed_tasks,
          COUNT(CASE WHEN ft.completed_at IS NULL AND ft.cancelled_at IS NULL THEN 1 END) as pending_tasks,
          COUNT(CASE WHEN ft.planned_date < CURRENT_DATE AND ft.completed_at IS NULL AND ft.cancelled_at IS NULL THEN 1 END) as overdue_tasks,
          ROUND(
            COUNT(CASE WHEN ft.completed_at IS NOT NULL THEN 1 END) * 100.0 / 
            NULLIF(COUNT(ft.id), 0), 2
          ) as completion_rate,
          COUNT(CASE WHEN ft.planned_date < CURRENT_DATE AND ft.completed_at IS NULL AND ft.cancelled_at IS NULL THEN 1 END) as overdue_followups,
          AVG(CASE WHEN ft.completed_at IS NOT NULL THEN 
            EXTRACT(EPOCH FROM (ft.completed_at - ft.created_at))/86400 
          END) as avg_completion_days
        FROM users u 
        LEFT JOIN leads l ON l.assigned_to = u.id
        LEFT JOIN followup_tasks ft ON ft.lead_id = l.id
        WHERE u.is_active = true
      `;

      const conditions = [];

      // Apply date range filter to followup tasks
      if (filters.date_range) {
        if (filters.date_range.start) {
          const startDate = filters.date_range.start.replace(/'/g, "''");
          conditions.push(`ft.created_at >= '${startDate}'`);
        }
        if (filters.date_range.end) {
          const endDate = filters.date_range.end.replace(/'/g, "''");
          conditions.push(`ft.created_at <= '${endDate}'`);
        }
      }

      // Apply status filter
      if (filters.status && filters.status !== 'all') {
        const status = filters.status.replace(/'/g, "''");
        if (status === 'completed') {
          conditions.push(`ft.completed_at IS NOT NULL`);
        } else if (status === 'pending') {
          conditions.push(`ft.completed_at IS NULL AND ft.cancelled_at IS NULL`);
        } else if (status === 'overdue') {
          conditions.push(`ft.planned_date < CURRENT_DATE AND ft.completed_at IS NULL AND ft.cancelled_at IS NULL`);
        }
      }

      // Apply assigned_to filter (specific sales person)
      if (filters.assigned_to) {
        const assignedTo = parseInt(filters.assigned_to);
        if (!isNaN(assignedTo)) {
          conditions.push(`u.id = ${assignedTo}`);
        }
      }

      // Add conditions to query
      if (conditions.length > 0) {
        baseQuery += ` AND ${conditions.join(' AND ')}`;
      }

      // Add GROUP BY and HAVING clauses
      baseQuery += `
        GROUP BY u.id, u.first_name, u.last_name, u.username
        HAVING COUNT(DISTINCT l.id) > 0
        ORDER BY total_leads DESC, completion_rate DESC
        LIMIT 50
      `;

      console.log('Executing Task Completion Analysis Report query:', baseQuery);
      
      const result = await this.db.execute(sql.raw(baseQuery));
      
      console.log(`Task Completion Analysis Report executed: ${result.rows?.length || 0} sales people found`);
      return result.rows || [];
    } catch (error) {
      console.error('Error executing Task Completion Analysis report:', error);
      throw new Error('Failed to execute Task Completion Analysis report');
    }
  }

  // Analytics and Statistics
  async getReportUsageStats(): Promise<any[]> {
    // This would typically track report views, executions, etc.
    // For now, return basic stats
    return await this.db.select({
      categoryId: reports.categoryId,
      reportCount: sql`count(*)`.as('report_count'),
      isPublic: reports.isPublic
    })
    .from(reports)
    .where(eq(reports.categoryId, true))
    .groupBy(reports.categoryId, reports.isPublic);
  }
}