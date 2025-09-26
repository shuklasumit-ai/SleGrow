import { Router } from 'express';
import { DiscountApprovalStorage } from '../storage/storage-discount-approvals';
import { z } from 'zod';

const router = Router();
const approvalStorage = new DiscountApprovalStorage();

// Validation schemas
const dateRangeSchema = z.object({
  range: z.enum(['7d', '30d', '90d', '1y']).optional().default('30d'),
  startDate: z.string().optional(),
  endDate: z.string().optional()
});

// Helper function to get date range based on period
const getDateRange = (range: string) => {
  const now = new Date();
  let startDate: Date;

  switch (range) {
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case '1y':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  return { startDate: startDate.toISOString(), endDate: now.toISOString() };
};

// Get discount usage statistics
router.get('/usage-stats', async (req, res) => {
  try {
    const validation = dateRangeSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid query parameters',
        details: validation.error.errors
      });
    }

    const { range } = validation.data;
    const { startDate, endDate } = getDateRange(range);

    // Mock data for demonstration - in real implementation, these would be database queries
    const usageStats = {
      totalRequestsLast30Days: 45,
      totalApprovedAmount: 125000,
      averageDiscountPercentage: 12.5,
      approvalRate: 0.82,
      topRequesters: [
        {
          userId: 1,
          userName: 'John Smith',
          requestCount: 8,
          totalDiscountAmount: 25000
        },
        {
          userId: 2,
          userName: 'Sarah Johnson',
          requestCount: 6,
          totalDiscountAmount: 18500
        },
        {
          userId: 3,
          userName: 'Mike Wilson',
          requestCount: 5,
          totalDiscountAmount: 15200
        },
        {
          userId: 4,
          userName: 'Emily Davis',
          requestCount: 4,
          totalDiscountAmount: 12800
        },
        {
          userId: 5,
          userName: 'David Brown',
          requestCount: 3,
          totalDiscountAmount: 9500
        }
      ],
      monthlyTrends: [
        {
          month: 'January 2025',
          requests: 32,
          approved: 26,
          totalAmount: 85000
        },
        {
          month: 'February 2025',
          requests: 28,
          approved: 24,
          totalAmount: 72000
        },
        {
          month: 'March 2025',
          requests: 45,
          approved: 37,
          totalAmount: 125000
        }
      ],
      complianceMetrics: {
        withinPolicy: 85,
        requiresApproval: 12,
        escalated: 3
      }
    };

    res.json(usageStats);
  } catch (error) {
    console.error('Error fetching usage stats:', error);
    res.status(500).json({ error: 'Failed to fetch usage statistics' });
  }
});

// Get approval rate analytics
router.get('/approval-analytics', async (req, res) => {
  try {
    const validation = dateRangeSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid query parameters',
        details: validation.error.errors
      });
    }

    const { range } = validation.data;
    const { startDate, endDate } = getDateRange(range);

    // Mock data for demonstration - in real implementation, these would be database queries
    const approvalAnalytics = {
      byRole: [
        {
          role: 'Sales Person',
          totalRequests: 25,
          approvedCount: 18,
          rejectedCount: 4,
          pendingCount: 3,
          averageApprovalTime: 24.5
        },
        {
          role: 'Sales Manager',
          totalRequests: 15,
          approvedCount: 13,
          rejectedCount: 1,
          pendingCount: 1,
          averageApprovalTime: 18.2
        },
        {
          role: 'Executive Member',
          totalRequests: 5,
          approvedCount: 5,
          rejectedCount: 0,
          pendingCount: 0,
          averageApprovalTime: 12.1
        }
      ],
      byAmount: [
        {
          range: '0-5%',
          totalRequests: 120,
          approvalRate: 0.95,
          averageTime: 8.5
        },
        {
          range: '5-15%',
          totalRequests: 85,
          approvalRate: 0.82,
          averageTime: 24.2
        },
        {
          range: '15-25%',
          totalRequests: 32,
          approvalRate: 0.65,
          averageTime: 48.7
        },
        {
          range: '25%+',
          totalRequests: 12,
          approvalRate: 0.45,
          averageTime: 72.3
        }
      ],
      overdueApprovals: [
        {
          id: 1,
          requestedByName: 'John Smith',
          requestedDiscountPercentage: '18',
          daysPending: 5,
          businessJustification: 'Strategic client with potential for large-scale expansion requiring competitive pricing to secure the deal.'
        },
        {
          id: 2,
          requestedByName: 'Sarah Johnson',
          requestedDiscountPercentage: '22',
          daysPending: 3,
          businessJustification: 'Competing against a major rival with aggressive pricing. Client ready to sign with appropriate discount.'
        }
      ]
    };

    res.json(approvalAnalytics);
  } catch (error) {
    console.error('Error fetching approval analytics:', error);
    res.status(500).json({ error: 'Failed to fetch approval analytics' });
  }
});

// Get compliance monitoring data
router.get('/compliance-monitoring', async (req, res) => {
  try {
    const validation = dateRangeSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid query parameters',
        details: validation.error.errors
      });
    }

    const { range } = validation.data;
    const { startDate, endDate } = getDateRange(range);

    // Mock data for demonstration - in real implementation, these would be database queries
    const complianceData = {
      policyViolations: [
        {
          id: 1,
          userId: 2,
          userName: 'Sarah Johnson',
          violationType: 'Exceeded role limit',
          discountRequested: 25,
          roleLimit: 15,
          timestamp: new Date().toISOString(),
          status: 'escalated'
        }
      ],
      auditTrail: [
        {
          id: 1,
          action: 'Discount Applied',
          userId: 1,
          userName: 'John Smith',
          details: 'Applied 12% discount to Quote #1234',
          timestamp: new Date().toISOString()
        },
        {
          id: 2,
          action: 'Business Case Approved',
          userId: 3,
          userName: 'Mike Wilson',
          details: 'Approved 18% discount for strategic client',
          timestamp: new Date().toISOString()
        }
      ],
      riskMetrics: {
        highRiskQuotes: 3,
        averageDiscountTrend: '+2.3%',
        complianceScore: 92.5
      }
    };

    res.json(complianceData);
  } catch (error) {
    console.error('Error fetching compliance data:', error);
    res.status(500).json({ error: 'Failed to fetch compliance monitoring data' });
  }
});

// Export report data
router.get('/export/:reportType', async (req, res) => {
  try {
    const { reportType } = req.params;
    const validation = dateRangeSchema.safeParse(req.query);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid query parameters',
        details: validation.error.errors
      });
    }

    const { range } = validation.data;
    const { startDate, endDate } = getDateRange(range);

    // In a real implementation, this would generate actual CSV/Excel files
    const exportData = {
      reportType,
      dateRange: range,
      startDate,
      endDate,
      generatedAt: new Date().toISOString(),
      format: 'CSV',
      downloadUrl: `/api/discount-management/reports/download/${reportType}-${range}-${Date.now()}.csv`
    };

    res.json(exportData);
  } catch (error) {
    console.error('Error exporting report:', error);
    res.status(500).json({ error: 'Failed to export report' });
  }
});

// Get escalation rules
router.get('/escalation-rules', async (req, res) => {
  try {
    // Mock escalation rules - in real implementation, these would be from database
    const escalationRules = [
      {
        id: 1,
        name: 'High Value Discount Escalation',
        trigger: 'discount_amount_threshold',
        threshold: 10000,
        escalationHours: 24,
        escalateTo: 'senior_management',
        isActive: true
      },
      {
        id: 2,
        name: 'Overdue Approval Escalation',
        trigger: 'approval_time_overdue',
        threshold: 48,
        escalationHours: 0,
        escalateTo: 'department_head',
        isActive: true
      }
    ];

    res.json(escalationRules);
  } catch (error) {
    console.error('Error fetching escalation rules:', error);
    res.status(500).json({ error: 'Failed to fetch escalation rules' });
  }
});

// Create escalation rule
router.post('/escalation-rules', async (req, res) => {
  try {
    // In a real implementation, this would validate and save to database
    const newRule = {
      id: Date.now(),
      ...req.body,
      createdAt: new Date().toISOString(),
      isActive: true
    };

    res.status(201).json(newRule);
  } catch (error) {
    console.error('Error creating escalation rule:', error);
    res.status(500).json({ error: 'Failed to create escalation rule' });
  }
});

// Update escalation rule
router.put('/escalation-rules/:ruleId', async (req, res) => {
  try {
    const ruleId = parseInt(req.params.ruleId);
    
    // In a real implementation, this would update the database
    const updatedRule = {
      id: ruleId,
      ...req.body,
      updatedAt: new Date().toISOString()
    };

    res.json(updatedRule);
  } catch (error) {
    console.error('Error updating escalation rule:', error);
    res.status(500).json({ error: 'Failed to update escalation rule' });
  }
});

// Delete escalation rule
router.delete('/escalation-rules/:ruleId', async (req, res) => {
  try {
    const ruleId = parseInt(req.params.ruleId);
    
    // In a real implementation, this would delete from database
    res.json({ success: true, message: 'Escalation rule deleted successfully' });
  } catch (error) {
    console.error('Error deleting escalation rule:', error);
    res.status(500).json({ error: 'Failed to delete escalation rule' });
  }
});

export default router;