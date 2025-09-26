import { Router } from "express";
import { storage } from "../storage/index";
import { 
  insertDiscountPermissionSchema,
  updateDiscountPermissionSchema,
  insertDiscountApprovalMatrixSchema,
  updateDiscountApprovalMatrixSchema,
  insertDiscountBusinessCaseSchema,
  updateDiscountBusinessCaseSchema,
  insertDiscountApprovalSchema,
  insertDiscountUsageLogSchema,
  type DiscountPermissionContext
} from "../../shared/schema";
import { z } from "zod";

const router = Router();

// =================================
// DISCOUNT PERMISSIONS ROUTES
// =================================

// Get discount permissions with optional filters
router.get("/permissions", async (req, res) => {
  try {
    const { permissionType, roleId, userId, teamId, isActive } = req.query;
    
    const filters: any = {};
    if (permissionType) filters.permissionType = permissionType;
    if (roleId) filters.roleId = Number(roleId);
    if (userId) filters.userId = Number(userId);
    if (teamId) filters.teamId = Number(teamId);
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    
    const permissions = await storage.discountManagement.getDiscountPermissions(filters);
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching discount permissions:', error);
    res.status(500).json({ error: 'Failed to fetch discount permissions' });
  }
});

// Create discount permission
router.post("/permissions", async (req, res) => {
  try {
    const data = insertDiscountPermissionSchema.parse({
      ...req.body,
      createdBy: (req as any).user?.id || 1
    });
    const permission = await storage.discountManagement.createDiscountPermission(data);
    res.status(201).json(permission);
  } catch (error) {
    console.error('Error creating discount permission:', error);
    res.status(500).json({ error: 'Failed to create discount permission' });
  }
});

// Update discount permission
router.put("/permissions/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = updateDiscountPermissionSchema.parse(req.body);
    const permission = await storage.discountManagement.updateDiscountPermission(id, data);
    res.json(permission);
  } catch (error) {
    console.error('Error updating discount permission:', error);
    res.status(500).json({ error: 'Failed to update discount permission' });
  }
});

// Delete discount permission
router.delete("/permissions/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const success = await storage.discountManagement.deleteDiscountPermission(id);
    if (success) {
      res.json({ message: 'Discount permission deleted successfully' });
    } else {
      res.status(404).json({ error: 'Discount permission not found' });
    }
  } catch (error) {
    console.error('Error deleting discount permission:', error);
    res.status(500).json({ error: 'Failed to delete discount permission' });
  }
});

// Get user's effective discount permissions
router.get("/permissions/user/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { userRole, teamId } = req.query;
    
    if (!userRole) {
      return res.status(400).json({ error: 'userRole query parameter is required' });
    }
    
    const permissions = await storage.discountManagement.getUserEffectiveDiscountPermissions(
      userId, 
      userRole as string, 
      teamId ? Number(teamId) : undefined
    );
    
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching user discount permissions:', error);
    res.status(500).json({ error: 'Failed to fetch user discount permissions' });
  }
});

// =================================
// DISCOUNT VALIDATION ROUTES
// =================================

// Validate discount request
router.post("/validate", async (req, res) => {
  try {
    const validationSchema = z.object({
      userId: z.number(),
      userRole: z.string(),
      teamId: z.number().optional(),
      requestedDiscountPercentage: z.number(),
      requestedDiscountAmount: z.number().optional(),
      orderAmount: z.number(),
      currencyId: z.number(),
      quoteId: z.number().optional()
    });
    
    const context: DiscountPermissionContext = validationSchema.parse(req.body);
    const validation = await storage.discountManagement.validateDiscountRequest(context);
    res.json(validation);
  } catch (error) {
    console.error('Error validating discount request:', error);
    res.status(500).json({ error: 'Failed to validate discount request' });
  }
});

// Get user discount summary (permissions + usage stats)
router.get("/summary/user/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { userRole, teamId } = req.query;
    
    if (!userRole) {
      return res.status(400).json({ error: 'userRole query parameter is required' });
    }
    
    const summary = await storage.discountManagement.getUserDiscountSummary(
      userId, 
      userRole as string, 
      teamId ? Number(teamId) : undefined
    );
    
    res.json(summary);
  } catch (error) {
    console.error('Error fetching user discount summary:', error);
    res.status(500).json({ error: 'Failed to fetch user discount summary' });
  }
});

// =================================
// APPROVAL MATRIX ROUTES
// =================================

// Get approval matrix with optional filters
router.get("/approval-matrix", async (req, res) => {
  try {
    const { isActive, discountPercentage, orderAmount, currencyId } = req.query;
    
    const filters: any = {};
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (discountPercentage) filters.discountPercentage = Number(discountPercentage);
    if (orderAmount) filters.orderAmount = Number(orderAmount);
    if (currencyId) filters.currencyId = Number(currencyId);
    
    const matrix = await storage.discountManagement.getApprovalMatrix(filters);
    res.json(matrix);
  } catch (error) {
    console.error('Error fetching approval matrix:', error);
    res.status(500).json({ error: 'Failed to fetch approval matrix' });
  }
});

// Create approval matrix
router.post("/approval-matrix", async (req, res) => {
  try {
    const dataWithUser = {
      ...req.body,
      createdBy: req.user?.id || 1, // Add createdBy field
      name: req.body.name || `Approval Rule ${req.body.minDiscountPercentage}%-${req.body.maxDiscountPercentage}%`,
      description: req.body.description || `Approval rule for ${req.body.minDiscountPercentage}% to ${req.body.maxDiscountPercentage}% discount range`
    };
    
    const data = insertDiscountApprovalMatrixSchema.parse(dataWithUser);
    const matrix = await storage.discountManagement.createApprovalMatrix(data);
    res.status(201).json(matrix);
  } catch (error) {
    console.error('Error creating approval matrix:', error);
    res.status(500).json({ error: 'Failed to create approval matrix' });
  }
});

// Update approval matrix
router.put("/approval-matrix/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = updateDiscountApprovalMatrixSchema.parse(req.body);
    const matrix = await storage.discountManagement.updateApprovalMatrix(id, data);
    res.json(matrix);
  } catch (error) {
    console.error('Error updating approval matrix:', error);
    res.status(500).json({ error: 'Failed to update approval matrix' });
  }
});

// Delete approval matrix
router.delete("/approval-matrix/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const success = await storage.discountManagement.deleteApprovalMatrix(id);
    if (success) {
      res.json({ message: 'Approval matrix deleted successfully' });
    } else {
      res.status(404).json({ error: 'Approval matrix not found' });
    }
  } catch (error) {
    console.error('Error deleting approval matrix:', error);
    res.status(500).json({ error: 'Failed to delete approval matrix' });
  }
});

// =================================
// BUSINESS CASE ROUTES
// =================================

// Get business cases with optional filters
router.get("/business-cases", async (req, res) => {
  try {
    const { status, requestedBy, currentApproverUserId, priority, dateFrom, dateTo, limit } = req.query;
    
    const filters: any = {};
    if (status) filters.status = status;
    if (requestedBy) filters.requestedBy = Number(requestedBy);
    if (currentApproverUserId) filters.currentApproverUserId = Number(currentApproverUserId);
    if (priority) filters.priority = priority;
    if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
    if (dateTo) filters.dateTo = new Date(dateTo as string);
    if (limit) filters.limit = Number(limit);
    
    const businessCases = await storage.discountApprovals.getBusinessCases(filters);
    res.json(businessCases);
  } catch (error) {
    console.error('Error fetching business cases:', error);
    res.status(500).json({ error: 'Failed to fetch business cases' });
  }
});

// Get specific business case
router.get("/business-cases/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const businessCase = await storage.discountApprovals.getBusinessCase(id);
    
    if (!businessCase) {
      return res.status(404).json({ error: 'Business case not found' });
    }
    
    res.json(businessCase);
  } catch (error) {
    console.error('Error fetching business case:', error);
    res.status(500).json({ error: 'Failed to fetch business case' });
  }
});

// Create business case
router.post("/business-cases", async (req, res) => {
  try {
    const data = insertDiscountBusinessCaseSchema.parse(req.body);
    const businessCase = await storage.discountApprovals.createBusinessCase(data);
    res.status(201).json(businessCase);
  } catch (error) {
    console.error('Error creating business case:', error);
    res.status(500).json({ error: 'Failed to create business case' });
  }
});

// Update business case
router.put("/business-cases/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = updateDiscountBusinessCaseSchema.parse(req.body);
    const businessCase = await storage.discountApprovals.updateBusinessCase(id, data);
    res.json(businessCase);
  } catch (error) {
    console.error('Error updating business case:', error);
    res.status(500).json({ error: 'Failed to update business case' });
  }
});

// Delete business case
router.delete("/business-cases/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const success = await storage.discountApprovals.deleteBusinessCase(id);
    if (success) {
      res.json({ message: 'Business case deleted successfully' });
    } else {
      res.status(404).json({ error: 'Business case not found' });
    }
  } catch (error) {
    console.error('Error deleting business case:', error);
    res.status(500).json({ error: 'Failed to delete business case' });
  }
});

// =================================
// APPROVAL WORKFLOW ROUTES
// =================================

// Get approvals for a business case
router.get("/business-cases/:id/approvals", async (req, res) => {
  try {
    const businessCaseId = Number(req.params.id);
    const approvals = await storage.discountApprovals.getApprovals(businessCaseId);
    res.json(approvals);
  } catch (error) {
    console.error('Error fetching approvals:', error);
    res.status(500).json({ error: 'Failed to fetch approvals' });
  }
});

// Submit approval decision
router.post("/business-cases/:id/approval", async (req, res) => {
  try {
    const businessCaseId = Number(req.params.id);
    
    const approvalSchema = z.object({
      approverUserId: z.number(),
      approverRole: z.string(),
      decision: z.enum(['approved', 'rejected', 'delegated']),
      comments: z.string().optional(),
      conditionalApproval: z.string().optional(),
      suggestedDiscountPercentage: z.number().optional(),
      suggestedDiscountAmount: z.number().optional(),
      delegatedToUserId: z.number().optional(),
      delegationReason: z.string().optional(),
      ipAddress: z.string().optional(),
      userAgent: z.string().optional(),
    });
    
    const data = approvalSchema.parse(req.body);
    const approval = await storage.discountApprovals.submitApprovalDecision({
      businessCaseId,
      ...data
    });
    
    res.status(201).json(approval);
  } catch (error) {
    console.error('Error submitting approval decision:', error);
    res.status(500).json({ error: 'Failed to submit approval decision' });
  }
});

// Get pending approvals for a user
router.get("/approvals/pending/user/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const pendingApprovals = await storage.discountApprovals.getPendingApprovals(userId);
    res.json(pendingApprovals);
  } catch (error) {
    console.error('Error fetching pending approvals:', error);
    res.status(500).json({ error: 'Failed to fetch pending approvals' });
  }
});

// Get overdue approvals (admin only)
router.get("/approvals/overdue", async (req, res) => {
  try {
    const overdueApprovals = await storage.discountApprovals.getOverdueApprovals();
    res.json(overdueApprovals);
  } catch (error) {
    console.error('Error fetching overdue approvals:', error);
    res.status(500).json({ error: 'Failed to fetch overdue approvals' });
  }
});

// Escalate overdue approvals (admin only)
router.post("/approvals/escalate", async (req, res) => {
  try {
    const escalatedCases = await storage.discountApprovals.escalateOverdueApprovals();
    res.json({
      message: `Escalated ${escalatedCases.length} overdue approval(s)`,
      escalatedCases
    });
  } catch (error) {
    console.error('Error escalating overdue approvals:', error);
    res.status(500).json({ error: 'Failed to escalate overdue approvals' });
  }
});

// Get user approval summary
router.get("/approvals/summary/user/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const summary = await storage.discountApprovals.getUserApprovalSummary(userId);
    res.json(summary);
  } catch (error) {
    console.error('Error fetching user approval summary:', error);
    res.status(500).json({ error: 'Failed to fetch user approval summary' });
  }
});

// =================================
// DISCOUNT USAGE LOGGING ROUTES
// =================================

// Log discount usage
router.post("/usage-log", async (req, res) => {
  try {
    const data = insertDiscountUsageLogSchema.parse(req.body);
    const log = await storage.discountManagement.logDiscountUsage(data);
    res.status(201).json(log);
  } catch (error) {
    console.error('Error logging discount usage:', error);
    res.status(500).json({ error: 'Failed to log discount usage' });
  }
});

// Get discount usage logs with optional filters
router.get("/usage-logs", async (req, res) => {
  try {
    const { quoteId, userId, dateFrom, dateTo, discountType, limit } = req.query;
    
    const filters: any = {};
    if (quoteId) filters.quoteId = Number(quoteId);
    if (userId) filters.userId = Number(userId);
    if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
    if (dateTo) filters.dateTo = new Date(dateTo as string);
    if (discountType) filters.discountType = discountType;
    if (limit) filters.limit = Number(limit);
    
    const logs = await storage.discountManagement.getDiscountUsageLogs(filters);
    res.json(logs);
  } catch (error) {
    console.error('Error fetching discount usage logs:', error);
    res.status(500).json({ error: 'Failed to fetch discount usage logs' });
  }
});

// =================================
// REPORTING AND ANALYTICS ROUTES
// =================================

// Get approval statistics
router.get("/analytics/approval-statistics", async (req, res) => {
  try {
    const { dateFrom, dateTo, userId, status } = req.query;
    
    const filters: any = {};
    if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
    if (dateTo) filters.dateTo = new Date(dateTo as string);
    if (userId) filters.userId = Number(userId);
    if (status) filters.status = status;
    
    const statistics = await storage.discountApprovals.getApprovalStatistics(filters);
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching approval statistics:', error);
    res.status(500).json({ error: 'Failed to fetch approval statistics' });
  }
});

// Get default role permissions (for setup/configuration)
router.get("/permissions/default-roles", async (req, res) => {
  try {
    const permissions = await storage.discountManagement.getDefaultRolePermissions();
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching default role permissions:', error);
    res.status(500).json({ error: 'Failed to fetch default role permissions' });
  }
});

export default router;