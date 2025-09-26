import { Router } from "express";
import { dashboardAnalyticsService } from "../services/dashboardAnalytics";
import { db } from "../db";
import { dashboardWidgets, userDashboardPreferences } from "../../shared/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

/**
 * Get all available dashboard widgets
 */
router.get("/widgets", async (req, res) => {
  try {
    const widgets = await db
      .select()
      .from(dashboardWidgets)
      .where(eq(dashboardWidgets.isActive, true))
      .orderBy(dashboardWidgets.sortOrder);

    res.json(widgets);
  } catch (error) {
    console.error("Error fetching dashboard widgets:", error);
    res.status(500).json({ error: "Failed to fetch dashboard widgets" });
  }
});

/**
 * Get user dashboard preferences
 */
router.get("/preferences/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const preferences = await dashboardAnalyticsService.getUserDashboardPreferences(userId);
    
    // If user has no preferences, return default configuration
    if (preferences.length === 0) {
      const defaultWidgets = await db
        .select()
        .from(dashboardWidgets)
        .where(eq(dashboardWidgets.isActive, true))
        .orderBy(dashboardWidgets.sortOrder);

      const defaultPreferences = defaultWidgets.map((widget, index) => ({
        id: 0, // Will be created when user saves preferences
        userId,
        widgetId: widget.id,
        isVisible: true,
        position: index,
        config: widget.defaultConfig,
        gridPosition: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      return res.json(defaultPreferences);
    }

    res.json(preferences);
  } catch (error) {
    console.error("Error fetching user dashboard preferences:", error);
    res.status(500).json({ error: "Failed to fetch dashboard preferences" });
  }
});

/**
 * Update user dashboard preferences
 */
router.put("/preferences/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { preferences } = req.body;

    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    if (!Array.isArray(preferences)) {
      return res.status(400).json({ error: "Preferences must be an array" });
    }

    // Delete existing preferences
    await db
      .delete(userDashboardPreferences)
      .where(eq(userDashboardPreferences.userId, userId));

    // Insert new preferences
    if (preferences.length > 0) {
      await db.insert(userDashboardPreferences).values(
        preferences.map(pref => ({
          userId,
          widgetId: pref.widgetId,
          isVisible: pref.isVisible,
          position: pref.position,
          config: pref.config,
          gridPosition: pref.gridPosition,
        }))
      );
    }

    res.json({ success: true, message: "Dashboard preferences updated successfully" });
  } catch (error) {
    console.error("Error updating dashboard preferences:", error);
    res.status(500).json({ error: "Failed to update dashboard preferences" });
  }
});

/**
 * Reset dashboard preferences to default
 */
router.post("/reset/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    // Delete existing preferences
    await db
      .delete(userDashboardPreferences)
      .where(eq(userDashboardPreferences.userId, userId));

    res.json({ success: true, message: "Dashboard preferences reset to default" });
  } catch (error) {
    console.error("Error resetting dashboard preferences:", error);
    res.status(500).json({ error: "Failed to reset dashboard preferences" });
  }
});

/**
 * Get dashboard metrics (stats cards data)
 */
router.get("/metrics", async (req, res) => {
  try {
    const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
    const metrics = await dashboardAnalyticsService.getAllMetrics(userId);
    
    res.json(metrics);
  } catch (error) {
    console.error("Error fetching dashboard metrics:", error);
    res.status(500).json({ error: "Failed to fetch dashboard metrics" });
  }
});

/**
 * Get chart data for visualizations - OPTIMIZED with caching
 */
router.get("/charts", async (req, res) => {
  try {
    console.time('Dashboard Charts API');
    const chartData = await dashboardAnalyticsService.getChartData();
    console.timeEnd('Dashboard Charts API');
    
    // Set cache headers for better performance
    res.set({
      'Cache-Control': 'public, max-age=300', // Cache for 5 minutes
      'ETag': `"dashboard-charts-${Date.now()}"`,
    });
    
    res.json(chartData);
  } catch (error) {
    console.error("Error fetching chart data:", error);
    res.status(500).json({ error: "Failed to fetch chart data" });
  }
});

/**
 * Get recent activities
 */
router.get("/activities", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const activities = await dashboardAnalyticsService.getRecentActivities(limit);
    
    res.json(activities);
  } catch (error) {
    console.error("Error fetching recent activities:", error);
    res.status(500).json({ error: "Failed to fetch recent activities" });
  }
});

/**
 * Get specific widget data
 */
router.get("/widget/:widgetName", async (req, res) => {
  try {
    const { widgetName } = req.params;
    const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;

    let data: any = {};

    switch (widgetName) {
      case 'revenue_stats':
        data = await dashboardAnalyticsService.calculateRevenueMetrics(userId);
        break;
      case 'leads_stats':
        data = await dashboardAnalyticsService.calculateLeadsMetrics();
        break;
      case 'quotes_stats':
        data = await dashboardAnalyticsService.calculateQuotesMetrics();
        break;
      case 'conversion_stats':
        data = await dashboardAnalyticsService.calculateConversionMetrics();
        break;
      case 'recent_activities':
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
        data = await dashboardAnalyticsService.getRecentActivities(limit);
        break;
      case 'revenue_chart':
      case 'leads_chart':
      case 'conversion_chart':
      case 'lead_sources':
      case 'pipeline':
        data = await dashboardAnalyticsService.getChartData();
        break;
      default:
        return res.status(404).json({ error: "Widget not found" });
    }

    res.json(data);
  } catch (error) {
    console.error(`Error fetching widget data for ${req.params.widgetName}:`, error);
    res.status(500).json({ error: "Failed to fetch widget data" });
  }
});

export default router;