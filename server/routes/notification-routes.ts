import { Router } from 'express';
import { z } from 'zod';
import { storage } from '../storage/index';
import { insertSystemNotificationSchema, insertNotificationRecipientSchema } from '../../shared/schema';
import { authenticateToken } from '../utils/auth';

const router = Router();

// GET /api/notifications - Get user's notifications with filters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { 
      category, 
      priority, 
      unreadOnly = false, 
      limit = 50, 
      offset = 0 
    } = req.query;

    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const filters = {
      category: category as string | undefined,
      priority: priority as string | undefined,
      unreadOnly: unreadOnly === 'true',
      search: req.query.search as string | undefined,
      dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
      dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string)
    };

    const notifications = await storage.notifications.getUserNotifications(userId, filters);
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ 
      error: 'Failed to fetch notifications',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/notifications/unread-count - Get count of unread notifications
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const count = await storage.notifications.getUnreadNotificationCount(userId);
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread notification count:', error);
    res.status(500).json({ 
      error: 'Failed to fetch unread notification count',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/notifications/admin/create - Admin creates system notification (Admin only)
router.post('/admin/create', authenticateToken, async (req, res) => {
  try {
    const userRole = (req as any).user?.role;
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can create system notifications' });
    }

    // Convert string dates to Date objects
    const processedBody = {
      ...req.body,
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null
    };
    
    const validatedData = insertSystemNotificationSchema.parse(processedBody);
    const createdBy = (req as any).user?.id;

    const notification = await storage.notifications.createSystemNotification({
      ...validatedData,
      createdBy
    });

    res.status(201).json(notification);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid notification data', 
        details: error.errors 
      });
    }
    console.error('Error creating system notification:', error);
    res.status(500).json({ 
      error: 'Failed to create system notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/notifications/:id/read - Mark notification as read
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    await storage.notifications.markNotificationAsRead(notificationId, userId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ 
      error: 'Failed to mark notification as read',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/notifications/:id/acknowledge - Acknowledge notification
router.put('/:id/acknowledge', authenticateToken, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    await storage.notifications.acknowledgeNotification(notificationId, userId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error acknowledging notification:', error);
    res.status(500).json({ 
      error: 'Failed to acknowledge notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/notifications/admin/:id - Admin deletes system notification (Admin only)
router.delete('/admin/:id', authenticateToken, async (req, res) => {
  try {
    const userRole = (req as any).user?.role;
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can delete system notifications' });
    }

    const notificationId = parseInt(req.params.id);
    await storage.notifications.deleteSystemNotification(notificationId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting system notification:', error);
    res.status(500).json({ 
      error: 'Failed to delete system notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/notifications/:id - Delete notification for current user
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const success = await storage.notifications.deleteNotificationForUser(notificationId, userId);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: 'Failed to delete notification' });
    }
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ 
      error: 'Failed to delete notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/notifications/bulk-delete - Bulk delete notifications for current user
router.post('/bulk-delete', authenticateToken, async (req, res) => {
  try {
    const { notificationIds } = req.body;
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!Array.isArray(notificationIds)) {
      return res.status(400).json({ error: 'notificationIds must be an array' });
    }

    const success = await storage.notifications.bulkDeleteNotificationsForUser(notificationIds, userId);
    if (success) {
      res.json({ success: true, deletedCount: notificationIds.length });
    } else {
      res.status(500).json({ error: 'Failed to delete notifications' });
    }
  } catch (error) {
    console.error('Error bulk deleting notifications:', error);
    res.status(500).json({ 
      error: 'Failed to delete notifications',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;