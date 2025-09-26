import { Router } from 'express';
import { AccountOwnerStorage } from '../storage/storage-account-owners';
import { z } from 'zod';
import { ActivityStorage } from '../storage/storage-activities';
import { authenticateToken } from '../utils/auth';

const router = Router();
const accountOwnerStorage = new AccountOwnerStorage();
const activityStorage = new ActivityStorage();

// Assign account owner
router.post('/accounts/:accountId/assign-owner', authenticateToken, async (req, res) => {
  try {
    const accountId = parseInt(req.params.accountId);
    const assignOwnerSchema = z.object({
      ownerId: z.number(),
      reason: z.string().optional(),
      notes: z.string().optional()
    });

    const { ownerId, reason, notes } = assignOwnerSchema.parse(req.body);
    const assignedBy = req.user?.id;

    if (!assignedBy) {
      return res.status(401).json({ error: 'Unauthorized: User not found' });
    }

    const result = await accountOwnerStorage.assignAccountOwner(
      accountId,
      ownerId,
      assignedBy,
      reason,
      notes
    );

    // Log activity for account owner assignment
    await activityStorage.createAccountActivity({
      accountId,
      activityType: 'owner_assigned',
      subject: 'Account Owner Assigned',
      description: `Account owner assigned to user ID ${ownerId}. Reason: ${reason || 'Not specified'}`,
      createdBy: assignedBy
    });

    res.json(result);
  } catch (error) {
    console.error('Error assigning account owner:', error);
    res.status(500).json({ error: 'Failed to assign account owner' });
  }
});

// Remove account owner
router.post('/accounts/:accountId/remove-owner', authenticateToken, async (req, res) => {
  try {
    const accountId = parseInt(req.params.accountId);
    const removeOwnerSchema = z.object({
      reason: z.string().optional(),
      notes: z.string().optional()
    });

    const { reason, notes } = removeOwnerSchema.parse(req.body);
    const removedBy = req.user?.id;

    if (!removedBy) {
      return res.status(401).json({ error: 'Unauthorized: User not found' });
    }

    const result = await accountOwnerStorage.removeAccountOwner(
      accountId,
      removedBy,
      reason,
      notes
    );

    // Log activity for account owner removal
    await activityStorage.createAccountActivity({
      accountId,
      activityType: 'owner_removed',
      subject: 'Account Owner Removed',
      description: `Account owner removed. Reason: ${reason || 'Not specified'}`,
      createdBy: removedBy
    });

    res.json(result);
  } catch (error) {
    console.error('Error removing account owner:', error);
    res.status(500).json({ error: 'Failed to remove account owner' });
  }
});

// Get account ownership history
router.get('/accounts/:accountId/ownership-history', async (req, res) => {
  try {
    const accountId = parseInt(req.params.accountId);
    const history = await accountOwnerStorage.getAccountOwnershipHistory(accountId);
    res.json(history);
  } catch (error) {
    console.error('Error fetching ownership history:', error);
    res.status(500).json({ error: 'Failed to fetch ownership history' });
  }
});

// Get accounts by owner
router.get('/accounts/by-owner/:ownerId', async (req, res) => {
  try {
    const ownerId = parseInt(req.params.ownerId);
    const accounts = await accountOwnerStorage.getAccountsByOwner(ownerId);
    res.json(accounts);
  } catch (error) {
    console.error('Error fetching accounts by owner:', error);
    res.status(500).json({ error: 'Failed to fetch accounts by owner' });
  }
});

// Get current account owner
router.get('/accounts/:accountId/current-owner', async (req, res) => {
  try {
    const accountId = parseInt(req.params.accountId);
    const ownerInfo = await accountOwnerStorage.getCurrentAccountOwner(accountId);
    res.json(ownerInfo);
  } catch (error) {
    console.error('Error fetching current account owner:', error);
    res.status(500).json({ error: 'Failed to fetch current account owner' });
  }
});

// Check user access to account
router.get('/accounts/:accountId/user-access/:userId', async (req, res) => {
  try {
    const accountId = parseInt(req.params.accountId);
    const userId = parseInt(req.params.userId);
    const userRole = req.query.role as string || 'user';
    
    const hasAccess = await accountOwnerStorage.canUserAccessAccount(userId, accountId, userRole);
    res.json({ hasAccess });
  } catch (error) {
    console.error('Error checking user access:', error);
    res.status(500).json({ error: 'Failed to check user access' });
  }
});

// Get ownership history
router.get('/accounts/:accountId/ownership-history', async (req, res) => {
  try {
    const accountId = parseInt(req.params.accountId);
    const history = await accountOwnerStorage.getAccountOwnershipHistory(accountId);
    res.json(history);
  } catch (error) {
    console.error('Error fetching ownership history:', error);
    res.status(500).json({ error: 'Failed to fetch ownership history' });
  }
});

// Get ownership statistics
router.get('/account-ownership/statistics', async (req, res) => {
  try {
    const stats = await accountOwnerStorage.getOwnershipStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching ownership statistics:', error);
    res.status(500).json({ error: 'Failed to fetch ownership statistics' });
  }
});

export default router;