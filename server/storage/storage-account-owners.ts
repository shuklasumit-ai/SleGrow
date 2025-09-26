import { eq, desc, and, isNull, gte, isNotNull, count } from 'drizzle-orm';
import { db } from '../db';
import { accounts, accountOwnerHistory, users } from '../../shared/schema';
import type { Account, AccountOwnerHistory, InsertAccountOwnerHistory, User } from '../../shared/schema';
import { BaseStorage } from './base';

export class AccountOwnerStorage extends BaseStorage {
  
  // Assign an account owner
  async assignAccountOwner(
    accountId: number,
    ownerId: number,
    assignedBy: number,
    reason?: string,
    notes?: string
  ): Promise<{ account: Account; history: AccountOwnerHistory }> {
    return await db.transaction(async (tx) => {
      const now = new Date();

      // First, close any existing ownership for this account
      await tx.update(accountOwnerHistory)
        .set({ 
          removedAt: now,
          removedBy: assignedBy,
          reason: reason || 'Owner reassigned'
        })
        .where(
          and(
            eq(accountOwnerHistory.accountId, accountId),
            isNull(accountOwnerHistory.removedAt)
          )
        );

      // Update the account with the new owner
      const [updatedAccount] = await tx.update(accounts)
        .set({
          ownerId: ownerId,
          ownerAssignedAt: now,
          ownerAssignedBy: assignedBy,
          updatedAt: now
        })
        .where(eq(accounts.id, accountId))
        .returning();

      // Create new ownership history record
      const [historyRecord] = await tx.insert(accountOwnerHistory)
        .values({
          accountId,
          ownerId,
          assignedBy,
          assignedAt: now,
          reason: reason || 'Account owner assigned',
          notes
        })
        .returning();

      return {
        account: updatedAccount,
        history: historyRecord
      };
    });
  }

  // Remove account owner
  async removeAccountOwner(
    accountId: number,
    removedBy: number,
    reason?: string,
    notes?: string
  ): Promise<{ account: Account; history: AccountOwnerHistory }> {
    return await db.transaction(async (tx) => {
      const now = new Date();

      // Update the account to remove owner
      const [updatedAccount] = await tx.update(accounts)
        .set({
          ownerId: null,
          ownerAssignedAt: null,
          ownerAssignedBy: null,
          updatedAt: now
        })
        .where(eq(accounts.id, accountId))
        .returning();

      // Close the ownership history record
      const [historyRecord] = await tx.update(accountOwnerHistory)
        .set({
          removedAt: now,
          removedBy,
          reason: reason || 'Account owner removed',
          notes
        })
        .where(
          and(
            eq(accountOwnerHistory.accountId, accountId),
            isNull(accountOwnerHistory.removedAt)
          )
        )
        .returning();

      return {
        account: updatedAccount,
        history: historyRecord
      };
    });
  }

  // Get account ownership history
  async getAccountOwnershipHistory(accountId: number): Promise<Array<AccountOwnerHistory & { ownerName: string; assignedByName: string; removedByName?: string }>> {
    const result = await db.select({
      id: accountOwnerHistory.id,
      accountId: accountOwnerHistory.accountId,
      ownerId: accountOwnerHistory.ownerId,
      assignedAt: accountOwnerHistory.assignedAt,
      removedAt: accountOwnerHistory.removedAt,
      assignedBy: accountOwnerHistory.assignedBy,
      removedBy: accountOwnerHistory.removedBy,
      reason: accountOwnerHistory.reason,
      notes: accountOwnerHistory.notes,
      createdAt: accountOwnerHistory.createdAt,
      ownerName: users.username,
      assignedByName: users.username,
    })
    .from(accountOwnerHistory)
    .leftJoin(users, eq(accountOwnerHistory.ownerId, users.id))
    .where(eq(accountOwnerHistory.accountId, accountId))
    .orderBy(desc(accountOwnerHistory.assignedAt));

    // Get removed by names separately due to join complexity
    const historyWithRemovedBy = await Promise.all(
      result.map(async (record) => {
        let removedByName: string | undefined = undefined;
        if (record.removedBy) {
          const [removedByUser] = await db.select({ username: users.username })
            .from(users)
            .where(eq(users.id, record.removedBy));
          removedByName = removedByUser?.username;
        }
        return { ...record, removedByName };
      })
    );

    return historyWithRemovedBy;
  }

  // Get accounts by owner
  async getAccountsByOwner(ownerId: number): Promise<Account[]> {
    return await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.ownerId, ownerId),
          eq(accounts.isActive, true)
        )
      )
      .orderBy(desc(accounts.createdAt));
  }

  // Get current account owner details
  async getCurrentAccountOwner(accountId: number): Promise<{ owner: User | null; ownershipHistory: AccountOwnerHistory | null }> {
    // Get current ownership record
    const [currentOwnership] = await db.select()
      .from(accountOwnerHistory)
      .where(
        and(
          eq(accountOwnerHistory.accountId, accountId),
          isNull(accountOwnerHistory.removedAt)
        )
      )
      .orderBy(desc(accountOwnerHistory.assignedAt));

    if (!currentOwnership) {
      return { owner: null, ownershipHistory: null };
    }

    // Get owner details
    const [owner] = await db.select()
      .from(users)
      .where(eq(users.id, currentOwnership.ownerId));

    return {
      owner: owner || null,
      ownershipHistory: currentOwnership
    };
  }

  // Check if user can access account (is owner or admin/sales head)
  async canUserAccessAccount(userId: number, accountId: number, userRole: string): Promise<boolean> {
    // Admin and sales heads can access all accounts
    if (userRole === 'admin' || userRole === 'sales_head') {
      return true;
    }

    // Check if user is the account owner
    const [account] = await db.select({ ownerId: accounts.ownerId })
      .from(accounts)
      .where(eq(accounts.id, accountId));

    return account?.ownerId === userId;
  }

  // Get ownership statistics
  async getOwnershipStatistics(): Promise<{
    totalAccountsWithOwners: number;
    totalAccountsWithoutOwners: number;
    ownershipChangesThisMonth: number;
  }> {
    const withOwners = await db.select({ count: count() })
      .from(accounts)
      .where(
        and(
          eq(accounts.isActive, true),
          isNotNull(accounts.ownerId)
        )
      );

    const withoutOwners = await db.select({ count: count() })
      .from(accounts)
      .where(
        and(
          eq(accounts.isActive, true),
          isNull(accounts.ownerId)
        )
      );

    // Get ownership changes in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentChanges = await db.select({ count: count() })
      .from(accountOwnerHistory)
      .where(gte(accountOwnerHistory.assignedAt, thirtyDaysAgo));

    return {
      totalAccountsWithOwners: withOwners[0]?.count || 0,
      totalAccountsWithoutOwners: withoutOwners[0]?.count || 0,
      ownershipChangesThisMonth: recentChanges[0]?.count || 0
    };
  }
}