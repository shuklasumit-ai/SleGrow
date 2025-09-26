import { eq, and, or, desc, asc, count, inArray, isNull, like, gte, lte } from 'drizzle-orm';
import { db } from '../db';
import { 
  systemNotifications, 
  notificationRecipients,
  users 
} from '../../shared/schema';
import type { 
  SystemNotification, 
  InsertSystemNotification,
  NotificationRecipient,
  InsertNotificationRecipient
} from '../../shared/schema';
import { BaseStorage } from './base';

interface NotificationFilters {
  category?: string;
  priority?: string;
  unreadOnly?: boolean;
  search?: string; // Search in title and content
  dateFrom?: Date; // Filter from date
  dateTo?: Date; // Filter to date
  limit?: number;
  offset?: number;
}

interface UserNotificationResult {
  id: number;
  title: string;
  content: string;
  category: string;
  priority: string;
  isGlobal: boolean;
  createdAt: Date;
  isRead: boolean;
  isAcknowledged: boolean;
  readAt: Date | null;
  acknowledgedAt: Date | null;
}

export class NotificationStorage extends BaseStorage {
  
  // ============================================
  // SYSTEM NOTIFICATIONS MANAGEMENT
  // ============================================

  async createSystemNotification(notification: InsertSystemNotification): Promise<SystemNotification> {
    const [createdNotification] = await db.insert(systemNotifications)
      .values(notification)
      .returning();

    // If it's a global notification, create recipients for all active users
    if (createdNotification.isGlobal) {
      const activeUsers = await db.select({ id: users.id })
        .from(users)
        .where(eq(users.isActive, true));

      if (activeUsers.length > 0) {
        const recipients = activeUsers.map(user => ({
          notificationId: createdNotification.id,
          userId: user.id
        }));

        await db.insert(notificationRecipients).values(recipients);
      }
    } else if (createdNotification.targetUserIds && createdNotification.targetUserIds.length > 0) {
      // Create recipients for specific users
      const recipients = createdNotification.targetUserIds.map((userId: string) => ({
        notificationId: createdNotification.id,
        userId: parseInt(userId)
      }));

      await db.insert(notificationRecipients).values(recipients);
    }

    return createdNotification;
  }

  async getUserNotifications(userId: number, filters: NotificationFilters): Promise<UserNotificationResult[]> {
    const { category, priority, unreadOnly, search, dateFrom, dateTo, limit = 50, offset = 0 } = filters;

    // Build where conditions array
    const whereConditions = [
      eq(notificationRecipients.userId, userId),
      eq(systemNotifications.isActive, true)
    ];

    // Apply filters
    if (category) {
      whereConditions.push(eq(systemNotifications.category, category));
    }

    if (priority) {
      whereConditions.push(eq(systemNotifications.priority, priority));
    }

    if (unreadOnly) {
      whereConditions.push(isNull(notificationRecipients.readAt));
    }

    // Search filter - search in title and content
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      whereConditions.push(
        or(
          like(systemNotifications.title, searchTerm),
          like(systemNotifications.content, searchTerm)
        )
      );
    }

    // Date range filters
    if (dateFrom) {
      whereConditions.push(gte(systemNotifications.createdAt, dateFrom));
    }

    if (dateTo) {
      whereConditions.push(lte(systemNotifications.createdAt, dateTo));
    }

    const query = db.select({
      id: systemNotifications.id,
      title: systemNotifications.title,
      content: systemNotifications.content,
      category: systemNotifications.category,
      priority: systemNotifications.priority,
      isGlobal: systemNotifications.isGlobal,
      createdAt: systemNotifications.createdAt,
      isRead: notificationRecipients.readAt,
      isAcknowledged: notificationRecipients.acknowledgedAt,
      readAt: notificationRecipients.readAt,
      acknowledgedAt: notificationRecipients.acknowledgedAt
    })
    .from(systemNotifications)
    .innerJoin(notificationRecipients, eq(systemNotifications.id, notificationRecipients.notificationId))
    .where(and(...whereConditions))
    .orderBy(
      desc(systemNotifications.priority),
      desc(systemNotifications.createdAt)
    )
    .limit(limit)
    .offset(offset);

    return await query;
  }

  async getUnreadNotificationCount(userId: number): Promise<number> {
    try {
      const result = await db.select({ count: count() })
        .from(notificationRecipients)
        .innerJoin(systemNotifications, eq(notificationRecipients.notificationId, systemNotifications.id))
        .where(
          and(
            eq(notificationRecipients.userId, userId),
            isNull(notificationRecipients.readAt),
            eq(systemNotifications.isActive, true)
          )
        );

      return result[0]?.count || 0;
    } catch (error) {
      console.error('Error getting unread notification count:', error);
      return 0;
    }
  }

  async markNotificationAsRead(notificationId: number, userId: number): Promise<void> {
    await db.update(notificationRecipients)
      .set({
        readAt: new Date()
      })
      .where(
        and(
          eq(notificationRecipients.notificationId, notificationId),
          eq(notificationRecipients.userId, userId)
        )
      );
  }

  async acknowledgeNotification(notificationId: number, userId: number): Promise<void> {
    await db.update(notificationRecipients)
      .set({
        acknowledgedAt: new Date(),
        // Also mark as read when acknowledged
        readAt: new Date()
      })
      .where(
        and(
          eq(notificationRecipients.notificationId, notificationId),
          eq(notificationRecipients.userId, userId)
        )
      );
  }

  // ============================================
  // DELETION FUNCTIONALITY
  // ============================================

  async deleteNotificationForUser(notificationId: number, userId: number): Promise<boolean> {
    try {
      await db.delete(notificationRecipients)
        .where(
          and(
            eq(notificationRecipients.notificationId, notificationId),
            eq(notificationRecipients.userId, userId)
          )
        );
      return true;
    } catch (error) {
      console.error('Error deleting notification for user:', error);
      return false;
    }
  }

  async bulkDeleteNotificationsForUser(notificationIds: number[], userId: number): Promise<boolean> {
    try {
      await db.delete(notificationRecipients)
        .where(
          and(
            inArray(notificationRecipients.notificationId, notificationIds),
            eq(notificationRecipients.userId, userId)
          )
        );
      return true;
    } catch (error) {
      console.error('Error bulk deleting notifications for user:', error);
      return false;
    }
  }

  async deleteOldNotifications(daysBefore: number = 30): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysBefore);

      // First delete notification recipients
      await db.delete(notificationRecipients)
        .where(
          inArray(
            notificationRecipients.notificationId,
            db.select({ id: systemNotifications.id })
              .from(systemNotifications)
              .where(lte(systemNotifications.createdAt, cutoffDate))
          )
        );

      // Then delete the notifications themselves
      const deletedNotifications = await db.delete(systemNotifications)
        .where(lte(systemNotifications.createdAt, cutoffDate))
        .returning({ id: systemNotifications.id });

      return deletedNotifications.length;
    } catch (error) {
      console.error('Error deleting old notifications:', error);
      return 0;
    }
  }

  async deleteSystemNotification(notificationId: number): Promise<void> {
    // Soft delete - mark as inactive
    await db.update(systemNotifications)
      .set({
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(systemNotifications.id, notificationId));
  }

  // ============================================
  // ADMIN FUNCTIONS
  // ============================================

  async getSystemNotifications(limit = 50, offset = 0): Promise<SystemNotification[]> {
    return await db.select()
      .from(systemNotifications)
      .where(eq(systemNotifications.isActive, true))
      .orderBy(desc(systemNotifications.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getNotificationStats(notificationId: number) {
    const [stats] = await db.select({
      totalRecipients: count(notificationRecipients.id),
      readCount: count(notificationRecipients.isRead),
      acknowledgedCount: count(notificationRecipients.isAcknowledged)
    })
    .from(notificationRecipients)
    .where(eq(notificationRecipients.notificationId, notificationId));

    return stats;
  }
}