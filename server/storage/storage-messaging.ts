import { eq, and, or, desc, asc, count, inArray, like, isNull, ne, sql, gte, lte } from 'drizzle-orm';
import { db } from '../db';
import { 
  internalMessages, 
  messageRecipients,
  messageAttachments,
  users,
  userTeamAssignments
} from '../../shared/schema';
import type { 
  InternalMessage, 
  InsertInternalMessage,
  MessageRecipient,
  InsertMessageRecipient,
  MessageAttachment,
  InsertMessageAttachment
} from '../../shared/schema';
import { BaseStorage } from './base';

interface MessageFilters {
  type?: string; // 'all', 'sent', 'received'
  search?: string; // Search in subject, content, and participant names
  dateFrom?: Date; // Filter from date
  dateTo?: Date; // Filter to date
  priority?: string; // Filter by priority
  messageType?: string; // Filter by message type
  unreadOnly?: boolean; // Filter for unread messages only
  limit?: number;
  offset?: number;
}

interface SendMessageData {
  senderId: number;
  recipientIds: number[];
  subject?: string;
  content: string;
  priority: string;
  messageType: string;
}

interface ReplyMessageData {
  parentId: number;
  senderId: number;
  content: string;
  priority: string;
}

interface MessageWithRecipients extends InternalMessage {
  recipients: (MessageRecipient & { user: { id: number; firstName: string; lastName: string; email: string } })[];
  sender: { id: number; firstName: string; lastName: string; email: string };
  replyCount?: number;
}

interface ConversationResult {
  userId: number;
  userName: string;
  userEmail: string;
  lastMessageAt: Date;
  lastMessage: string;
  unreadCount: number;
}

export class MessagingStorage extends BaseStorage {
  
  // ============================================
  // MESSAGE MANAGEMENT
  // ============================================

  async sendMessage(messageData: SendMessageData): Promise<MessageWithRecipients> {
    const { senderId, recipientIds, subject, content, priority, messageType } = messageData;

    // Create the message
    const [message] = await db.insert(internalMessages).values({
      senderId,
      subject: subject || null,
      content,
      priority,
      messageType,
      isActive: true
    }).returning();

    // Create recipient records
    const recipients = recipientIds.map(recipientId => ({
      messageId: message.id,
      userId: recipientId,
      isRead: false,
      isDeleted: false
    }));

    await db.insert(messageRecipients).values(recipients);

    // Return message with recipients
    return await this.getMessageWithDetails(message.id);
  }

  async replyToMessage(replyData: ReplyMessageData): Promise<MessageWithRecipients> {
    const { parentId, senderId, content, priority } = replyData;

    // Get the parent message to determine recipients
    const parentMessage = await this.getMessageWithDetails(parentId);
    if (!parentMessage) {
      throw new Error('Parent message not found');
    }

    // Create recipient list (original sender + other recipients, excluding current sender)
    const recipientIds: number[] = [];
    
    // Add original sender if not the current sender
    if (parentMessage.senderId !== senderId) {
      recipientIds.push(parentMessage.senderId);
    }
    
    // Add other recipients
    parentMessage.recipients.forEach(recipient => {
      if (recipient.userId !== senderId && !recipientIds.includes(recipient.userId)) {
        recipientIds.push(recipient.userId);
      }
    });

    // Create the reply
    const [reply] = await db.insert(internalMessages).values({
      senderId,
      parentId,
      subject: parentMessage.subject ? `Re: ${parentMessage.subject}` : null,
      content,
      priority,
      messageType: parentMessage.messageType,
      isActive: true
    }).returning();

    // Create recipient records for the reply
    if (recipientIds.length > 0) {
      const recipients = recipientIds.map(recipientId => ({
        messageId: reply.id,
        userId: recipientId,
        isRead: false,
        isDeleted: false
      }));

      await db.insert(messageRecipients).values(recipients);
    }

    return await this.getMessageWithDetails(reply.id);
  }

  async getUserMessages(userId: number, filters: MessageFilters): Promise<MessageWithRecipients[]> {
    const { 
      type = 'all', 
      priority, 
      search, 
      unreadOnly, 
      dateFrom, 
      dateTo, 
      limit = 50, 
      offset = 0 
    } = filters;

    try {
      let messageIds: number[] = [];

      if (type === 'sent') {
        // Get messages sent by user
        const sentMessages = await db.select({ id: internalMessages.id })
          .from(internalMessages)
          .where(
            and(
              eq(internalMessages.senderId, userId),
              eq(internalMessages.isActive, true)
            )
          )
          .orderBy(desc(internalMessages.createdAt))
          .limit(limit)
          .offset(offset);
        
        messageIds = sentMessages.map(m => m.id);
      } else if (type === 'received') {
        // Get messages received by user
        const conditions = [
          eq(messageRecipients.userId, userId),
          eq(messageRecipients.isDeleted, false),
          eq(internalMessages.isActive, true)
        ];
        
        // Add unread filter if specified
        if (unreadOnly) {
          conditions.push(eq(messageRecipients.isRead, false));
        }
        
        const receivedMessages = await db.select({ messageId: messageRecipients.messageId })
          .from(messageRecipients)
          .innerJoin(internalMessages, eq(messageRecipients.messageId, internalMessages.id))
          .where(and(...conditions))
          .orderBy(desc(internalMessages.createdAt))
          .limit(limit)
          .offset(offset);
        
        messageIds = receivedMessages.map(m => m.messageId);
      } else {
        // Get all messages (sent + received)
        const sentMessages = await db.select({ id: internalMessages.id })
          .from(internalMessages)
          .where(
            and(
              eq(internalMessages.senderId, userId),
              eq(internalMessages.isActive, true)
            )
          );

        const receivedConditions = [
          eq(messageRecipients.userId, userId),
          eq(messageRecipients.isDeleted, false),
          eq(internalMessages.isActive, true)
        ];
        
        // Add unread filter if specified for received messages in 'all' type
        if (unreadOnly) {
          receivedConditions.push(eq(messageRecipients.isRead, false));
        }
        
        const receivedMessages = await db.select({ messageId: messageRecipients.messageId })
          .from(messageRecipients)
          .innerJoin(internalMessages, eq(messageRecipients.messageId, internalMessages.id))
          .where(and(...receivedConditions));

        const allIds = [
          ...sentMessages.map(m => m.id),
          ...receivedMessages.map(m => m.messageId)
        ];
        
        // Remove duplicates and sort
        const uniqueIds = [...new Set(allIds)];
        
        // Get messages and sort by creation date
        const sortedMessages = await db.select({ 
          id: internalMessages.id,
          createdAt: internalMessages.createdAt 
        })
          .from(internalMessages)
          .where(inArray(internalMessages.id, uniqueIds))
          .orderBy(desc(internalMessages.createdAt))
          .limit(limit)
          .offset(offset);
        
        messageIds = sortedMessages.map(m => m.id);
      }

      // Get full details for each message with optimized single query
      if (messageIds.length === 0) {
        return [];
      }

      // Get all message details with sender and recipients in optimized queries
      const messageDetails = await this.getMultipleMessagesWithDetails(messageIds, userId);

      // Apply additional filters
      if (priority) {
        messageDetails = messageDetails.filter(msg => msg.priority === priority);
      }

      if (search) {
        const searchLower = search.toLowerCase();
        messageDetails = messageDetails.filter(msg => 
          (msg.subject || '').toLowerCase().includes(searchLower) ||
          msg.content.toLowerCase().includes(searchLower) ||
          (msg.sender ? `${msg.sender.firstName} ${msg.sender.lastName}`.toLowerCase().includes(searchLower) : false)
        );
      }

      if (unreadOnly) {
        messageDetails = messageDetails.filter(msg => {
          // For sent messages, always include
          if (type === 'sent') return true;
          // For received messages, check if user has read it
          const userRecipient = msg.recipients.find(r => r.userId === userId);
          return userRecipient && !userRecipient.isRead;
        });
      }

      if (dateFrom) {
        messageDetails = messageDetails.filter(msg => new Date(msg.createdAt) >= dateFrom);
      }

      if (dateTo) {
        messageDetails = messageDetails.filter(msg => new Date(msg.createdAt) <= dateTo);
      }

      return messageDetails;
    } catch (error) {
      console.error('Error in getUserMessages:', error);
      return [];
    }
  }

  // Optimized method to get multiple messages with details in fewer queries
  async getMultipleMessagesWithDetails(messageIds: number[], userId: number): Promise<MessageWithRecipients[]> {
    if (messageIds.length === 0) return [];

    // Get all messages with sender details in a single query
    const messagesWithSender = await db.select({
      messageId: internalMessages.id,
      senderId: internalMessages.senderId,
      parentId: internalMessages.parentId,
      subject: internalMessages.subject,
      content: internalMessages.content,
      priority: internalMessages.priority,
      messageType: internalMessages.messageType,
      isActive: internalMessages.isActive,
      createdAt: internalMessages.createdAt,
      updatedAt: internalMessages.updatedAt,
      senderFirstName: users.firstName,
      senderLastName: users.lastName,
      senderEmail: users.email
    })
    .from(internalMessages)
    .innerJoin(users, eq(internalMessages.senderId, users.id))
    .where(
      and(
        inArray(internalMessages.id, messageIds),
        eq(internalMessages.isActive, true)
      )
    );

    // Get all recipients for these messages in a single query
    const recipients = await db.select({
      messageId: messageRecipients.messageId,
      recipientId: messageRecipients.id,
      userId: messageRecipients.userId,
      isRead: messageRecipients.isRead,
      readAt: messageRecipients.readAt,
      isDeleted: messageRecipients.isDeleted,
      userFirstName: users.firstName,
      userLastName: users.lastName,
      userEmail: users.email
    })
    .from(messageRecipients)
    .innerJoin(users, eq(messageRecipients.userId, users.id))
    .where(inArray(messageRecipients.messageId, messageIds));

    // Get reply counts for messages
    const replyCounts = await db.select({
      parentId: internalMessages.parentId,
      count: count()
    })
    .from(internalMessages)
    .where(
      and(
        inArray(internalMessages.parentId, messageIds),
        eq(internalMessages.isActive, true)
      )
    )
    .groupBy(internalMessages.parentId);

    const replyCountMap = new Map(replyCounts.map(rc => [rc.parentId!, rc.count]));

    // Build the result with proper structure
    const result: MessageWithRecipients[] = messagesWithSender.map(msg => {
      const messageRecipients = recipients.filter(r => r.messageId === msg.messageId);
      
      return {
        id: msg.messageId,
        senderId: msg.senderId,
        parentId: msg.parentId,
        subject: msg.subject,
        content: msg.content,
        priority: msg.priority,
        messageType: msg.messageType,
        isActive: msg.isActive,
        createdAt: msg.createdAt,
        updatedAt: msg.updatedAt,
        sender: {
          id: msg.senderId,
          firstName: msg.senderFirstName,
          lastName: msg.senderLastName,
          email: msg.senderEmail
        },
        recipients: messageRecipients.map(r => ({
          id: r.recipientId,
          messageId: r.messageId,
          userId: r.userId,
          isRead: r.isRead,
          readAt: r.readAt,
          isDeleted: r.isDeleted,
          user: {
            id: r.userId,
            firstName: r.userFirstName,
            lastName: r.userLastName,
            email: r.userEmail
          }
        })),
        replyCount: replyCountMap.get(msg.messageId) || 0
      };
    });

    return result;
  }

  // Helper method to get full message details with sender and recipients

  async getMessageWithDetails(messageId: number): Promise<MessageWithRecipients | null> {
    const [message] = await db.select()
      .from(internalMessages)
      .where(and(eq(internalMessages.id, messageId), eq(internalMessages.isActive, true)));

    if (!message) return null;

    // Get sender details
    const [sender] = await db.select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email
    })
    .from(users)
    .where(eq(users.id, message.senderId));

    // Get recipients with user details
    const recipients = await db.select({
      id: messageRecipients.id,
      messageId: messageRecipients.messageId,
      userId: messageRecipients.userId,
      isRead: messageRecipients.isRead,
      isDeleted: messageRecipients.isDeleted,
      readAt: messageRecipients.readAt,
      createdAt: messageRecipients.createdAt,
      user: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email
      }
    })
    .from(messageRecipients)
    .innerJoin(users, eq(messageRecipients.userId, users.id))
    .where(eq(messageRecipients.messageId, messageId));

    // Get reply count if this is a parent message
    const [replyCount] = await db.select({ count: count() })
      .from(internalMessages)
      .where(
        and(
          eq(internalMessages.parentId, messageId),
          eq(internalMessages.isActive, true)
        )
      );

    return {
      ...message,
      sender,
      recipients,
      replyCount: replyCount.count
    };
  }

  async getUserConversations(userId: number): Promise<ConversationResult[]> {
    // Get conversations for the user
    const conversations = await db.select({
      userId: users.id,
      userName: users.firstName,
      userEmail: users.email,
      lastMessageAt: internalMessages.createdAt,
      lastMessage: internalMessages.content
    })
    .from(internalMessages)
    .innerJoin(messageRecipients, eq(internalMessages.id, messageRecipients.messageId))
    .innerJoin(users, eq(internalMessages.senderId, users.id))
    .where(
      and(
        eq(messageRecipients.userId, userId),
        eq(messageRecipients.isDeleted, false),
        eq(internalMessages.isActive, true)
      )
    )
    .orderBy(desc(internalMessages.createdAt));

    // Group by user and get unread counts
    const conversationMap = new Map<number, ConversationResult>();
    
    for (const conv of conversations) {
      if (!conversationMap.has(conv.userId)) {
        // Get unread count for this conversation
        const [unreadResult] = await db.select({ count: count() })
          .from(internalMessages)
          .innerJoin(messageRecipients, eq(internalMessages.id, messageRecipients.messageId))
          .where(
            and(
              eq(messageRecipients.userId, userId),
              eq(internalMessages.senderId, conv.userId),
              eq(messageRecipients.isRead, false),
              eq(messageRecipients.isDeleted, false),
              eq(internalMessages.isActive, true)
            )
          );

        conversationMap.set(conv.userId, {
          userId: conv.userId,
          userName: `${conv.userName}`,
          userEmail: conv.userEmail,
          lastMessageAt: conv.lastMessageAt,
          lastMessage: conv.lastMessage,
          unreadCount: unreadResult.count
        });
      }
    }

    return Array.from(conversationMap.values())
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());
  }

  async getMessageThread(threadId: number, userId: number): Promise<MessageWithRecipients[]> {
    // Get the root message
    const rootMessage = await this.getMessageWithDetails(threadId);
    if (!rootMessage) return [];

    // Check if user has access to this thread
    const hasAccess = rootMessage.senderId === userId || 
      rootMessage.recipients.some(r => r.userId === userId);
    
    if (!hasAccess) return [];

    // Get all messages in the thread
    const threadMessages = await db.select()
      .from(internalMessages)
      .where(
        and(
          or(
            eq(internalMessages.id, threadId),
            eq(internalMessages.parentId, threadId)
          ),
          eq(internalMessages.isActive, true)
        )
      )
      .orderBy(asc(internalMessages.createdAt));

    const messageDetails = await Promise.all(
      threadMessages.map(msg => this.getMessageWithDetails(msg.id))
    );
    
    return messageDetails.filter(Boolean) as MessageWithRecipients[];
  }

  async getUnreadMessageCount(userId: number): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(messageRecipients)
      .innerJoin(internalMessages, eq(messageRecipients.messageId, internalMessages.id))
      .where(
        and(
          eq(messageRecipients.userId, userId),
          eq(messageRecipients.isRead, false),
          eq(messageRecipients.isDeleted, false),
          eq(internalMessages.isActive, true)
        )
      );

    return result.count;
  }

  async markMessageAsRead(messageId: number, userId: number): Promise<void> {
    await db.update(messageRecipients)
      .set({
        isRead: true,
        readAt: new Date()
      })
      .where(
        and(
          eq(messageRecipients.messageId, messageId),
          eq(messageRecipients.userId, userId)
        )
      );
  }

  // Soft delete method removed - using hard delete method below

  async getMessagingUsers(currentUserId: number, search?: string): Promise<Array<{ id: number; username: string; firstName: string; lastName: string; fullName: string; email: string; role: string }>> {
    try {
      // First, get current user's role to determine messaging permissions
      const currentUser = await db.select({
        id: users.id,
        role: users.role,
        managerId: users.managerId
      })
      .from(users)
      .where(eq(users.id, currentUserId))
      .limit(1);

      if (!currentUser.length) {
        return [];
      }

      const { role: currentUserRole, managerId } = currentUser[0];
      
      // Base conditions: active users, not current user
      let conditions = [
        eq(users.isActive, true),
        ne(users.id, currentUserId)
      ];

      // Role-based messaging permissions
      if (currentUserRole === 'admin' || currentUserRole === 'executive_member') {
        // Admin and Executive can message ALL users - no additional restrictions needed
      } else if (currentUserRole === 'sales_manager') {
        // Managers can message: Admin + their team members + their direct reports
        
        // Get user's teams first
        const userTeams = await db.select({ teamId: userTeamAssignments.teamId })
          .from(userTeamAssignments)
          .where(eq(userTeamAssignments.userId, currentUserId));
        
        const teamIds = userTeams.map(t => t.teamId);
        
        // Get team members if user has teams
        let teamMemberIds: number[] = [];
        if (teamIds.length > 0) {
          const teamMembers = await db.select({ userId: userTeamAssignments.userId })
            .from(userTeamAssignments)
            .where(inArray(userTeamAssignments.teamId, teamIds));
          teamMemberIds = teamMembers.map(tm => tm.userId);
        }
        
        // Get direct reports
        const directReports = await db.select({ id: users.id })
          .from(users)
          .where(eq(users.managerId, currentUserId));
        
        const directReportIds = directReports.map(dr => dr.id);
        
        // Combine allowed user IDs
        const allowedUserIds = [...teamMemberIds, ...directReportIds];
        
        if (allowedUserIds.length > 0) {
          conditions.push(
            or(
              eq(users.role, 'admin'),
              inArray(users.id, allowedUserIds)
            )
          );
        } else {
          conditions.push(eq(users.role, 'admin'));
        }
      } else {
        // Sales users can message: Admin + their managers + their team members
        
        // Get user's teams first
        const userTeams = await db.select({ teamId: userTeamAssignments.teamId })
          .from(userTeamAssignments)
          .where(eq(userTeamAssignments.userId, currentUserId));
        
        const teamIds = userTeams.map(t => t.teamId);
        
        // Get team members if user has teams
        let teamMemberIds: number[] = [];
        if (teamIds.length > 0) {
          const teamMembers = await db.select({ userId: userTeamAssignments.userId })
            .from(userTeamAssignments)
            .where(inArray(userTeamAssignments.teamId, teamIds));
          teamMemberIds = teamMembers.map(tm => tm.userId);
        }
        
        const allowedUserIds = managerId ? [managerId, ...teamMemberIds] : teamMemberIds;
        
        if (allowedUserIds.length > 0) {
          conditions.push(
            or(
              inArray(users.role, ['admin', 'sales_manager']),
              inArray(users.id, allowedUserIds)
            )
          );
        } else {
          conditions.push(inArray(users.role, ['admin', 'sales_manager']));
        }
      }

      // Apply search filter if provided
      if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        conditions.push(
          or(
            like(users.firstName, searchTerm),
            like(users.lastName, searchTerm),
            like(users.username, searchTerm),
            like(users.email, searchTerm)
          )
        );
      }

      const results = await db.select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: users.role
      })
      .from(users)
      .where(and(...conditions))
      .orderBy(users.firstName);
      
      // Format results
      return results.map(user => ({
        id: user.id,
        username: user.username || user.email || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || user.email || '',
        email: user.email || '',
        role: user.role || 'sales_person'
      }));
    } catch (error) {
      console.error('Error in getMessagingUsers:', error);
      return [];
    }
  }

  // ============================================
  // MESSAGE DELETION FUNCTIONALITY
  // ============================================

  async deleteMessageForUser(messageId: number, userId: number): Promise<boolean> {
    try {
      // Check if user is sender or recipient
      const message = await db.select({ senderId: internalMessages.senderId })
        .from(internalMessages)
        .where(eq(internalMessages.id, messageId))
        .limit(1);

      if (!message.length) {
        return false;
      }

      const isSender = message[0].senderId === userId;

      if (isSender) {
        // If user is sender, delete entire message and all recipient records
        // Delete attachments first
        await db.delete(messageAttachments)
          .where(eq(messageAttachments.messageId, messageId));
        
        // Delete all recipient records
        await db.delete(messageRecipients)
          .where(eq(messageRecipients.messageId, messageId));
        
        // Delete the message
        await db.delete(internalMessages)
          .where(eq(internalMessages.id, messageId));
      } else {
        // If user is recipient, only delete their recipient record
        await db.delete(messageRecipients)
          .where(
            and(
              eq(messageRecipients.messageId, messageId),
              eq(messageRecipients.userId, userId)
            )
          );
      }

      return true;
    } catch (error) {
      console.error('Error deleting message for user:', error);
      return false;
    }
  }

  async bulkDeleteMessagesForUser(messageIds: number[], userId: number): Promise<boolean> {
    try {
      // Delete recipient records for this user
      await db.delete(messageRecipients)
        .where(
          and(
            inArray(messageRecipients.messageId, messageIds),
            eq(messageRecipients.userId, userId)
          )
        );

      // For each message, check if user was sender and no recipients remain
      for (const messageId of messageIds) {
        const remainingRecipients = await db.select({ count: count() })
          .from(messageRecipients)
          .where(eq(messageRecipients.messageId, messageId));

        if (remainingRecipients[0]?.count === 0) {
          const message = await db.select({ senderId: internalMessages.senderId })
            .from(internalMessages)
            .where(eq(internalMessages.id, messageId))
            .limit(1);

          if (message[0]?.senderId === userId) {
            // Delete attachments first
            await db.delete(messageAttachments)
              .where(eq(messageAttachments.messageId, messageId));
            
            // Delete the message
            await db.delete(internalMessages)
              .where(eq(internalMessages.id, messageId));
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error bulk deleting messages for user:', error);
      return false;
    }
  }

  async deleteOldMessages(daysBefore: number = 30): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysBefore);

      // Get old message IDs
      const oldMessages = await db.select({ id: internalMessages.id })
        .from(internalMessages)
        .where(lte(internalMessages.createdAt, cutoffDate));

      const messageIds = oldMessages.map(m => m.id);

      if (messageIds.length === 0) {
        return 0;
      }

      // Delete attachments first
      await db.delete(messageAttachments)
        .where(inArray(messageAttachments.messageId, messageIds));

      // Delete recipients
      await db.delete(messageRecipients)
        .where(inArray(messageRecipients.messageId, messageIds));

      // Delete messages
      await db.delete(internalMessages)
        .where(inArray(internalMessages.id, messageIds));

      return messageIds.length;
    } catch (error) {
      console.error('Error deleting old messages:', error);
      return 0;
    }
  }

  async getUnreadMessageCount(userId: number): Promise<number> {
    try {
      const [result] = await db.select({ count: count() })
        .from(messageRecipients)
        .innerJoin(internalMessages, eq(messageRecipients.messageId, internalMessages.id))
        .where(
          and(
            eq(messageRecipients.userId, userId),
            eq(messageRecipients.isRead, false),
            eq(messageRecipients.isDeleted, false),
            eq(internalMessages.isActive, true)
          )
        );

      return result.count;
    } catch (error) {
      console.error('Error getting unread message count:', error);
      return 0;
    }
  }

  async deleteConversation(userId1: number, userId2: number): Promise<boolean> {
    try {
      // Find all messages in the conversation between these two users
      const conversationMessages = await db.select({ id: internalMessages.id })
        .from(internalMessages)
        .innerJoin(messageRecipients, eq(internalMessages.id, messageRecipients.messageId))
        .where(
          or(
            and(
              eq(internalMessages.senderId, userId1),
              eq(messageRecipients.userId, userId2)
            ),
            and(
              eq(internalMessages.senderId, userId2),
              eq(messageRecipients.userId, userId1)
            )
          )
        );

      const messageIds = conversationMessages.map(m => m.id);

      if (messageIds.length === 0) {
        return true;
      }

      // Delete all attachments for these messages
      await db.delete(messageAttachments)
        .where(inArray(messageAttachments.messageId, messageIds));

      // Delete all recipients for these messages
      await db.delete(messageRecipients)
        .where(inArray(messageRecipients.messageId, messageIds));

      // Delete the messages
      await db.delete(internalMessages)
        .where(inArray(internalMessages.id, messageIds));

      return true;
    } catch (error) {
      console.error('Error deleting conversation:', error);
      return false;
    }
  }
}