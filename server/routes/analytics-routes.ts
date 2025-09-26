import { Router } from "express";
import { storage } from "../storage/index.js";
import { db } from "../db.js";
import { sql } from "drizzle-orm";

const router = Router();

// Overview Analytics - Total Revenue, Conversion Rate, etc.
router.get("/overview", async (req, res) => {
  try {
    const { from, to } = req.query;
    
    // Build date filter conditions
    let dateFilter = '';
    let leadDateFilter = '';
    
    if (from && to) {
      dateFilter = `AND created_at >= '${from}' AND created_at <= '${to}'`;
      leadDateFilter = `WHERE created_at >= '${from}' AND created_at <= '${to}'`;
    } else {
      dateFilter = 'AND created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
      leadDateFilter = 'WHERE created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
    }

    // Get total revenue from quotes (won deals)
    const totalRevenue = await db.execute(sql.raw(`
      SELECT 
        COALESCE(SUM(grand_total), 0) as total_revenue,
        COUNT(*) as total_deals
      FROM quotes 
      WHERE status = 'accepted' 
      ${dateFilter}
    `));

    // Get lead conversion rate
    const conversionStats = await db.execute(sql.raw(`
      SELECT 
        COUNT(*) as total_leads,
        COUNT(CASE WHEN closure_status = 'won' THEN 1 END) as won_leads,
        CASE 
          WHEN COUNT(*) > 0 THEN 
            ROUND((COUNT(CASE WHEN closure_status = 'won' THEN 1 END)::decimal / COUNT(*)::decimal) * 100, 1)
          ELSE 0 
        END as conversion_rate
      FROM leads 
      ${leadDateFilter}
    `));

    // Get average deal size
    const avgDealSize = await db.execute(sql.raw(`
      SELECT 
        COALESCE(AVG(grand_total), 0) as avg_deal_size
      FROM quotes 
      WHERE status = 'accepted' 
      ${dateFilter}
    `));

    const overviewData = {
      totalRevenue: totalRevenue.rows[0]?.total_revenue || 0,
      totalDeals: totalRevenue.rows[0]?.total_deals || 0,
      conversionRate: conversionStats.rows[0]?.conversion_rate || 0,
      totalLeads: conversionStats.rows[0]?.total_leads || 0,
      wonLeads: conversionStats.rows[0]?.won_leads || 0,
      avgDealSize: avgDealSize.rows[0]?.avg_deal_size || 0
    };

    res.json(overviewData);
  } catch (error) {
    console.error("Error fetching overview analytics:", error);
    res.status(500).json({ error: "Failed to fetch overview analytics" });
  }
});

// Pipeline Funnel Analytics - Leads by Stage with Deal Values and Currency Conversion
router.get("/pipeline-funnel", async (req, res) => {
  try {
    const { from, to, currency } = req.query;
    
    // Build date filter conditions with proper end date inclusion
    let dateFilter = '';
    if (from && to) {
      // Include the full end date by adding 23:59:59
      dateFilter = `AND l.created_at >= '${from}' AND l.created_at <= '${to} 23:59:59'`;
    } else {
      dateFilter = 'AND l.created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
    }

    // Get target currency info if specified
    let targetCurrency = null;
    if (currency) {
      const currencyResult = await db.execute(sql.raw(`
        SELECT id, code, symbol
        FROM currencies 
        WHERE code = '${currency}'
      `));
      if (currencyResult.rows && currencyResult.rows.length > 0) {
        targetCurrency = currencyResult.rows[0];
      }
    }

    // Default to USD if no currency specified
    if (!targetCurrency) {
      targetCurrency = { code: 'USD', symbol: '$' };
    }

    // First, get all lead stages
    const stagesQuery = `
      SELECT id, name, sort_order 
      FROM lead_stages 
      WHERE is_active = true 
      ORDER BY sort_order
    `;
    const stagesResult = await db.execute(sql.raw(stagesQuery));
    const stages = stagesResult.rows || [];

    // Get all leads with their account currency information and proper joins
    const leadsQuery = `
      SELECT 
        l.id,
        l.status,
        l.closure_status,
        l.value,
        COALESCE(c.code, 'USD') as currency_code,
        COALESCE(c.symbol, '$') as currency_symbol
      FROM leads l
      LEFT JOIN accounts a ON l.company_id = a.id
      LEFT JOIN currencies c ON a.currency_id = c.id
      WHERE l.value IS NOT NULL AND l.value > 0 ${dateFilter}
    `;
    const leadsResult = await db.execute(sql.raw(leadsQuery));
    const leads = leadsResult.rows || [];

    // Initialize currency converter from storage
    const { CurrencyConverter } = await import('../utils/currency-converter.js');
    const converter = new CurrencyConverter(storage);

    // Build pipeline data by processing each stage
    const pipelineData = [];
    
    for (const stage of stages) {
      // Map leads to this stage based on status
      const stageLeads = leads.filter(lead => {
        if (stage.name === 'New Lead' && lead.status === 'new') return true;
        if (lead.closure_status === 'won' && stage.name === 'Closed Won') return true;
        if (lead.closure_status === 'lost' && stage.name === 'Closed Lost') return true;
        if (lead.status && stage.name && 
            lead.status.toLowerCase().trim() === stage.name.toLowerCase().trim()) return true;
        return false;
      });

      // Calculate total deal value with proper currency conversion
      let totalDealValue = 0;
      for (const lead of stageLeads) {
        try {
          const convertedAmount = await converter.convertAmount(
            parseFloat(lead.value), 
            lead.currency_code, 
            targetCurrency.code
          );
          totalDealValue += convertedAmount;
        } catch (error) {
          console.warn(`Failed to convert ${lead.value} ${lead.currency_code} to ${targetCurrency.code}:`, error);
          // Fallback: add unconverted amount if same currency or skip if different
          if (lead.currency_code === targetCurrency.code) {
            totalDealValue += parseFloat(lead.value);
          }
        }
      }

      pipelineData.push({
        stage_id: stage.id,
        stage_name: stage.name,
        sort_order: stage.sort_order,
        lead_count: stageLeads.length.toString(),
        total_deal_value: totalDealValue.toFixed(2),
        currency_code: targetCurrency.code,
        currency_symbol: targetCurrency.symbol
      });
    }

    // Get available currencies for dropdown
    const currenciesResult = await db.execute(sql.raw(`
      SELECT DISTINCT c.code, c.symbol, c.name
      FROM currencies c
      INNER JOIN accounts a ON a.currency_id = c.id
      WHERE c.is_active = true
      ORDER BY c.code
    `));
    const currencies = currenciesResult.rows || [];

    res.json({
      pipeline: pipelineData,
      currencies: currencies,
      selectedCurrency: targetCurrency?.code || 'USD'
    });

  } catch (error) {
    console.error("Error fetching pipeline funnel analytics:", error);
    res.status(500).json({ error: "Failed to fetch pipeline funnel analytics" });
  }
});

// Sales Performance by Team/User
router.get("/sales-performance", async (req, res) => {
  try {
    const { from, to } = req.query;
    
    // Build date filter with proper end date inclusion
    let dateFilter = '';
    if (from && to) {
      dateFilter = `AND q.created_at >= '${from}' AND q.created_at <= '${to} 23:59:59'`;
    } else {
      dateFilter = 'AND q.created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
    }

    // Monthly sales performance by user
    const salesPerformance = await db.execute(sql.raw(`
      SELECT 
        DATE_TRUNC('month', q.created_at) as month,
        u.first_name || ' ' || u.last_name as user_name,
        u.id as user_id,
        COALESCE(SUM(q.grand_total), 0) as revenue,
        COUNT(*) as deals_count
      FROM quotes q
      JOIN users u ON q.created_by = u.id
      WHERE q.status = 'accepted'
      ${dateFilter}
      GROUP BY DATE_TRUNC('month', q.created_at), u.id, u.first_name, u.last_name
      ORDER BY month, revenue DESC
    `));

    // Format data for chart (group by month with team data)
    const monthlyData: { [key: string]: any } = {};
    
    salesPerformance.rows.forEach((row: any) => {
      const monthKey = new Date(row.month).toLocaleDateString('en', { month: 'short' });
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { name: monthKey };
      }
      monthlyData[monthKey][`user_${row.user_id}`] = row.revenue;
    });

    const formattedSalesData = Object.values(monthlyData);

    res.json(formattedSalesData);
  } catch (error) {
    console.error("Error fetching sales performance:", error);
    res.status(500).json({ error: "Failed to fetch sales performance" });
  }
});

// Lead Analytics - by Stage, Source, etc.
router.get("/leads", async (req, res) => {
  try {
    const { from, to } = req.query;
    
    // Build date filter
    let dateFilter = '';
    let leadJoinFilter = '';
    
    if (from && to) {
      dateFilter = `WHERE created_at >= '${from}' AND created_at <= '${to} 23:59:59'`;
      leadJoinFilter = `AND l.created_at >= '${from}' AND l.created_at <= '${to} 23:59:59'`;
    } else {
      dateFilter = 'WHERE created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
      leadJoinFilter = 'AND l.created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
    }

    // Leads by stage (with date filter)
    const leadsByStage = await db.execute(sql.raw(`
      SELECT 
        ls.name as stage_name,
        COUNT(l.id) as count
      FROM lead_stages ls
      LEFT JOIN leads l ON l.current_stage_id = ls.id ${leadJoinFilter}
      WHERE ls.is_active = true
      GROUP BY ls.id, ls.name, ls.sort_order
      ORDER BY ls.sort_order
    `));

    // Lead sources distribution (with date filter)
    const leadSources = await db.execute(sql.raw(`
      SELECT 
        COALESCE(source, 'Unknown') as source_name,
        COUNT(*) as count
      FROM leads
      ${dateFilter}
      GROUP BY source
      ORDER BY count DESC
    `));

    // Monthly conversion rates
    const monthlyConversion = await db.execute(sql.raw(`
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        COUNT(*) as total_leads,
        COUNT(CASE WHEN closure_status = 'won' THEN 1 END) as won_leads,
        CASE 
          WHEN COUNT(*) > 0 THEN 
            ROUND((COUNT(CASE WHEN closure_status = 'won' THEN 1 END)::decimal / COUNT(*)::decimal) * 100, 1)
          ELSE 0 
        END as conversion_rate
      FROM leads
      ${dateFilter}
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month
    `));

    // Lead metrics (with date filter)
    const leadMetrics = await db.execute(sql.raw(`
      SELECT 
        COUNT(*) as total_leads,
        COUNT(CASE WHEN closure_status = 'won' THEN 1 END) as won_leads,
        COUNT(CASE WHEN closure_status = 'lost' THEN 1 END) as lost_leads
      FROM leads
      ${dateFilter}
    `));

    // Average response time (with date filter)
    const responseTimeMetrics = await db.execute(sql.raw(`
      SELECT 
        COALESCE(AVG(EXTRACT(EPOCH FROM (stage_set_at - created_at))/3600), 0) as avg_response_hours
      FROM leads
      ${dateFilter}
      AND stage_set_at IS NOT NULL
      AND stage_set_at > created_at
    `));

    const leadsData = {
      byStage: leadsByStage.rows.map((row: any) => ({
        name: row.stage_name,
        value: parseInt(row.count)
      })),
      bySources: leadSources.rows.map((row: any) => ({
        name: row.source_name,
        value: parseInt(row.count)
      })),
      monthlyConversion: monthlyConversion.rows.map((row: any) => ({
        name: new Date(row.month).toLocaleDateString('en', { month: 'short' }),
        rate: parseFloat(row.conversion_rate)
      })),
      metrics: {
        totalLeads: parseInt(leadMetrics.rows[0]?.total_leads || 0),
        wonLeads: parseInt(leadMetrics.rows[0]?.won_leads || 0),
        lostLeads: parseInt(leadMetrics.rows[0]?.lost_leads || 0),
        avgResponseHours: parseFloat(responseTimeMetrics.rows[0]?.avg_response_hours || 0)
      }
    };

    res.json(leadsData);
  } catch (error) {
    console.error("Error fetching lead analytics:", error);
    res.status(500).json({ error: "Failed to fetch lead analytics" });
  }
});

// Team Performance Analytics
router.get("/team-performance", async (req, res) => {
  try {
    const { from, to } = req.query;
    
    // Build date filter
    let leadDateFilter = '';
    if (from && to) {
      leadDateFilter = `AND l.created_at >= '${from}' AND l.created_at <= '${to} 23:59:59'`;
    } else {
      leadDateFilter = 'AND l.created_at >= CURRENT_DATE - INTERVAL \'6 months\'';
    }

    // Team performance by user
    const teamPerformanceQuery = `
      SELECT 
        u.id,
        u.first_name || ' ' || u.last_name as name,
        u.department_id,
        d.name as department_name,
        COUNT(DISTINCT l.id) as total_leads,
        COUNT(DISTINCT CASE WHEN l.closure_status = 'won' THEN l.id END) as won_leads,
        COALESCE(SUM(CASE WHEN q.status = 'accepted' THEN q.grand_total ELSE 0 END), 0) as total_revenue,
        CASE 
          WHEN COUNT(DISTINCT l.id) > 0 THEN 
            ROUND((COUNT(DISTINCT CASE WHEN l.closure_status = 'won' THEN l.id END)::decimal / COUNT(DISTINCT l.id)::decimal) * 100, 1)
          ELSE 0 
        END as conversion_rate
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN leads l ON l.assigned_to = u.id ${leadDateFilter}
      LEFT JOIN quotes q ON q.lead_id = l.id AND q.status = 'accepted'
      WHERE u.role IN ('sales_person', 'sales_manager')
      AND u.is_active = true
      GROUP BY u.id, u.first_name, u.last_name, u.department_id, d.name
      HAVING COUNT(DISTINCT l.id) > 0
      ORDER BY total_revenue DESC
    `;
    const teamPerformance = await db.execute(sql.raw(teamPerformanceQuery));

    // Department/Team summary
    const departmentSummaryQuery = `
      SELECT 
        COALESCE(d.name, 'Unassigned') as team_name,
        COUNT(DISTINCT u.id) as team_members,
        COUNT(DISTINCT l.id) as total_leads,
        COUNT(DISTINCT CASE WHEN l.closure_status = 'won' THEN l.id END) as won_leads,
        COALESCE(SUM(CASE WHEN q.status = 'accepted' THEN q.grand_total ELSE 0 END), 0) as total_revenue,
        CASE 
          WHEN COUNT(DISTINCT l.id) > 0 THEN 
            ROUND((COUNT(DISTINCT CASE WHEN l.closure_status = 'won' THEN l.id END)::decimal / COUNT(DISTINCT l.id)::decimal) * 100, 1)
          ELSE 0 
        END as conversion_rate
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN leads l ON l.assigned_to = u.id ${leadDateFilter}
      LEFT JOIN quotes q ON q.lead_id = l.id AND q.status = 'accepted'
      WHERE u.role IN ('sales_person', 'sales_manager')
      AND u.is_active = true
      GROUP BY d.id, d.name
      ORDER BY total_revenue DESC
    `;
    const departmentSummary = await db.execute(sql.raw(departmentSummaryQuery));

    const teamData = {
      salesReps: teamPerformance.rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        department: row.department_name,
        leads: parseInt(row.total_leads),
        conversion: parseFloat(row.conversion_rate),
        revenue: parseFloat(row.total_revenue)
      })),
      departments: departmentSummary.rows.map((row: any) => ({
        name: row.team_name,
        members: parseInt(row.team_members),
        leads: parseInt(row.total_leads),
        conversion: parseFloat(row.conversion_rate),
        revenue: parseFloat(row.total_revenue)
      }))
    };

    res.json(teamData);
  } catch (error) {
    console.error("Error fetching team performance:", error);
    res.status(500).json({ error: "Failed to fetch team performance" });
  }
});

// Revenue by Product Analytics
router.get("/revenue-by-product", async (req, res) => {
  try {
    const { from, to } = req.query;
    
    // Build date filter
    let dateFilter = '';
    if (from && to) {
      dateFilter = `WHERE (q.created_at >= '${from}' AND q.created_at <= '${to} 23:59:59') OR q.created_at IS NULL`;
    } else {
      dateFilter = 'WHERE q.created_at >= CURRENT_DATE - INTERVAL \'6 months\' OR q.created_at IS NULL';
    }

    const productRevenueQuery = `
      SELECT 
        p.name as product_name,
        COALESCE(SUM(qli.total_amount), 0) as revenue,
        COUNT(DISTINCT qli.quote_id) as quote_count
      FROM products p
      LEFT JOIN quote_line_items qli ON p.id = qli.product_id
      LEFT JOIN quotes q ON qli.quote_id = q.id AND q.status = 'accepted'
      ${dateFilter}
      GROUP BY p.id, p.name
      HAVING SUM(qli.total_amount) > 0
      ORDER BY revenue DESC
      LIMIT 10
    `;
    const productRevenue = await db.execute(sql.raw(productRevenueQuery));

    const productData = productRevenue.rows.map((row: any) => ({
      name: row.product_name,
      value: parseFloat(row.revenue),
      quotes: parseInt(row.quote_count)
    }));

    res.json(productData);
  } catch (error) {
    console.error("Error fetching product revenue:", error);
    res.status(500).json({ error: "Failed to fetch product revenue" });
  }
});

export { router as analyticsRoutes };