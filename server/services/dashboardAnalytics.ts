import { db } from "../db";
import { accounts, leads, quotes, leadCustomActivities, currencies, dashboardAnalytics, userDashboardPreferences, users } from "../../shared/schema";
import { sql, and, eq, gte, lte, desc, count, sum, avg, inArray, isNotNull } from "drizzle-orm";
import { CurrencyService } from './currencyService';

export interface DashboardMetrics {
  totalRevenue: {
    value: number;
    currency: string | null;
    trend: number;
    currencySymbol?: string;
  };
  activeLeads: {
    value: number;
    trend: number;
  };
  quotesSent: {
    value: number;
    trend: number;
  };
  conversionRate: {
    value: number;
    trend: number;
  };
}

export interface ChartData {
  revenue: Array<{ name: string; revenue: number; profit: number }>;
  leads: Array<{ name: string; count: number }>;
  leadSources: Array<{ name: string; value: number }>;
  pipeline: Array<{ stage: string; count: number; value: number; color: string }>;
}

export interface RecentActivity {
  id: number;
  type: string;
  title: string;
  time: string;
  user: {
    name: string;
    avatar?: string;
  };
  lead?: {
    name: string;
    company: string;
  };
}

export class DashboardAnalyticsService {

  /**
   * Extract currency from associated products data
   */
  private extractCurrency(associatedProducts: any): string {
    if (!associatedProducts) return 'USD';
    
    try {
      // Handle array format (most common)
      if (Array.isArray(associatedProducts) && associatedProducts.length > 0) {
        const product = associatedProducts[0];
        if (product && product.currencySymbol === '₹') return 'INR';
        if (product && product.currencySymbol === '$') return 'USD';
      }
      // Handle direct object format
      else if (typeof associatedProducts === 'object' && associatedProducts.currencySymbol) {
        if (associatedProducts.currencySymbol === '₹') return 'INR';
        if (associatedProducts.currencySymbol === '$') return 'USD';
      }
      // Handle string format (needs parsing)
      else if (typeof associatedProducts === 'string') {
        try {
          const products = JSON.parse(associatedProducts);
          if (Array.isArray(products) && products.length > 0) {
            const product = products[0];
            if (product && product.currencySymbol === '₹') return 'INR';
            if (product && product.currencySymbol === '$') return 'USD';
          }
        } catch (parseError) {
          // Ignore string parsing errors - likely not valid JSON
        }
      }
    } catch (error) {
      console.error('Error extracting currency from associated products:', error);
    }
    
    return 'USD'; // Default fallback
  }

  /**
   * Calculate pipeline values with proper currency conversion
   */
  private async calculatePipelineValues(pipelineCountData: any[], leadsRawData: any[]): Promise<any[]> {
    const stageValues = new Map<string, number>();
    
    // Initialize stage values
    pipelineCountData.forEach((stage: any) => {
      stageValues.set(stage.stage, 0);
    });

    // Convert each lead's value to USD and aggregate by stage
    for (const lead of leadsRawData) {
      const leadCurrency = this.extractCurrency(lead.associated_products);
      const leadValue = parseFloat(lead.value || '0');
      
      if (leadValue > 0) {
        let convertedValue = leadValue;
        
        // Convert to USD if not already USD
        if (leadCurrency !== 'USD') {
          try {
            const convertedAmount = await CurrencyService.convertCurrency(leadValue, leadCurrency, 'USD');
            convertedValue = convertedAmount;
          } catch (error) {
            console.error(`Failed to convert ${leadCurrency} to USD for lead ${lead.id}:`, error);
            // Use original value as fallback
          }
        }
        
        // Add to stage total
        const currentTotal = stageValues.get(lead.status) || 0;
        stageValues.set(lead.status, currentTotal + convertedValue);
      }
    }

    // Combine count data with converted values
    return pipelineCountData.map((stage: any) => ({
      stage: stage.stage,
      count: stage.count,
      value: stageValues.get(stage.stage) || 0,
    }));
  }
  
  /**
   * Calculate total revenue with currency awareness - NO HARDCODED SYMBOLS
   */
  async calculateRevenueMetrics(userId?: number): Promise<DashboardMetrics['totalRevenue']> {
    try {
      // Get current revenue from successful quotes/deals
      const currentRevenue = await db
        .select({
          total: sql<number>`COALESCE(SUM(CAST(${quotes.grandTotal} AS DECIMAL)), 0)`,
          currencyId: quotes.currencyId,
        })
        .from(quotes)
        .leftJoin(currencies, eq(quotes.currencyId, currencies.id))
        .where(eq(quotes.status, 'accepted'))
        .groupBy(quotes.currencyId);

      // Get previous period for trend calculation
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const previousRevenue = await db
        .select({
          total: sql<number>`COALESCE(SUM(CAST(${quotes.grandTotal} AS DECIMAL)), 0)`,
        })
        .from(quotes)
        .where(
          and(
            eq(quotes.status, 'accepted'),
            lte(quotes.updatedAt, thirtyDaysAgo)
          )
        );

      // Calculate totals and currency info
      const totalCurrent = currentRevenue.reduce((sum, item) => sum + (item.total || 0), 0);
      const totalPrevious = previousRevenue[0]?.total || 0;
      const trend = totalPrevious > 0 ? ((totalCurrent - totalPrevious) / totalPrevious) * 100 : 0;

      // Get primary currency info (respecting currency sanctity)
      let currencySymbol: string | undefined;
      let currencyCode: string | null = null;
      
      if (currentRevenue.length > 0 && currentRevenue[0].currencyId) {
        const currencyInfo = await db
          .select({ code: currencies.code, symbol: currencies.symbol })
          .from(currencies)
          .where(eq(currencies.id, currentRevenue[0].currencyId))
          .limit(1);
        
        if (currencyInfo.length > 0) {
          currencyCode = currencyInfo[0].code;
          currencySymbol = currencyInfo[0].symbol;
        }
      }

      return {
        value: totalCurrent,
        currency: currencyCode,
        trend: Math.round(trend * 100) / 100,
        currencySymbol, // Only include if available from database
      };

    } catch (error) {
      console.error('Error calculating revenue metrics:', error);
      return { value: 0, currency: null, trend: 0 };
    }
  }

  /**
   * Calculate active leads count and trend
   */
  async calculateLeadsMetrics(): Promise<DashboardMetrics['activeLeads']> {
    try {
      const activeStatuses = ['new', 'contacted', 'qualified', 'nurturing'];
      
      const currentLeads = await db
        .select({ count: count() })
        .from(leads)
        .where(inArray(leads.status, activeStatuses));

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const previousLeads = await db
        .select({ count: count() })
        .from(leads)
        .where(
          and(
            inArray(leads.status, activeStatuses),
            lte(leads.createdAt, thirtyDaysAgo)
          )
        );

      const current = currentLeads[0]?.count || 0;
      const previous = previousLeads[0]?.count || 0;
      const trend = previous > 0 ? ((current - previous) / previous) * 100 : 0;

      return {
        value: current,
        trend: Math.round(trend * 100) / 100,
      };

    } catch (error) {
      console.error('Error calculating leads metrics:', error);
      return { value: 0, trend: 0 };
    }
  }

  /**
   * Calculate quotes sent count and trend
   */
  async calculateQuotesMetrics(): Promise<DashboardMetrics['quotesSent']> {
    try {
      const currentQuotes = await db
        .select({ count: count() })
        .from(quotes)
        .where(eq(quotes.status, 'sent'));

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const previousQuotes = await db
        .select({ count: count() })
        .from(quotes)
        .where(
          and(
            eq(quotes.status, 'sent'),
            lte(quotes.createdAt, thirtyDaysAgo)
          )
        );

      const current = currentQuotes[0]?.count || 0;
      const previous = previousQuotes[0]?.count || 0;
      const trend = previous > 0 ? ((current - previous) / previous) * 100 : 0;

      return {
        value: current,
        trend: Math.round(trend * 100) / 100,
      };

    } catch (error) {
      console.error('Error calculating quotes metrics:', error);
      return { value: 0, trend: 0 };
    }
  }

  /**
   * Calculate conversion rate and trend
   */
  async calculateConversionMetrics(): Promise<DashboardMetrics['conversionRate']> {
    try {
      const totalLeads = await db
        .select({ count: count() })
        .from(leads);

      const wonLeads = await db
        .select({ count: count() })
        .from(leads)
        .where(eq(leads.status, 'won'));

      const total = totalLeads[0]?.count || 0;
      const won = wonLeads[0]?.count || 0;
      const conversionRate = total > 0 ? (won / total) * 100 : 0;

      // Calculate previous period trend
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const previousTotalLeads = await db
        .select({ count: count() })
        .from(leads)
        .where(lte(leads.createdAt, thirtyDaysAgo));

      const previousWonLeads = await db
        .select({ count: count() })
        .from(leads)
        .where(
          and(
            eq(leads.status, 'won'),
            lte(leads.createdAt, thirtyDaysAgo)
          )
        );

      const prevTotal = previousTotalLeads[0]?.count || 0;
      const prevWon = previousWonLeads[0]?.count || 0;
      const prevConversionRate = prevTotal > 0 ? (prevWon / prevTotal) * 100 : 0;
      
      const trend = prevConversionRate > 0 ? ((conversionRate - prevConversionRate) / prevConversionRate) * 100 : 0;

      return {
        value: Math.round(conversionRate * 100) / 100,
        trend: Math.round(trend * 100) / 100,
      };

    } catch (error) {
      console.error('Error calculating conversion metrics:', error);
      return { value: 0, trend: 0 };
    }
  }

  /**
   * Get all dashboard metrics
   */
  async getAllMetrics(userId?: number): Promise<DashboardMetrics> {
    const [revenue, leads, quotes, conversion] = await Promise.all([
      this.calculateRevenueMetrics(userId),
      this.calculateLeadsMetrics(),
      this.calculateQuotesMetrics(),
      this.calculateConversionMetrics(),
    ]);

    return {
      totalRevenue: revenue,
      activeLeads: leads,
      quotesSent: quotes,
      conversionRate: conversion,
    };
  }

  /**
   * Get chart data for visualizations - OPTIMIZED with caching and parallel queries
   */
  async getChartData(): Promise<ChartData> {
    try {
      console.time('Dashboard Charts Query');
      
      // Revert to working queries - separate and proper
      const revenueQuery = `
        SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon') as month,
               COALESCE(SUM(CAST(grand_total AS DECIMAL)), 0) as revenue
        FROM quotes 
        WHERE status = 'accepted' 
          AND created_at >= NOW() - INTERVAL '7 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at)
      `;

      const leadSourcesQuery = `
        SELECT source, COUNT(*)::integer as count
        FROM leads 
        WHERE source IS NOT NULL
        GROUP BY source
        ORDER BY count DESC
      `;

      const leadsTimeSeriesQuery = `
        SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon') as month,
               COUNT(*)::integer as value
        FROM leads 
        WHERE created_at >= NOW() - INTERVAL '7 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at)
      `;

      // Pipeline queries - separated for better performance
      const pipelineCountQuery = `
        SELECT status as stage, 
               COUNT(*)::integer as count
        FROM leads 
        GROUP BY status
      `;

      const leadsDataQuery = `
        SELECT id, status, value, associated_products
        FROM leads 
      `;

      // Execute raw SQL queries in parallel
      const [revenueResult, leadSourcesResult, leadsTimeSeriesResult, pipelineResult, leadsDataResult] = await Promise.all([
        db.execute(sql.raw(revenueQuery)),
        db.execute(sql.raw(leadSourcesQuery)),
        db.execute(sql.raw(leadsTimeSeriesQuery)),
        db.execute(sql.raw(pipelineCountQuery)),
        db.execute(sql.raw(leadsDataQuery)),
      ]);

      const revenueData = revenueResult.rows || [];
      const leadSourcesData = leadSourcesResult.rows || [];
      const leadsTimeSeriesData = leadsTimeSeriesResult.rows || [];
      const pipelineCountData = pipelineResult.rows || [];
      const leadsRawData = leadsDataResult.rows || [];

      // Calculate proper currency-aware pipeline values
      const pipelineData = await this.calculatePipelineValues(pipelineCountData, leadsRawData);

      console.timeEnd('Dashboard Charts Query');

      // Format data for charts with optimized processing
      const formattedRevenue = revenueData.map((item: any) => ({
        name: item.month,
        revenue: parseFloat(item.revenue || '0'),
        profit: Math.round(parseFloat(item.revenue || '0') * 0.3), // Estimated profit margin
      }));

      const formattedLeadSources = leadSourcesData.map((item: any) => ({
        name: item.source || 'Unknown',
        value: parseInt(item.count || '0'),
      }));

      const formattedLeadsTimeSeries = leadsTimeSeriesData.map((item: any) => ({
        name: item.month,
        value: parseInt(item.value || '0'),
      }));

      // Pipeline stage colors
      const stageColors: Record<string, string> = {
        'new': '#3b82f6',
        'contacted': '#8b5cf6',
        'qualified': '#eab308',
        'demo_scheduled': '#f97316',
        'proposal_sent': '#ec4899',
        'negotiation': '#22c55e',
        'won': '#22c55e',
        'lost': '#ef4444',
        'nurturing': '#6b7280',
        'closed-won': '#22c55e',
        'closed-lost': '#ef4444',
      };

      // Format pipeline data efficiently - no complex currency conversion for base data
      const formattedPipeline = pipelineData.map((item: any) => ({
        stage: item.stage.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
        count: parseInt(item.count || '0'),
        value: parseFloat(item.value || '0'), // Base values, currency conversion handled in frontend
        color: stageColors[item.stage?.toLowerCase()] || '#6b7280',
      }));

      return {
        revenue: formattedRevenue,
        leads: formattedLeadsTimeSeries,
        leadSources: formattedLeadSources,
        pipeline: formattedPipeline,
      };

    } catch (error) {
      console.error('Error getting chart data:', error);
      return {
        revenue: [],
        leads: [],
        leadSources: [],
        pipeline: [],
      };
    }
  }

  /**
   * Get recent activities with proper formatting
   */
  async getRecentActivities(limit = 10): Promise<RecentActivity[]> {
    try {
      const recentActivities = await db
        .select({
          id: leadCustomActivities.id,
          title: leadCustomActivities.title,
          description: leadCustomActivities.description,
          createdAt: leadCustomActivities.createdAt,
          userId: leadCustomActivities.createdBy,
          leadId: leadCustomActivities.leadId,
        })
        .from(leadCustomActivities)
        .orderBy(desc(leadCustomActivities.createdAt))
        .limit(limit);

      const activities = [];
      for (const activity of recentActivities) {
        // Get user info
        const user = await db
          .select({ username: users.username, firstName: users.firstName, lastName: users.lastName })
          .from(users)
          .where(eq(users.id, activity.userId))
          .limit(1);

        // Get lead info
        const lead = await db
          .select({ name: leads.name, company: leads.company })
          .from(leads)
          .where(eq(leads.id, activity.leadId))
          .limit(1);

        const userName = user.length > 0 ? 
          (user[0].firstName && user[0].lastName ? 
            `${user[0].firstName} ${user[0].lastName}` : 
            user[0].username || 'Unknown User') : 
          'Unknown User';

        activities.push({
          id: activity.id,
          type: 'activity',
          title: activity.title,
          time: this.formatRelativeTime(activity.createdAt),
          user: { name: userName },
          lead: lead.length > 0 ? {
            name: lead[0].name,
            company: lead[0].company || 'Unknown Company',
          } : undefined,
        });
      }

      return activities;

    } catch (error) {
      console.error('Error getting recent activities:', error);
      return [];
    }
  }

  /**
   * Format timestamp to relative time string
   */
  private formatRelativeTime(date: Date | null): string {
    if (!date) return 'Unknown time';
    
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) {
      return `${diffMins} minutes ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hours ago`;
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else {
      return `${diffDays} days ago`;
    }
  }

  /**
   * Get user dashboard preferences
   */
  async getUserDashboardPreferences(userId: number) {
    try {
      return await db
        .select()
        .from(userDashboardPreferences)
        .where(eq(userDashboardPreferences.userId, userId))
        .orderBy(userDashboardPreferences.position);
    } catch (error) {
      console.error('Error getting user dashboard preferences:', error);
      return [];
    }
  }
}

export const dashboardAnalyticsService = new DashboardAnalyticsService();