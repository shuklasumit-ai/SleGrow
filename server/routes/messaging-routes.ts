import { Router } from 'express';
import { z } from 'zod';
import { storage } from '../storage/index';
import { insertInternalMessageSchema, insertMessageRecipientSchema } from '../../shared/schema';
import { authenticateToken } from '../utils/auth';

const router = Router();

// GET /api/messages - Get user's messages/conversations
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { 
      type = 'all', // 'all', 'sent', 'received'
      limit = 50, 
      offset = 0,
      search,
      unreadOnly = 'false'
    } = req.query;

    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const filters = {
      type: type as string,
      search: search as string | undefined,
      dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
      dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
      priority: req.query.priority as string | undefined,
      messageType: req.query.messageType as string | undefined,
      unreadOnly: unreadOnly === 'true',
      limit: parseInt(limit as string),
      offset: parseInt(offset as string)
    };

    const messages = await storage.messaging.getUserMessages(userId, filters);
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ 
      error: 'Failed to fetch messages',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/messages/conversations - Get user's conversation list
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const conversations = await storage.messaging.getUserConversations(userId);
    res.json(conversations);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ 
      error: 'Failed to fetch conversations',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/messages/thread/:id - Get message thread
router.get('/thread/:id', authenticateToken, async (req, res) => {
  try {
    const threadId = parseInt(req.params.id);
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const thread = await storage.messaging.getMessageThread(threadId, userId);
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found or access denied' });
    }

    res.json(thread);
  } catch (error) {
    console.error('Error fetching message thread:', error);
    res.status(500).json({ 
      error: 'Failed to fetch message thread',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/messages/unread-count - Get count of unread messages
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const count = await storage.messaging.getUnreadMessageCount(userId);
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread message count:', error);
    res.status(500).json({ 
      error: 'Failed to fetch unread message count',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/messages/send - Send new message
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const senderId = (req as any).user?.id;
    if (!senderId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Validate message data
    const messageSchema = z.object({
      recipientIds: z.array(z.number()).min(1, 'At least one recipient is required'),
      subject: z.string().optional(),
      content: z.string().min(1, 'Message content is required'),
      priority: z.enum(['low', 'normal', 'high']).default('normal'),
      messageType: z.enum(['direct', 'group']).default('direct')
    });

    const validatedData = messageSchema.parse(req.body);

    const message = await storage.messaging.sendMessage({
      senderId,
      ...validatedData
    });

    res.status(201).json(message);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid message data', 
        details: error.errors 
      });
    }
    console.error('Error sending message:', error);
    res.status(500).json({ 
      error: 'Failed to send message',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/messages/reply/:id - Reply to message
router.post('/reply/:id', authenticateToken, async (req, res) => {
  try {
    const parentId = parseInt(req.params.id);
    const senderId = (req as any).user?.id;

    if (!senderId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const replySchema = z.object({
      content: z.string().min(1, 'Reply content is required'),
      priority: z.enum(['low', 'normal', 'high']).default('normal')
    });

    const validatedData = replySchema.parse(req.body);

    const reply = await storage.messaging.replyToMessage({
      parentId,
      senderId,
      ...validatedData
    });

    res.status(201).json(reply);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid reply data', 
        details: error.errors 
      });
    }
    console.error('Error sending reply:', error);
    res.status(500).json({ 
      error: 'Failed to send reply',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/messages/:id/read - Mark message as read
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const messageId = parseInt(req.params.id);
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    await storage.messaging.markMessageAsRead(messageId, userId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ 
      error: 'Failed to mark message as read',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE route removed - using the one below

// GET /api/messages/users - Get list of users for messaging
router.get('/users', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { search } = req.query;
    const users = await storage.messaging.getMessagingUsers(userId, search as string);
    res.json(users);
  } catch (error) {
    console.error('Error fetching messaging users:', error);
    res.status(500).json({ 
      error: 'Failed to fetch users',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/messages/:id - Delete message for current user
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const messageId = parseInt(req.params.id);
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const success = await storage.messaging.deleteMessageForUser(messageId, userId);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: 'Failed to delete message' });
    }
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ 
      error: 'Failed to delete message',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/messages/bulk-delete - Bulk delete messages for current user
router.post('/bulk-delete', authenticateToken, async (req, res) => {
  try {
    const { messageIds } = req.body;
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!Array.isArray(messageIds)) {
      return res.status(400).json({ error: 'messageIds must be an array' });
    }

    const success = await storage.messaging.bulkDeleteMessagesForUser(messageIds, userId);
    if (success) {
      res.json({ success: true, deletedCount: messageIds.length });
    } else {
      res.status(500).json({ error: 'Failed to delete messages' });
    }
  } catch (error) {
    console.error('Error bulk deleting messages:', error);
    res.status(500).json({ 
      error: 'Failed to delete messages',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/messages/conversation/:userId - Delete entire conversation
router.delete('/conversation/:userId', authenticateToken, async (req, res) => {
  try {
    const otherUserId = parseInt(req.params.userId);
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const success = await storage.messaging.deleteConversation(userId, otherUserId);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: 'Failed to delete conversation' });
    }
  } catch (error) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({ 
      error: 'Failed to delete conversation',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/messages/admin/cleanup - Admin: Delete old messages
router.delete('/admin/cleanup', authenticateToken, async (req, res) => {
  try {
    const userRole = (req as any).user?.role;
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can delete old messages' });
    }

    const { daysBefore = 30 } = req.query;
    const deletedCount = await storage.messaging.deleteOldMessages(parseInt(daysBefore as string));
    
    res.json({ success: true, deletedCount });
  } catch (error) {
    console.error('Error deleting old messages:', error);
    res.status(500).json({ 
      error: 'Failed to delete old messages',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;