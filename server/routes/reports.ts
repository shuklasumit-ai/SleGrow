import { Router } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { 
  insertReportCategorySchema,
  insertReportSchema,
  insertReportBookmarkSchema,
  insertReportScheduleSchema
} from '@shared/schema';

const router = Router();

// Report Categories Routes
router.get('/categories', async (req, res) => {
  try {
    const categories = await storage.reports.getReportCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching report categories:', error);
    res.status(500).json({ error: 'Failed to fetch report categories', details: error.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const data = insertReportCategorySchema.parse(req.body);
    const category = await storage.reports.createReportCategory(data);
    res.status(201).json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error creating report category:', error);
    res.status(500).json({ error: 'Failed to create report category' });
  }
});

router.get('/categories/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const category = await storage.reports.getReportCategoryById(id);
    
    if (!category) {
      return res.status(404).json({ error: 'Report category not found' });
    }
    
    res.json(category);
  } catch (error) {
    console.error('Error fetching report category:', error);
    res.status(500).json({ error: 'Failed to fetch report category' });
  }
});

router.put('/categories/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const data = insertReportCategorySchema.partial().parse(req.body);
    const category = await storage.reports.updateReportCategory(id, data);
    res.json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error updating report category:', error);
    res.status(500).json({ error: 'Failed to update report category' });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.reports.deleteReportCategory(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting report category:', error);
    res.status(500).json({ error: 'Failed to delete report category' });
  }
});

// Reports Routes
router.get('/', async (req, res) => {
  try {
    const { category, public_only } = req.query;
    
    let reports;
    if (category) {
      reports = await storage.reports.getReportsByCategory(parseInt(category as string));
    } else if (public_only === 'true') {
      reports = await storage.reports.getPublicReports();
    } else {
      reports = await storage.reports.getReports();
    }
    
    res.json(reports);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

router.post('/', async (req, res) => {
  try {
    const data = insertReportSchema.parse(req.body);
    const report = await storage.reports.createReport(data);
    res.status(201).json(report);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error creating report:', error);
    res.status(500).json({ error: 'Failed to create report' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const report = await storage.reports.getReportById(id);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    res.json(report);
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const data = insertReportSchema.partial().parse(req.body);
    const report = await storage.reports.updateReport(id, data);
    res.json(report);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error updating report:', error);
    res.status(500).json({ error: 'Failed to update report' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.reports.deleteReport(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

// Report Execution
router.post('/:id/execute', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const filters = req.body.filters || {};
    
    const report = await storage.reports.getReportById(id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    const data = await storage.reports.executeReportQuery(report, filters);
    res.json({ data, report });
  } catch (error) {
    console.error('Error executing report:', error);
    res.status(500).json({ error: 'Failed to execute report' });
  }
});

// Report Bookmarks
router.get('/bookmarks/user/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const bookmarks = await storage.reports.getUserBookmarks(userId);
    res.json(bookmarks);
  } catch (error) {
    console.error('Error fetching bookmarks:', error);
    res.status(500).json({ error: 'Failed to fetch bookmarks' });
  }
});

router.post('/bookmarks', async (req, res) => {
  try {
    const data = insertReportBookmarkSchema.parse(req.body);
    const bookmark = await storage.reports.createBookmark(data);
    res.status(201).json(bookmark);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error creating bookmark:', error);
    res.status(500).json({ error: 'Failed to create bookmark' });
  }
});

router.delete('/bookmarks/:userId/:reportId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const reportId = parseInt(req.params.reportId);
    await storage.reports.removeBookmark(userId, reportId);
    res.status(204).send();
  } catch (error) {
    console.error('Error removing bookmark:', error);
    res.status(500).json({ error: 'Failed to remove bookmark' });
  }
});

router.get('/bookmarks/check/:userId/:reportId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const reportId = parseInt(req.params.reportId);
    const isBookmarked = await storage.reports.isBookmarked(userId, reportId);
    res.json({ isBookmarked });
  } catch (error) {
    console.error('Error checking bookmark:', error);
    res.status(500).json({ error: 'Failed to check bookmark' });
  }
});

// Report Schedules
router.get('/schedules/user/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const schedules = await storage.reports.getSchedulesByUser(userId);
    res.json(schedules);
  } catch (error) {
    console.error('Error fetching schedules:', error);
    res.status(500).json({ error: 'Failed to fetch schedules' });
  }
});

router.post('/schedules', async (req, res) => {
  try {
    const data = insertReportScheduleSchema.parse(req.body);
    const schedule = await storage.reports.createSchedule(data);
    res.status(201).json(schedule);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error creating schedule:', error);
    res.status(500).json({ error: 'Failed to create schedule' });
  }
});

router.put('/schedules/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const data = insertReportScheduleSchema.partial().parse(req.body);
    const schedule = await storage.reports.updateSchedule(id, data);
    res.json(schedule);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error updating schedule:', error);
    res.status(500).json({ error: 'Failed to update schedule' });
  }
});

router.delete('/schedules/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.reports.deleteSchedule(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting schedule:', error);
    res.status(500).json({ error: 'Failed to delete schedule' });
  }
});

// Analytics
router.get('/analytics/usage', async (req, res) => {
  try {
    const stats = await storage.reports.getReportUsageStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching usage stats:', error);
    res.status(500).json({ error: 'Failed to fetch usage stats' });
  }
});

export default router;