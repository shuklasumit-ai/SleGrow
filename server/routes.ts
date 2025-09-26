import type { Express } from "express";
import { createServer, type Server } from "http";
import path from "path";
import { storage } from "./storage/index";
import { z } from "zod";
import * as bcrypt from "bcrypt";
import { 
  insertLeadFormSchema, 
  insertLeadSchema, 
  insertUserSchema, 
  insertDomainSchema, 
  insertEmailProviderSchema, 
  insertEmailAccountSchema, 
  insertAuditLogSchema,
  createUserByAdminSchema,
  updateUserProfileSchema,
  acceptInvitationSchema,
  insertDepartmentSchema,
  insertTeamSchema,
  insertTeamMembershipSchema,
  insertAccountSchema,
  updateAccountSchema,
  insertContactSchema,
  insertOpportunitySchema,
  insertAccountActivitySchema,
  insertProductTypeSchema,
  updateProductTypeSchema,
  insertProductSchema,
  updateProductSchema,
  insertCurrencySchema,
  updateCurrencySchema,
  insertAccountTypeSchema,
  updateAccountTypeSchema,
  insertAccountStageSchema,
  updateAccountStageSchema,
  insertIndustrySchema,
  updateIndustrySchema,
  type CreateUserByAdmin,
  type UpdateUserProfile,
  type AcceptInvitation,
  type InsertDepartment,
  type InsertTeam,
  type InsertTeamMembership,
  type InsertAccount,
  type UpdateAccount,
  type InsertContact,
  type InsertOpportunity,
  type InsertAccountActivity,
  type InsertProductType,
  type UpdateProductType,
  type InsertProduct,
  type UpdateProduct,
  type InsertCurrency,
  type UpdateCurrency
} from "../shared/schema.js";
import { CurrencyConverter } from "./utils/currency-converter.js";
import { EMAIL_PROVIDER_CONFIGS, testEmailConfiguration } from "./utils/emailSender";
import documentManagementRoutes from "./routes/document-management-routes";
import cloudStorageTestingRoutes from "./routes/cloud-storage-testing-routes";
import leadProgressionRoutes from "./routes/lead-progression-routes.js";
import leadAssignmentRoutes from "./routes/lead-assignment-routes";
import { leadAssignmentHistoryRouter } from "./routes/lead-assignment-history-routes";
import manualProgressionRoutes from "./routes/manual-progression-routes";

import { verifyDomain, extractDomainFromEmail, checkDomainExists } from "./utils/domainVerification";
import { emailService } from "./utils/emailService";
import { generateInvitationToken, createInvitationUrl, calculateExpirationDate } from "./utils/invitations";
import { leadFormsRoutes } from "./routes/lead-forms-routes";
import { globalListsRoutes } from "./routes/global-lists-routes";
import { activityTypesRoutes } from "./routes/activity-types-routes";
import activityTemplatesRoutes from "./routes/activity-templates-routes";
import leadStagesRoutes from "./routes/lead-stages-routes";
import inboxRouter from "./routes/inbox-routes";
import emailSyncRouter from "./routes/email-sync-routes";
import emailWhitelistRouter from "./routes/email-whitelist-routes";
import dynamicOptionsRoutes from "./routes/dynamic-options-routes";
import notificationRoutes from "./routes/notification-routes";
import messagingRoutes from "./routes/messaging-routes";
import discountManagementRoutes from "./routes/discount-management-routes";
import discountApprovalRoutes from "./routes/discount-approval-routes";
import discountReportingRoutes from "./routes/discount-reporting-routes";
import discountBulkApprovalRoutes from "./routes/discount-bulk-approval-routes";
import approvalRoutes from "./routes/approval-routes";
import { ObjectStorageService } from "./objectStorage.js";
import emailTemplatesRouter from "./routes/email-templates-routes";
import { advancedFindRoutes } from "./routes/advanced-find.js";
import accountOwnerRoutes from "./routes/account-owner-routes";
import quoteRoutes from "./routes/quote-routes";
import pdfGenerationRoutes from "./routes/pdf-generation";
import followupTaskRoutes from "./routes/followup-task-routes";
import reportsRoutes from "./routes/reports";
import { analyticsRoutes } from "./routes/analytics-routes";
import growaiRoutes from "./routes/growai-routes";
import dashboardRoutes from "./routes/dashboard";
import rbacRoutes from "./routes/rbac-routes";
import { reportPermissionsRoutes } from "./routes/report-permissions-routes";
import { db } from "./db";
import { manualProgressionLeadTracking, leadCustomActivities } from "@shared/schema";
import { eq, and } from "drizzle-orm";

// Helper function to automatically assign lead based on rules
async function assignLeadAutomatically(leadData: any): Promise<number | null> {
  try {
    const rules = await storage.leadAssignment.getAssignmentRules();
    
    for (const rule of rules) {
      if (!rule.isActive) continue;
      
      const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];
      let allConditionsMet = true;
      
      for (const condition of conditions) {
        const leadValue = leadData[condition.fieldName];
        let conditionMet = false;
        
        switch (condition.operator) {
          case 'equals':
            conditionMet = leadValue === condition.value;
            break;
          case 'not_equals':
            conditionMet = leadValue !== condition.value;
            break;
          case 'contains':
            conditionMet = leadValue && leadValue.toString().toLowerCase().includes(condition.value.toLowerCase());
            break;
          case 'not_contains':
            conditionMet = !leadValue || !leadValue.toString().toLowerCase().includes(condition.value.toLowerCase());
            break;
          case 'starts_with':
            conditionMet = leadValue && leadValue.toString().toLowerCase().startsWith(condition.value.toLowerCase());
            break;
          case 'ends_with':
            conditionMet = leadValue && leadValue.toString().toLowerCase().endsWith(condition.value.toLowerCase());
            break;
          case 'is_empty':
            conditionMet = !leadValue || leadValue === '';
            break;
          case 'is_not_empty':
            conditionMet = leadValue && leadValue !== '';
            break;
        }
        
        if (!conditionMet) {
          allConditionsMet = false;
          break;
        }
      }
      
      if (allConditionsMet) {
        return rule.assignToUserId;
      }
    }
    
    return null; // No matching rule found
  } catch (error) {
    console.error('Error in automatic lead assignment:', error);
    return null;
  }
}

// Utility function to calculate points from action execution data
async function calculateActivityPoints(actionExecutionData: any, templateId: number | null): Promise<number> {
  console.log('calculateActivityPoints: CALLED with', {actionExecutionData, templateId});
  
  if (!actionExecutionData || !templateId) {
    console.log('calculateActivityPoints: Missing data - actionExecutionData:', !!actionExecutionData, 'templateId:', templateId);
    return 0;
  }
  
  try {
    // Get the full template with actions
    const template = await storage.activityTemplates.getTemplateWithActions(templateId);
    console.log('calculateActivityPoints: Template retrieved:', !!template, 'has actions:', !!template?.actions, 'template:', JSON.stringify(template, null, 2));
    
    if (!template || !template.actions) return 0;
    
    const { completedActionIds = [] } = actionExecutionData;
    const actions = template.actions || [];
    
    console.log('calculateActivityPoints: Completed action IDs:', completedActionIds);
    console.log('calculateActivityPoints: Available actions:', actions.map((a: any) => ({id: a.id, name: a.name, type: a.actionType, points: a.points})));
    
    let processPoints = 0;
    let maxOutcomePoints = 0;
    
    completedActionIds.forEach((actionId: number) => {
      const action = actions.find((a: any) => a.id === actionId);
      console.log('calculateActivityPoints: Processing action ID', actionId, 'found action:', !!action, action ? {name: action.name, type: action.actionType, points: action.points} : 'not found');
      
      if (!action) return;
      
      if (action.actionType === 'process') {
        processPoints += action.points || 0;
      } else if (action.actionType === 'outcome') {
        maxOutcomePoints = Math.max(maxOutcomePoints, action.points || 0);
      }
    });
    
    const totalPoints = processPoints + maxOutcomePoints;
    console.log('calculateActivityPoints: Final calculation - process:', processPoints, 'maxOutcome:', maxOutcomePoints, 'total:', totalPoints);
    
    return totalPoints;
  } catch (error) {
    console.error('Error calculating activity points:', error);
    return 0;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Check if initial setup is needed
  app.get('/auth/setup-status', async (req, res) => {
    try {
      const userCount = await storage.getUserCount();
      res.json({
        success: true,
        needsSetup: userCount === 0
      });
    } catch (error) {
      console.error('Error checking setup status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to check setup status'
      });
    }
  });

  // Create super admin user
  app.post('/auth/create-superadmin', async (req, res) => {
    try {
      const userCount = await storage.getUserCount();
      
      if (userCount > 0) {
        return res.status(400).json({
          success: false,
          message: 'System already has users. Super admin creation is not allowed.'
        });
      }

      const superAdminData = {
        username: 'superadmin',
        password: 'superadmin123', // In production, this should be hashed
        role: 'admin'
      };

      const user = await storage.createUser(superAdminData);
      
      // Create a simple JWT-like token
      const token = Buffer.from(JSON.stringify({
        id: user.id,
        username: user.username,
        role: user.role,
        exp: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
      })).toString('base64');

      res.json({
        success: true,
        message: 'Super admin created successfully',
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      });
    } catch (error) {
      console.error('Error creating super admin:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create super admin'
      });
    }
  });

  // Database authentication login - supports both username and email
  app.post('/auth/login', async (req, res) => {
    const { username, email, password } = req.body;
    const identifier = username || email;
    
    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/email and password are required'
      });
    }
    
    try {
      // Find user by username or email
      const user = await storage.findUserByCredentials(identifier);
      
      if (!user || !user.password) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }
      
      // Verify password using bcrypt
      const isValidPassword = await bcrypt.compare(password, user.password);
      
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Create a simple JWT-like token
      const token = Buffer.from(JSON.stringify({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        exp: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
      })).toString('base64');
      
      res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed'
      });
    }
  });

  app.post('/auth/SendOtp', async (req, res) => {
    const { email } = req.body;
    // Demo OTP endpoint
    res.json({
      success: true,
      message: 'OTP sent to your email (Demo: use 123456)'
    });
  });

  app.post('/auth/resetpassword', async (req, res) => {
    const { email, otp, password } = req.body;
    // Demo password reset
    if (otp === '123456') {
      res.json({
        success: true,
        message: 'Password reset successful'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }
  });

  // ======== USER MANAGEMENT API ========
  
  // Get all users (admin only)
  app.get('/api/users', async (req, res) => {
    try {
      const users = await storage.getUsersWithDetails();
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  });

  // Get single user
  app.get('/api/users/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  // Create user by admin (with invitation)
  app.post('/api/users', async (req, res) => {
    try {
      const validatedData = createUserByAdminSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(409).json({ error: 'User with this email already exists' });
      }

      // Generate invitation token
      const invitationToken = generateInvitationToken();
      const expiresAt = calculateExpirationDate();
      const invitationUrl = createInvitationUrl(invitationToken);

      // Create invitation record
      const invitation = await storage.inviteUser({
        email: validatedData.email,
        role: validatedData.role,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        departmentId: validatedData.departmentId,
        managerId: validatedData.managerId,
        invitationToken,
        status: 'pending',
        expiresAt,
        invitedBy: 1, // TODO: Get from auth context
      });

      // Send invitation email using working email system
      let emailSent = false;
      try {
        // Get default email account and provider for invitations
        const invitationAccounts = await storage.getEmailAccounts();
        const invitationProviders = await storage.getEmailProviders();
        
        const defaultInvitationAccount = invitationAccounts.find(a => a.isActive && a.isDefault) || 
                                       invitationAccounts.find(a => a.isActive);
        
        if (defaultInvitationAccount) {
          const invitationProvider = invitationProviders.find(p => p.id === defaultInvitationAccount.providerId);
          
          if (invitationProvider) {
            // Get account with full credentials for sending
            const invitationAccountForSending = await storage.getEmailAccountForSending(defaultInvitationAccount.id);
            
            if (invitationAccountForSending) {
              // Create invitation email content
              const invitationEmailContent = {
                from: invitationAccountForSending.email,
                to: validatedData.email,
                subject: 'Invitation to Join LeadNexus CRM',
                html: `
                  <!DOCTYPE html>
                  <html>
                    <head>
                      <meta charset="utf-8">
                      <title>Invitation to Join LeadNexus CRM</title>
                      <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { background: #059669; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
                        .content { padding: 30px 20px; background: #f9fafb; }
                        .button { 
                          display: inline-block; 
                          background: #059669; 
                          color: white; 
                          padding: 12px 24px; 
                          text-decoration: none; 
                          border-radius: 5px; 
                          margin: 20px 0;
                        }
                        .footer { padding: 20px; text-align: center; font-size: 14px; color: #6b7280; background: #f3f4f6; border-radius: 0 0 8px 8px; }
                      </style>
                    </head>
                    <body>
                      <div class="container">
                        <div class="header">
                          <h1>🎉 You're Invited!</h1>
                          <p>Join LeadNexus CRM</p>
                        </div>
                        <div class="content">
                          <h2>Hello ${validatedData.firstName} ${validatedData.lastName},</h2>
                          <p>You have been invited to join our LeadNexus CRM system as a <strong>${validatedData.role.replace('_', ' ')}</strong>.</p>
                          
                          <p>To complete your registration, please click the link below:</p>
                          
                          <a href="${invitationUrl}" class="button">Accept Invitation</a>
                          
                          <p><strong>What's next:</strong></p>
                          <ol>
                            <li>Click the invitation link above</li>
                            <li>Complete your profile setup</li>
                            <li>Set up your password</li>
                            <li>Wait for admin approval</li>
                            <li>Start using the system!</li>
                          </ol>
                          
                          <p><em>This invitation expires in 7 days.</em></p>
                          
                          <p>If you have any questions, please contact your system administrator.</p>
                        </div>
                        <div class="footer">
                          <p>© 2025 LeadNexus CRM. All rights reserved.</p>
                        </div>
                      </div>
                    </body>
                  </html>
                `,
                text: `
You're Invited to Join LeadNexus CRM!

Hello ${validatedData.firstName} ${validatedData.lastName},

You have been invited to join our LeadNexus CRM system as a ${validatedData.role.replace('_', ' ')}.

To complete your registration, please visit: ${invitationUrl}

What's next:
1. Click the invitation link
2. Complete your profile
3. Set up your password  
4. Wait for admin approval
5. Start using the system!

This invitation expires in 7 days.

© 2025 LeadNexus CRM
                `
              };
              
              // Send invitation email using working email sender
              const { sendEmail } = await import('./utils/emailSender');
              const emailResult = await sendEmail(invitationAccountForSending, invitationProvider, invitationEmailContent);
              emailSent = emailResult.success;
            }
          }
        }
        
        if (!emailSent) {
          console.warn('Failed to send invitation email, but invitation was created');
        }
      } catch (emailError) {
        console.error('Error sending invitation email:', emailError);
      }

      if (!emailSent) {
        console.warn('Failed to send invitation email, but invitation was created');
      }

      res.status(201).json({
        success: true,
        message: 'User invitation sent successfully',
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          status: invitation.status,
          expiresAt: invitation.expiresAt,
          emailSent
        }
      });
    } catch (error) {
      console.error('Error creating user invitation:', error);
      res.status(400).json({ error: 'Invalid user data', details: error });
    }
  });

  // Update user
  app.put('/api/users/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;
      
      // Remove sensitive fields that shouldn't be updated via this endpoint
      delete updateData.password;
      delete updateData.id;
      delete updateData.createdAt;
      delete updateData.invitationToken;

      const user = await storage.updateUser(id, updateData);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(400).json({ error: 'Invalid user data', details: error });
    }
  });

  // Approve user (admin only)
  app.post('/api/users/:id/approve', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const adminId = 1; // TODO: Get from auth context

      const user = await storage.approveUser(userId, adminId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Send approval notification email
      if (user.email && user.firstName && user.lastName) {
        await emailService.sendApprovalNotification(
          user.email,
          user.firstName,
          user.lastName
        );
      }

      const { password, ...userWithoutPassword } = user;
      res.json({
        success: true,
        message: 'User approved successfully',
        user: userWithoutPassword
      });
    } catch (error) {
      console.error('Error approving user:', error);
      res.status(500).json({ error: 'Failed to approve user' });
    }
  });

  // Deactivate user
  app.post('/api/users/:id/deactivate', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const success = await storage.deactivateUser(userId);
      if (!success) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        success: true,
        message: 'User deactivated successfully'
      });
    } catch (error) {
      console.error('Error deactivating user:', error);
      res.status(500).json({ error: 'Failed to deactivate user' });
    }
  });

  // Activate user
  app.post('/api/users/:id/activate', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const success = await storage.activateUser(userId);
      if (!success) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        success: true,
        message: 'User activated successfully'
      });
    } catch (error) {
      console.error('Error activating user:', error);
      res.status(500).json({ error: 'Failed to activate user' });
    }
  });

  // Delete user
  app.delete('/api/users/:id', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const deleted = await storage.deleteUser(userId);
      if (!deleted) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ error: 'Failed to delete user' });
    }
  });

  // Reset user password (admin only)
  app.post('/api/users/:id/reset-password', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { newPassword } = req.body;

      if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long' });
      }

      const success = await storage.resetUserPassword(userId, newPassword);
      if (!success) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    } catch (error) {
      console.error('Error resetting password:', error);
      res.status(500).json({ error: 'Failed to reset password' });
    }
  });

  // ======== USER INVITATIONS API ========

  // Get all invitations (with automatic cleanup)
  app.get('/api/invitations', async (req, res) => {
    try {
      // Automatically cleanup old expired invitations
      await storage.cleanupExpiredInvitations();
      
      const invitations = await storage.getUserInvitations();
      res.json(invitations);
    } catch (error) {
      console.error('Error fetching invitations:', error);
      res.status(500).json({ error: 'Failed to fetch invitations' });
    }
  });

  // Accept invitation (public endpoint)
  app.get('/api/invitations/:token', async (req, res) => {
    try {
      const token = req.params.token;
      const invitation = await storage.getUserInvitation(token);
      
      if (!invitation) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      if (invitation.status !== 'pending') {
        return res.status(400).json({ error: 'Invitation already processed' });
      }

      if (invitation.expiresAt < new Date()) {
        return res.status(400).json({ 
          error: 'Invite Expired!!',
          message: 'This invitation link has expired. Please contact your administrator for a new invitation.'
        });
      }

      res.json({
        success: true,
        invitation: {
          email: invitation.email,
          role: invitation.role,
          firstName: invitation.firstName,
          lastName: invitation.lastName,
          departmentId: invitation.departmentId,
          expiresAt: invitation.expiresAt
        }
      });
    } catch (error) {
      console.error('Error fetching invitation:', error);
      res.status(500).json({ error: 'Failed to fetch invitation' });
    }
  });

  // Complete invitation with profile setup
  app.post('/api/invitations/:token/accept', async (req, res) => {
    try {
      const token = req.params.token;
      // Use dedicated schema for invitation acceptance (no password confirmation validation)
      const profileData = acceptInvitationSchema.parse(req.body);

      const result = await storage.acceptInvitation(token, profileData);
      if (!result) {
        return res.status(400).json({ error: 'Invalid or expired invitation' });
      }

      const { password, ...userWithoutPassword } = result.user;
      res.status(201).json({
        success: true,
        message: 'Profile created successfully. Please wait for admin approval.',
        user: userWithoutPassword
      });
    } catch (error) {
      console.error('Error accepting invitation:', error);
      res.status(400).json({ error: 'Invalid profile data', details: error });
    }
  });

  // Resend invitation
  app.post('/api/invitations/:id/resend', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Get existing invitation
      const invitation = await storage.getInvitation(id);
      if (!invitation) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      if (invitation.status !== 'pending' && invitation.status !== 'expired') {
        return res.status(400).json({ error: 'Can only resend pending or expired invitations' });
      }

      // Generate new token and update expiration (3 days from now)
      const invitationToken = generateInvitationToken();
      const expiresAt = calculateExpirationDate(3);
      const invitationUrl = createInvitationUrl(invitationToken);

      // Update invitation with new token and expiration
      const updatedInvitation = await storage.resendInvitation(id, invitationToken, expiresAt);
      if (!updatedInvitation) {
        return res.status(404).json({ error: 'Failed to update invitation' });
      }

      // Send invitation email
      let emailSent = false;
      try {
        const emailResult = await storage.sendInvitationEmail(
          invitation.email,
          invitation.firstName || 'User',
          invitation.role,
          invitationUrl
        );
        emailSent = emailResult.success;
        
        if (!emailSent) {
          console.warn('Failed to send invitation email:', emailResult.messageId);
        }
      } catch (emailError) {
        console.error('Error sending invitation email:', emailError);
      }

      res.json({
        success: true,
        message: 'Invitation resent successfully',
        invitation: {
          id: updatedInvitation.id,
          email: updatedInvitation.email,
          role: updatedInvitation.role,
          status: updatedInvitation.status,
          expiresAt: updatedInvitation.expiresAt,
          emailSent
        }
      });
    } catch (error) {
      console.error('Error resending invitation:', error);
      res.status(500).json({ error: 'Failed to resend invitation' });
    }
  });

  // Cancel invitation (removes from system)
  app.delete('/api/invitations/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.cancelInvitation(id);
      if (!success) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      res.json({
        success: true,
        message: 'Invitation cancelled and removed successfully'
      });
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      res.status(500).json({ error: 'Failed to cancel invitation' });
    }
  });

  // Cleanup expired invitations endpoint
  app.post('/api/invitations/cleanup', async (req, res) => {
    try {
      const cleanedCount = await storage.cleanupExpiredInvitations();
      res.json({
        success: true,
        message: `Cleaned up ${cleanedCount} expired invitations`,
        cleanedCount
      });
    } catch (error) {
      console.error('Error cleaning up invitations:', error);
      res.status(500).json({ error: 'Failed to cleanup invitations' });
    }
  });

  // ======== GENERAL EMAIL API ========

  // Send email using default account
  app.post('/api/email/send', async (req, res) => {
    try {
      const { to, subject, body, html } = req.body;
      
      if (!to || !subject || (!body && !html)) {
        return res.status(400).json({ 
          error: 'Missing required fields: to, subject, and body or html' 
        });
      }

      // Get default email account
      const accounts = await storage.getEmailAccounts();
      const defaultAccount = accounts.find(a => a.isActive && a.isDefault) || accounts.find(a => a.isActive);
      
      if (!defaultAccount) {
        return res.status(400).json({ 
          error: 'No active email account configured. Please set up an email account first.' 
        });
      }

      // Get provider
      const provider = await storage.getEmailProvider(defaultAccount.providerId!);
      if (!provider) {
        return res.status(400).json({ 
          error: 'Email provider not found' 
        });
      }

      // Prepare email content
      const emailContent = {
        from: defaultAccount.email,
        to: to,
        subject: subject,
        text: body,
        html: html || body
      };

      // Get default email account and provider for sending
      const emailAccounts = await storage.getEmailAccounts();
      const emailProviders = await storage.getEmailProviders();
      
      // Find active default account or first active account
      const defaultEmailAccount = emailAccounts.find(a => a.isActive && a.isDefault) || 
                                 emailAccounts.find(a => a.isActive);
      
      if (!defaultEmailAccount) {
        return res.status(400).json({ error: 'No active email account configured' });
      }
      
      const emailProvider = emailProviders.find(p => p.id === defaultEmailAccount.providerId);
      if (!emailProvider) {
        return res.status(400).json({ error: 'Email provider not found' });
      }
      
      // Get account with full credentials for sending
      const emailAccountForSending = await storage.getEmailAccountForSending(defaultEmailAccount.id);
      if (!emailAccountForSending) {
        return res.status(400).json({ error: 'Failed to retrieve email account credentials' });
      }
      
      // Use the working email sender from test functionality
      const { sendEmail } = await import('./utils/emailSender');
      const result = await sendEmail(emailAccountForSending, emailProvider, emailContent);
      
      if (result.success) {
        res.json({ 
          success: true, 
          message: 'Email sent successfully',
          messageId: result.messageId,
          from: emailAccountForSending.email,
          provider: emailProvider.name
        });
      } else {
        res.status(500).json({ 
          error: 'Failed to send email',
          details: result.error
        });
      }
      
    } catch (error) {
      console.error('Error sending email:', error);
      res.status(500).json({ error: 'Failed to send email' });
    }
  });

  // ======== DEPARTMENTS API ========

  // Get all departments
  app.get('/api/departments', async (req, res) => {
    try {
      const departments = await storage.getDepartments();
      res.json(departments);
    } catch (error) {
      console.error('Error fetching departments:', error);
      res.status(500).json({ error: 'Failed to fetch departments' });
    }
  });

  // Create department
  app.post('/api/departments', async (req, res) => {
    try {
      const validatedData = insertDepartmentSchema.parse(req.body);
      const department = await storage.createDepartment({
        ...validatedData,
        createdBy: 1 // TODO: Get from auth context
      });
      res.status(201).json(department);
    } catch (error) {
      console.error('Error creating department:', error);
      res.status(400).json({ error: 'Invalid department data', details: error });
    }
  });

  // Update department
  app.put('/api/departments/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertDepartmentSchema.partial().parse(req.body);
      const department = await storage.updateDepartment(id, validatedData);
      if (!department) {
        return res.status(404).json({ error: 'Department not found' });
      }
      res.json(department);
    } catch (error) {
      console.error('Error updating department:', error);
      res.status(400).json({ error: 'Invalid department data', details: error });
    }
  });

  // Delete department (soft delete)
  app.delete('/api/departments/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteDepartment(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Department not found' });
      }
      res.json({
        success: true,
        message: 'Department deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting department:', error);
      res.status(500).json({ error: 'Failed to delete department' });
    }
  });

  // Lead Forms API
  // ======== LEAD FORMS MANAGEMENT API ========
  
  // Get all custom lead forms
  app.get('/api/lead-forms', async (req, res) => {
    try {
      const leadForms = await storage.getLeadForms();
      res.json(leadForms);
    } catch (error) {
      console.error('Error fetching lead forms:', error);
      res.status(500).json({ error: 'Failed to fetch lead forms' });
    }
  });

  // Get lead forms by industry
  app.get('/api/lead-forms/by-industry/:industry', leadFormsRoutes.getLeadFormsByIndustry);
  app.get('/api/lead-forms/:formId/structure', leadFormsRoutes.getFormStructure);

  // Get single lead form
  app.get('/api/lead-forms/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const leadForm = await storage.getLeadForm(id);
      
      if (!leadForm) {
        return res.status(404).json({ error: 'Lead form not found' });
      }
      
      res.json(leadForm);
    } catch (error) {
      console.error('Error fetching lead form:', error);
      res.status(500).json({ error: 'Failed to fetch lead form' });
    }
  });

  // Get lead form by slug (for public access)
  app.get('/api/lead-forms/slug/:slug', async (req, res) => {
    try {
      const { slug } = req.params;
      const leadForm = await storage.getLeadFormBySlug(slug);
      
      if (!leadForm) {
        return res.status(404).json({ error: 'Lead form not found' });
      }
      
      // Get complete form structure for rendering
      const completeForm = await storage.getFormWithCompleteStructure(leadForm.id);
      res.json(completeForm);
    } catch (error) {
      console.error('Error fetching lead form by slug:', error);
      res.status(500).json({ error: 'Failed to fetch lead form' });
    }
  });

  // Get lead form preview data (for form builder preview)
  app.get('/api/lead-forms/:id/preview', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid form ID' });
      }
      
      const leadForm = await storage.getLeadForm(id);
      
      if (!leadForm) {
        return res.status(404).json({ error: 'Lead form not found' });
      }
      
      // Get complete form structure for preview including sections and fields
      const completeForm = await storage.getFormWithCompleteStructure(id);
      res.json(completeForm);
    } catch (error) {
      console.error('Error fetching lead form preview:', error);
      res.status(500).json({ error: 'Failed to fetch lead form preview' });
    }
  });

  // Create new lead form
  app.post('/api/lead-forms', async (req, res) => {
    try {
      // Basic validation without strict schema for now
      const { name, slug, description, displayRules, isPublic, submitButtonText, successMessage } = req.body;
      
      if (!name || !slug) {
        return res.status(400).json({ error: 'Name and slug are required' });
      }
      
      // Check if slug is unique
      const existingForm = await storage.getLeadFormBySlug(slug);
      if (existingForm) {
        return res.status(409).json({ error: 'A form with this URL slug already exists' });
      }
      
      const formData = {
        name,
        slug,
        description,
        displayRules,
        isPublic: isPublic || false,
        submitButtonText: submitButtonText || 'Submit',
        successMessage: successMessage || 'Thank you! Your information has been submitted.',
        createdBy: 1, // TODO: Get from auth context
      };
      
      const leadForm = await storage.createLeadForm(formData);
      res.status(201).json(leadForm);
    } catch (error) {
      console.error('Error creating lead form:', error);
      
      // Check if error is related to industry conflicts
      if (error instanceof Error && error.message && error.message.includes('Templates already exist for the following industries')) {
        return res.status(409).json({ error: error.message });
      }
      
      res.status(500).json({ error: 'Failed to create lead form' });
    }
  });

  // Update lead form
  app.patch('/api/lead-forms/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      // Check if form exists
      const existingForm = await storage.getLeadForm(id);
      if (!existingForm) {
        return res.status(404).json({ error: 'Lead form not found' });
      }
      
      // If slug is being updated, check uniqueness
      if (updates.slug && updates.slug !== existingForm.slug) {
        const existingSlug = await storage.getLeadFormBySlug(updates.slug);
        if (existingSlug) {
          return res.status(409).json({ error: 'A form with this URL slug already exists' });
        }
      }
      
      const updatedForm = await storage.updateLeadForm(id, updates);
      res.json(updatedForm);
    } catch (error) {
      console.error('Error updating lead form:', error);
      
      // Check if error is related to industry conflicts
      if (error instanceof Error && error.message && error.message.includes('Templates already exist for the following industries')) {
        return res.status(409).json({ error: error.message });
      }
      
      res.status(500).json({ error: 'Failed to update lead form' });
    }
  });

  // Delete lead form
  app.delete('/api/lead-forms/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Check if form exists
      const existingForm = await storage.getLeadForm(id);
      if (!existingForm) {
        return res.status(404).json({ error: 'Lead form not found' });
      }
      
      await storage.deleteLeadForm(id);
      res.json({ message: 'Lead form deleted successfully' });
    } catch (error) {
      console.error('Error deleting lead form:', error);
      res.status(500).json({ error: 'Failed to delete lead form' });
    }
  });

  // Get form sections
  app.get('/api/lead-forms/:id/sections', async (req, res) => {
    try {
      const formId = parseInt(req.params.id);
      const sections = await storage.getFormSections(formId);
      res.json(sections);
    } catch (error) {
      console.error('Error fetching form sections:', error);
      res.status(500).json({ error: 'Failed to fetch form sections' });
    }
  });

  // Create form section
  app.post('/api/lead-forms/:id/sections', async (req, res) => {
    try {
      const formId = parseInt(req.params.id);
      const { name, description, sortOrder, isCollapsible, isCollapsedByDefault } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: 'Section name is required' });
      }
      
      const sectionData = {
        formId,
        name,
        description,
        sortOrder: sortOrder || 0,
        isCollapsible: isCollapsible || false,
        isCollapsedByDefault: isCollapsedByDefault || false,
      };
      
      const section = await storage.createFormSection(sectionData);
      res.status(201).json(section);
    } catch (error) {
      console.error('Error creating form section:', error);
      res.status(500).json({ error: 'Failed to create form section' });
    }
  });

  // Get form fields
  app.get('/api/lead-forms/:id/fields', async (req, res) => {
    try {
      const formId = parseInt(req.params.id);
      const sectionId = req.query.sectionId ? parseInt(req.query.sectionId as string) : undefined;
      
      const fields = await storage.getFormFields(formId, sectionId);
      res.json(fields);
    } catch (error) {
      console.error('Error fetching form fields:', error);
      res.status(500).json({ error: 'Failed to fetch form fields' });
    }
  });

  // Create form field
  app.post('/api/lead-forms/:id/fields', async (req, res) => {
    try {
      const formId = parseInt(req.params.id);
      const { 
        sectionId, 
        fieldDefinitionId, 
        fieldGroupId, 
        isRequired, 
        isVisible, 
        placeholder, 
        helpText,
        formValidationRules,
        sortOrder,
        width 
      } = req.body;
      
      if (!fieldDefinitionId && !fieldGroupId) {
        return res.status(400).json({ error: 'Either fieldDefinitionId or fieldGroupId is required' });
      }
      
      const fieldData = {
        formId,
        sectionId,
        fieldDefinitionId,
        fieldGroupId,
        isRequired: isRequired || false,
        isVisible: isVisible !== false, // Default to true
        placeholder,
        helpText,
        formValidationRules,
        sortOrder: sortOrder || 0,
        width: width || 'full',
      };
      
      const field = await storage.createFormField(fieldData);
      res.status(201).json(field);
    } catch (error) {
      console.error('Error creating form field:', error);
      res.status(500).json({ error: 'Failed to create form field' });
    }
  });

  // Update form section
  app.patch('/api/lead-forms/:id/sections/:sectionId', leadFormsRoutes.updateFormSection);

  // Delete form section
  app.delete('/api/lead-forms/:id/sections/:sectionId', leadFormsRoutes.deleteFormSection);

  // Update form field
  app.patch('/api/lead-forms/:id/fields/:fieldId', leadFormsRoutes.updateFormField);

  // Delete form field
  app.delete('/api/lead-forms/:id/fields/:fieldId', leadFormsRoutes.deleteFormField);

  // Get form statistics
  app.get('/api/lead-forms/:id/statistics', async (req, res) => {
    try {
      const formId = parseInt(req.params.id);
      const statistics = await storage.getFormStatistics(formId);
      res.json(statistics);
    } catch (error) {
      console.error('Error fetching form statistics:', error);
      res.status(500).json({ error: 'Failed to fetch form statistics' });
    }
  });

  // Submit form (public endpoint for form submissions)
  app.post('/api/lead-forms/:slug/submit', async (req, res) => {
    try {
      const { slug } = req.params;
      const submissionData = req.body;
      
      // Get form by slug
      const form = await storage.getLeadFormBySlug(slug);
      if (!form || !form.isActive) {
        return res.status(404).json({ error: 'Form not found or inactive' });
      }
      
      // Create submission record
      const submission = await storage.createFormSubmission({
        formId: form.id,
        submissionData,
        submissionSource: 'web',
        submitterIp: req.ip,
        submitterUserAgent: req.get('User-Agent'),
        status: 'new',
      });
      
      // TODO: Process submission data and create lead
      // This would involve mapping form fields to lead fields
      // based on the form configuration
      
      res.status(201).json({
        success: true,
        message: (form as any).successMessage || 'Thank you for your submission!',
        submissionId: submission.id,
      });
    } catch (error) {
      console.error('Error submitting form:', error);
      res.status(500).json({ error: 'Failed to submit form' });
    }
  });

  // Legacy forms API - keep for compatibility
  app.get('/api/forms', async (req, res) => {
    try {
      const forms = await storage.getLeadForms();
      res.json(forms);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch forms' });
    }
  });

  app.get('/api/forms/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const form = await storage.getLeadForm(id);
      if (!form) {
        return res.status(404).json({ error: 'Form not found' });
      }
      res.json(form);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch form' });
    }
  });

  // Leads API
  app.get('/api/leads', async (req, res) => {
    try {
      const leads = await storage.getLeads();
      res.json(leads);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch leads' });
    }
  });

  // Leads with progression data API
  app.get('/api/leads/with-progression', async (req, res) => {
    try {
      const leadsWithProgression = await storage.getLeadsWithProgression();
      res.json(leadsWithProgression);
    } catch (error) {
      console.error('Error fetching leads with progression:', error);
      res.status(500).json({ error: 'Failed to fetch leads with progression data' });
    }
  });

  // Close lead API
  app.post('/api/leads/:id/close', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { status, closureReason, notes } = req.body;

      // Validate input
      if (!status || !['won', 'lost'].includes(status)) {
        return res.status(400).json({ error: 'Invalid closure status. Must be "won" or "lost"' });
      }

      // Get the lead to check if it has an associated account
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }

      // Update lead status
      await storage.updateLead(leadId, {
        status: status,
        closureReason,
        closureNotes: notes,
        closedAt: new Date(),
      });

      let accountUpdated = false;

      // If lead was won and has an associated account, check if account should become customer
      if (status === 'won' && lead.companyId) {
        try {
          // Check if this is the first won lead for this account
          const account = await storage.getAccount(lead.companyId);
          if (account && account.accountStage !== 'Customer') {
            // Update account stage to Customer for first won lead
            await storage.updateAccount(lead.companyId, {
              accountStage: 'Customer',
              updatedAt: new Date(),
            });
            accountUpdated = true;
          }
        } catch (accountError) {
          console.error('Error updating account stage:', accountError);
          // Don't fail the lead closure if account update fails
        }
      }

      res.json({ 
        success: true, 
        leadClosed: true,
        accountUpdated,
        message: status === 'won' 
          ? `Lead marked as Won${accountUpdated ? ' and account updated to Customer' : ''}`
          : 'Lead marked as Lost'
      });
    } catch (error) {
      console.error('Error closing lead:', error);
      res.status(500).json({ error: 'Failed to close lead' });
    }
  });

  // ===== PROPOSAL SYSTEM ROUTES =====
  // NOTE: Must be loaded BEFORE individual lead routes to prevent /api/leads/for-proposals conflicts
  const proposalRoutes = await import("./routes/proposal-routes");
  app.use('/api/proposals', proposalRoutes.default);
  // ===== END PROPOSAL SYSTEM ROUTES =====

  app.get('/api/leads/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const lead = await storage.getLead(id);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      
      // Fetch custom fields data for this lead
      const customFields = await storage.getLeadCustomValues(id);
      
      // Include custom fields in the response
      const leadWithCustomFields = {
        ...lead,
        customFields: Object.keys(customFields).length > 0 ? customFields : null
      };
      
      res.json(leadWithCustomFields);
    } catch (error) {
      console.error('Error fetching lead:', error);
      res.status(500).json({ error: 'Failed to fetch lead' });
    }
  });

  app.post('/api/leads', async (req, res) => {
    try {
      // Separate custom fields from standard lead data
      const { customFields, ...leadData } = req.body;
      
      // Validate standard lead data
      const validatedData = insertLeadSchema.parse(leadData);
      
      // Set Lead Owner to the current user (creator)
      const currentUserId = 1; // TODO: Get from auth context
      validatedData.leadOwner = currentUserId;
      
      // Attempt automatic assignment if no assignedTo is provided
      if (!validatedData.assignedTo) {
        const assignedUserId = await assignLeadAutomatically({ ...validatedData, ...customFields });
        if (assignedUserId) {
          validatedData.assignedTo = assignedUserId;
          validatedData.assignedBy = currentUserId;
          validatedData.assignedAt = new Date();
        } else {
          // Fallback: assign to the lead owner (creator) when no rules match
          validatedData.assignedTo = currentUserId;
          validatedData.assignedBy = currentUserId;
          validatedData.assignedAt = new Date();
        }
      } else {
        // Manual assignment provided
        validatedData.assignedBy = currentUserId;
        validatedData.assignedAt = new Date();
      }
      
      // Create the lead
      const lead = await storage.createLead(validatedData);
      
      // Save custom field values if provided
      if (customFields && Object.keys(customFields).length > 0) {
        await storage.saveLeadCustomValues(lead.id, customFields);
      }
      
      res.status(201).json(lead);
    } catch (error) {
      console.error('Error creating lead:', error);
      res.status(400).json({ error: 'Invalid lead data', details: error });
    }
  });

  // Update lead custom fields (must come before the generic /api/leads/:id route)
  app.put('/api/leads/:id/custom-fields', async (req, res) => {
    console.log(`PUT /api/leads/${req.params.id}/custom-fields hit with body:`, req.body);
    try {
      const leadId = parseInt(req.params.id);
      if (isNaN(leadId)) {
        return res.status(400).json({ error: 'Invalid lead ID' });
      }

      const customFields = req.body;
      
      if (!customFields || typeof customFields !== 'object') {
        return res.status(400).json({ error: 'Custom fields data is required' });
      }

      // Check if lead exists
      const lead = await storage.leads.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }

      // Update form_data JSONB column as single source of truth
      await storage.leads.updateLeadFormData(leadId, customFields);
      
      console.log(`Custom fields updated successfully for lead ${leadId}`);
      res.json({ success: true, message: 'Custom fields updated successfully' });
    } catch (error) {
      console.error('Error updating custom fields:', error);
      res.status(500).json({ error: 'Failed to update custom fields', details: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.put('/api/leads/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertLeadSchema.partial().parse(req.body);
      const lead = await storage.updateLead(id, validatedData);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      res.json(lead);
    } catch (error) {
      res.status(400).json({ error: 'Invalid lead data', details: error });
    }
  });

  // PATCH route for partial lead updates with audit logging
  app.patch('/api/leads/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;
      
      // Get current lead data for audit trail
      const currentLead = await storage.getLead(id);
      if (!currentLead) {
        return res.status(404).json({ error: 'Lead not found' });
      }

      // Validate update data
      const validatedData = insertLeadSchema.partial().parse(updateData);
      
      // Update the lead
      const updatedLead = await storage.updateLead(id, validatedData);
      
      // Log audit trail for important changes
      if (validatedData.expectedClosureDate && validatedData.expectedClosureDate !== currentLead.expectedClosureDate) {
        const userId = (req as any).user?.id || 1; // Get from auth token or default to admin
        await storage.createAuditLog({
          userId,
          action: 'update_expected_closure_date',
          entity: 'lead',
          entityId: id.toString(),
          details: {
            field: 'expectedClosureDate',
            previousValue: currentLead.expectedClosureDate,
            newValue: validatedData.expectedClosureDate,
            changeReason: 'User updated expected closure date'
          },
          oldValues: { expectedClosureDate: currentLead.expectedClosureDate },
          newValues: { expectedClosureDate: validatedData.expectedClosureDate }
        });
      }
      
      res.json(updatedLead);
    } catch (error) {
      console.error('Error updating lead:', error);
      res.status(400).json({ error: 'Invalid lead data', details: error });
    }
  });

  app.delete('/api/leads/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteLead(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete lead' });
    }
  });





  // Get template actions for activity completion (Action Points)
  app.get('/api/activity-templates/:id/actions', async (req, res) => {
    try {
      const templateId = parseInt(req.params.id);
      
      // Get template actions for scoring
      const templateActions = await storage.activityTemplates.getTemplateActions(templateId);
      
      console.log('📋 Template actions loaded for completion:', templateActions);
      
      res.json(templateActions);
    } catch (error) {
      console.error('Error fetching template actions:', error);
      res.status(500).json({ error: 'Failed to fetch template actions' });
    }
  });

  // Get specific activity for viewing/editing with complete data persistence
  app.get('/api/activities/:id', async (req, res) => {
    try {
      const activityId = parseInt(req.params.id);
      
      // Get the activity with full template and execution data
      const activity = await storage.leadCustomActivities.getLeadCustomActivity(activityId);
      if (!activity) {
        return res.status(404).json({ error: 'Activity not found' });
      }
      
      // Get the full activity with template data
      const fullActivity = await storage.leadCustomActivities.getLeadCustomActivities(activity.leadId);
      const activityWithTemplate = fullActivity.find(a => a.id === activityId);
      
      if (!activityWithTemplate) {
        return res.status(404).json({ error: 'Activity with template data not found' });
      }
      
      console.log('📖 Activity loaded for viewing/editing:', activityWithTemplate);
      
      res.json(activityWithTemplate);
    } catch (error) {
      console.error('Error fetching activity:', error);
      res.status(500).json({ error: 'Failed to fetch activity' });
    }
  });

  // Unified Activities for Leads - combines progression activities and general activities
  app.get('/api/leads/:id/activities', async (req, res) => {
    console.log('🚀 UNIFIED ACTIVITIES API CALLED for lead:', req.params.id);
    try {
      const leadId = parseInt(req.params.id);
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      
      // Get progression activities (completed ones)
      const progressionActivities = await storage.leadProgression.getLeadActivityExecutions(leadId);
      
      // Convert progression activities to general activity format with execution data
      const formattedProgressionActivities = progressionActivities
        .filter(exec => exec.status === 'completed')
        .map(exec => ({
          id: `progression-${exec.id}`,
          title: exec.activity?.name || 'Lead Progression Activity',
          description: exec.notes || exec.activity?.description || 'Activity completed as part of lead progression flow',
          type: 'progression',
          completed: true,
          createdAt: exec.completedAt || exec.startedAt || exec.createdAt,
          completedBy: exec.completedBy,
          pointsEarned: exec.pointsEarned,
          activityType: exec.activity?.activityType?.name || exec.activity?.activityType?.code || 'Activity',
          source: 'Lead Progression Flow',
          executionData: {
            id: exec.id,
            status: exec.status,
            pointsEarned: exec.pointsEarned,
            notes: exec.notes,
            completedAt: exec.completedAt,
            emailData: exec.emailData ? {
              subject: exec.emailData.subject,
              recipientEmail: exec.emailData.recipientEmail,
              emailBody: exec.emailData.emailBody,
              sentAt: exec.emailData.sentAt,
              messageId: exec.emailData.messageId
            } : undefined,
            templateFieldsData: exec.templateFieldsData || {},
            actionExecutions: exec.actionExecutions || []
          }
        }));

      // Get custom activities
      const customActivities = await storage.leadCustomActivities.getLeadCustomActivities(leadId);
      
      // Convert custom activities to general activity format
      const formattedCustomActivities = await Promise.all(customActivities.map(async activity => ({
        id: `custom-${activity.id}`,
        title: activity.title,
        description: activity.description,
        type: 'custom',
        completed: activity.status === 'completed',
        createdAt: activity.createdAt,
        completedAt: activity.completedAt,
        completedBy: activity.createdBy, // TODO: This should be completedBy when we add that field
        pointsEarned: await calculateActivityPoints((activity as any).actionExecutionData, (activity as any).templateId),
        activityType: activity.activityType?.name || 'Custom Activity',
        source: 'Manual Entry',
        status: activity.status,
        priority: activity.priority,
        notes: activity.notes,
        templateId: (activity as any).templateId,
        template: (activity as any).template,
        templateData: (activity as any).templateData,
        actionExecutionData: (activity as any).actionExecutionData || undefined,
        executionData: {
          id: activity.id,
          status: activity.status,
          pointsEarned: await calculateActivityPoints((activity as any).actionExecutionData, (activity as any).templateId),
          notes: activity.notes,
          completedAt: activity.completedAt,
          templateFieldsData: (activity as any).templateData || {},
          actionExecutions: (activity as any).actionExecutionData?.completedActionIds?.map((actionId: number) => {
            const action = (activity as any).template?.actions?.find((a: any) => a.id === actionId);
            return {
              actionId,
              name: action?.name || 'Unknown Action',
              outcomeAchieved: true,
              notes: action?.description || '',
              action: action
            };
          }) || []
        }
      })));

      // Debug: Check what template data we have in unified route
      const customActivityWithTemplate = formattedCustomActivities.find(activity => activity.templateId);
      if (customActivityWithTemplate) {
        console.log('🔍 UNIFIED ROUTE - Custom Activity Template Debug:', {
          activityId: customActivityWithTemplate.id,
          hasTemplateId: !!customActivityWithTemplate.templateId,
          templateId: customActivityWithTemplate.templateId,
          hasTemplate: !!customActivityWithTemplate.template,
          hasTemplateData: !!customActivityWithTemplate.templateData,
          hasExecutionData: !!customActivityWithTemplate.executionData,
          executionTemplateFields: customActivityWithTemplate.executionData?.templateFieldsData
        });
      }

      // Combine and sort by date (most recent first)
      const allActivities = [...formattedProgressionActivities, ...formattedCustomActivities]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json(allActivities);
    } catch (error) {
      console.error('Error fetching lead activities:', error);
      res.status(500).json({ error: 'Failed to fetch lead activities' });
    }
  });

  // Create activity via unified route with proper data persistence
  app.post('/api/activities', async (req, res) => {
    try {
      const { leadId, activityTypeId, templateId, templateData, title, description, notes, status } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      
      // Validate required fields
      if (!activityTypeId) {
        return res.status(400).json({ error: 'Activity type is required' });
      }

      // Get activity type to generate title
      const activityType = await storage.activityTypes.getActivityTypeById(activityTypeId);
      if (!activityType) {
        return res.status(400).json({ error: 'Invalid activity type' });
      }

      // Use provided template or get default template for this activity type
      let finalTemplateId = templateId;
      if (!finalTemplateId) {
        try {
          const defaultTemplate = await storage.activityTemplates.getDefaultTemplateForActivityType(activityTypeId);
          if (defaultTemplate) {
            finalTemplateId = defaultTemplate.id;
          }
        } catch (error) {
          console.log('No default template found for activity type:', activityTypeId);
        }
      }

      // Create the custom activity with proper data persistence
      const customActivity = await storage.leadCustomActivities.createLeadCustomActivity({
        leadId,
        activityTypeId,
        templateId: finalTemplateId,
        title: title || `${activityType.name} - ${lead.name || 'Lead'}`,
        description: description || `${activityType.name} activity for ${lead.name || 'Lead'}`,
        templateData: templateData || {},
        notes: notes || '',
        status: status || 'pending',
        priority: 'medium',
        createdBy: 1, // TODO: Get from auth context
      });
      
      console.log('✅ Activity created via unified API:', customActivity);
      
      res.status(201).json({
        success: true,
        message: 'Activity created successfully',
        activity: customActivity
      });
    } catch (error) {
      console.error('Error creating activity:', error);
      res.status(500).json({ error: 'Failed to create activity' });
    }
  });

  // Update activity via unified route
  app.put('/api/leads/:id/activities/:activityId', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const activityId = parseInt(req.params.activityId);
      const { activityTypeId, templateData, notes, actionExecutionData } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      
      // Check if activity exists and belongs to the lead
      const existingActivity = await storage.leadCustomActivities.getLeadCustomActivity(activityId);
      if (!existingActivity) {
        return res.status(404).json({ error: 'Activity not found' });
      }
      
      // Determine final status based on action execution data
      let finalStatus = existingActivity.status;
      if (actionExecutionData?.isCompleted) {
        finalStatus = 'completed';
      }
      
      // Update the activity
      const updatedActivity = await storage.leadCustomActivities.updateLeadCustomActivity(activityId, {
        activityTypeId: activityTypeId || existingActivity.activityTypeId,
        templateData: templateData || existingActivity.templateData,
        notes: notes || existingActivity.notes,
        actionExecutionData: actionExecutionData || (existingActivity as any).actionExecutionData,
        status: finalStatus,
      });
      
      console.log('Custom activity updated via unified route:', updatedActivity);
      
      res.json({
        success: true,
        message: 'Activity updated successfully',
        activity: updatedActivity
      });
    } catch (error) {
      console.error('Error updating custom activity:', error);
      res.status(500).json({ error: 'Failed to update custom activity' });
    }
  });

  // Complete Activity Endpoint - unified endpoint to handle activity completion with Action Points
  app.post('/api/activities/:id/complete', async (req, res) => {
    try {
      const activityId = req.params.id;
      const { actionSelections, completedAt } = req.body;
      
      console.log('🎯 COMPLETE ACTIVITY API called:', { activityId, actionSelections, completedAt });
      
      // Parse activity ID to determine if it's progression or custom activity
      if (activityId.startsWith('custom-')) {
        // Handle custom activity completion with Action Points Logic
        const idPart = activityId.replace('custom-', '');
        console.log('🔍 DEBUG: Activity ID parsing:', { activityId, idPart });
        
        const customActivityId = parseInt(idPart);
        console.log('🔍 DEBUG: Parsed custom activity ID:', customActivityId);
        
        if (isNaN(customActivityId)) {
          console.error('🚨 ERROR: Invalid activity ID format:', activityId);
          return res.status(400).json({ error: 'Invalid activity ID format' });
        }
        
        const existingActivity = await storage.leadCustomActivities.getLeadCustomActivity(customActivityId);
        if (!existingActivity) {
          return res.status(404).json({ error: 'Activity not found' });
        }
        
        // Get the activity template and actions for scoring
        let totalPoints = 0;
        let actionExecutionData = null;
        
        if (existingActivity.templateId && actionSelections) {
          const activityTemplateStorage = storage.activityTemplates;
          const templateActions = await activityTemplateStorage.getTemplateActions(existingActivity.templateId);
          
          // Calculate Action Points: Max of outcome points + sum of process points
          let outcomePoints = 0;
          let processPointsSum = 0;
          let completedActionIds = [];
          
          for (const [actionId, isSelected] of Object.entries(actionSelections)) {
            if (isSelected) {
              const action = templateActions.find(a => a.id.toString() === actionId);
              if (action) {
                completedActionIds.push(parseInt(actionId));
                if (action.actionType === 'outcome') {
                  // For outcome actions, take the maximum points (only one outcome should be selected)
                  outcomePoints = Math.max(outcomePoints, action.points);
                } else if (action.actionType === 'process') {
                  // For process actions, sum all selected points
                  processPointsSum += action.points;
                }
                console.log(`Action ${action.name}: ${action.points} points (${action.actionType})`);
              }
            }
          }
          
          totalPoints = outcomePoints + processPointsSum;
          actionExecutionData = {
            completedActionIds,
            actionSelections,
            executionDate: completedAt || new Date().toISOString(),
            totalPoints,
            outcomePoints,
            processPointsSum
          };
          
          console.log('📊 Action Points Calculation:', {
            outcomePoints,
            processPointsSum,
            totalPoints,
            completedActions: completedActionIds.length
          });
        }
        
        // Update activity to completed status
        const updatedActivity = await storage.leadCustomActivities.updateLeadCustomActivity(customActivityId, {
          status: 'completed',
          completedAt: new Date(completedAt || Date.now()),
          actionExecutionData
        });
        
        console.log('✅ Custom activity marked as complete:', updatedActivity);
        
        // Update lead progression scores (Phase Score and Lead Stage Score)
        if (totalPoints > 0) {
          try {
            console.log('🔄 Updating lead progression scores for leadId:', existingActivity.leadId, 'points:', totalPoints);
            
            // Find existing manual progression tracking record
            const progressionRecords = await db.select()
              .from(manualProgressionLeadTracking)
              .where(and(
                eq(manualProgressionLeadTracking.leadId, existingActivity.leadId),
                eq(manualProgressionLeadTracking.status, 'active')
              ));
            
            if (progressionRecords.length > 0) {
              const activeProgression = progressionRecords[0];
              console.log('📊 Current progression state:', {
                id: activeProgression.id,
                currentTotalPoints: activeProgression.totalPoints,
                currentPhasePoints: activeProgression.currentPhasePoints,
                addingPoints: totalPoints
              });
              
              // Update Manual Progression Lead Tracking with new scores
              const updatedProgression = await db.update(manualProgressionLeadTracking)
                .set({
                  totalPoints: (activeProgression.totalPoints || 0) + totalPoints,
                  currentPhasePoints: (activeProgression.currentPhasePoints || 0) + totalPoints,
                  lastActivityDate: new Date(),
                  updatedAt: new Date()
                })
                .where(eq(manualProgressionLeadTracking.id, activeProgression.id))
                .returning();
              
              console.log('✅ Lead progression updated successfully:', {
                newTotalPoints: updatedProgression[0].totalPoints,
                newPhasePoints: updatedProgression[0].currentPhasePoints,
                pointsAdded: totalPoints
              });
              
            } else {
              console.log('⚠️ No active manual progression record found for lead:', existingActivity.leadId);
            }
          } catch (progressionError) {
            console.error('❌ Error updating lead progression:', progressionError);
          }
        }
        
        res.json({
          success: true,
          message: 'Activity completed successfully',
          activity: updatedActivity,
          totalPoints,
          actionExecutionData
        });
        
      } else if (activityId.startsWith('progression-')) {
        // Handle progression activity completion (already completed, but allow notes update)
        const progressionActivityId = parseInt(activityId.replace('progression-', ''));
        
        res.json({
          success: true,
          message: 'Progression activity is already completed',
          totalPoints: 0
        });
        
      } else {
        return res.status(400).json({ error: 'Invalid activity ID format' });
      }
      
    } catch (error) {
      console.error('Error completing activity:', error);
      res.status(500).json({ error: 'Failed to complete activity' });
    }
  });

  // Retroactive Lead Progression Score Recalculation - Updates scores for all completed activities
  app.post('/api/leads/:leadId/recalculate-progression-scores', async (req, res) => {
    try {
      const leadId = parseInt(req.params.leadId);
      console.log('🔄 Recalculating progression scores for lead:', leadId);
      
      // Get all completed custom activities for this lead
      const completedActivities = await db.select()
        .from(leadCustomActivities)
        .where(and(
          eq(leadCustomActivities.leadId, leadId),
          eq(leadCustomActivities.status, 'completed')
        ));
      
      console.log('📊 Found', completedActivities.length, 'completed activities');
      
      let totalPointsRecalculated = 0;
      
      // Calculate total points from all completed activities
      for (const activity of completedActivities) {
        if (activity.actionExecutionData && typeof activity.actionExecutionData === 'object') {
          const points = activity.actionExecutionData.totalPoints || 0;
          totalPointsRecalculated += points;
          console.log(`Activity "${activity.title}": ${points} points`);
        }
      }
      
      // Update the manual progression tracking with recalculated scores
      if (totalPointsRecalculated > 0) {
        const progressionRecords = await db.select()
          .from(manualProgressionLeadTracking)
          .where(and(
            eq(manualProgressionLeadTracking.leadId, leadId),
            eq(manualProgressionLeadTracking.status, 'active')
          ));
        
        if (progressionRecords.length > 0) {
          const activeProgression = progressionRecords[0];
          
          const updatedProgression = await db.update(manualProgressionLeadTracking)
            .set({
              totalPoints: totalPointsRecalculated,
              currentPhasePoints: totalPointsRecalculated,
              lastActivityDate: new Date(),
              updatedAt: new Date()
            })
            .where(eq(manualProgressionLeadTracking.id, activeProgression.id))
            .returning();
          
          console.log('✅ Progression scores recalculated:', {
            previousTotalPoints: activeProgression.totalPoints,
            newTotalPoints: updatedProgression[0].totalPoints,
            previousPhasePoints: activeProgression.currentPhasePoints,
            newPhasePoints: updatedProgression[0].currentPhasePoints,
            activitiesProcessed: completedActivities.length
          });
          
          res.json({
            success: true,
            message: 'Progression scores recalculated successfully',
            previousTotalPoints: activeProgression.totalPoints,
            newTotalPoints: updatedProgression[0].totalPoints,
            activitiesProcessed: completedActivities.length,
            pointsRecalculated: totalPointsRecalculated
          });
        } else {
          res.status(404).json({ error: 'No active manual progression found for this lead' });
        }
      } else {
        res.json({
          success: true,
          message: 'No points to recalculate - no completed activities with point data found',
          activitiesProcessed: completedActivities.length,
          pointsRecalculated: 0
        });
      }
    } catch (error) {
      console.error('Error recalculating progression scores:', error);
      res.status(500).json({ error: 'Failed to recalculate progression scores' });
    }
  });

  app.post('/api/leads/:id/custom-activities', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { activityTypeId, templateData, notes, status, actionExecutionData } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      
      // Validate required fields
      if (!activityTypeId) {
        return res.status(400).json({ error: 'Activity type is required' });
      }

      // Get activity type to generate title
      const activityType = await storage.activityTypes.getActivityTypeById(activityTypeId);
      if (!activityType) {
        return res.status(400).json({ error: 'Invalid activity type' });
      }

      // Get default template for this activity type
      let templateId = null;
      try {
        const defaultTemplate = await storage.activityTemplates.getDefaultTemplateForActivityType(activityTypeId);
        if (defaultTemplate) {
          templateId = defaultTemplate.id;
        }
      } catch (error) {
        console.log('No default template found for activity type:', activityTypeId);
      }

      // Determine final status based on action execution data
      let finalStatus = status || 'pending';
      if (actionExecutionData?.isCompleted) {
        finalStatus = 'completed';
      }

      // Create the custom activity using proper storage
      const customActivity = await storage.leadCustomActivities.createLeadCustomActivity({
        leadId,
        activityTypeId,
        templateId,
        title: `${activityType.name} - ${lead.name || 'Lead'}`,
        description: `Custom ${activityType.name} activity for ${lead.name || 'Lead'}`,
        templateData: templateData || {},
        actionExecutionData: actionExecutionData || null,
        notes: notes || '',
        status: finalStatus,
        createdBy: 1, // TODO: Get from auth context
      });

      // Store action execution data if provided
      if (actionExecutionData && actionExecutionData.selectedActions && actionExecutionData.selectedActions.length > 0) {
        // TODO: Implement action execution storage in custom activities
        // For now, store in template data
        (customActivity as any).actionExecutionData = actionExecutionData;
      }
      
      console.log('Custom activity created:', customActivity);
      
      res.status(201).json({
        success: true,
        message: 'Custom activity created successfully',
        activity: customActivity
      });
    } catch (error) {
      console.error('Error creating custom activity:', error);
      res.status(500).json({ error: 'Failed to create custom activity' });
    }
  });

  // Update custom activity
  app.put('/api/leads/:id/custom-activities/:activityId', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const activityId = parseInt(req.params.activityId);
      const { activityTypeId, templateData, notes, actionExecutionData } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }
      
      // Check if activity exists and belongs to the lead
      const existingActivity = await storage.leadCustomActivities.getLeadCustomActivity(activityId);
      if (!existingActivity || existingActivity.leadId !== leadId) {
        return res.status(404).json({ error: 'Activity not found' });
      }
      
      // Validate required fields
      if (!activityTypeId) {
        return res.status(400).json({ error: 'Activity type is required' });
      }

      // Get activity type to generate title if needed
      const activityType = await storage.activityTypes.getActivityTypeById(activityTypeId);
      if (!activityType) {
        return res.status(400).json({ error: 'Invalid activity type' });
      }

      // Get default template for this activity type
      let templateId = null;
      try {
        const defaultTemplate = await storage.activityTemplates.getDefaultTemplateForActivityType(activityTypeId);
        if (defaultTemplate) {
          templateId = defaultTemplate.id;
        }
      } catch (error) {
        console.log('No default template found for activity type:', activityTypeId);
      }

      // Determine updated status based on action execution data
      const currentActivity = await storage.leadCustomActivities.getLeadCustomActivity(activityId);
      let updatedStatus = currentActivity?.status || 'pending';
      
      console.log('PUT Update Activity - Action Execution Data:', JSON.stringify(actionExecutionData, null, 2));
      console.log('PUT Update Activity - isCompleted flag:', actionExecutionData?.isCompleted);
      
      if (actionExecutionData?.isCompleted) {
        updatedStatus = 'completed';
        console.log('PUT Update Activity - Status set to completed');
      } else {
        console.log('PUT Update Activity - Status remains as:', updatedStatus);
      }

      // Update the custom activity
      const updatedActivity = await storage.leadCustomActivities.updateLeadCustomActivity(activityId, {
        activityTypeId,
        templateId,
        title: `${activityType.name} - ${lead.name || 'Lead'}`,
        description: `Custom ${activityType.name} activity for ${lead.name || 'Lead'}`,
        templateData: templateData || {},
        actionExecutionData: actionExecutionData || null,
        notes: notes || '',
        status: updatedStatus,
      });

      // Store action execution data if provided
      if (actionExecutionData && actionExecutionData.selectedActions && actionExecutionData.selectedActions.length > 0) {
        // TODO: Implement action execution storage in custom activities
        // For now, store in template data
        if (updatedActivity) {
          (updatedActivity as any).actionExecutionData = actionExecutionData;
        }
      }
      
      if (!updatedActivity) {
        return res.status(404).json({ error: 'Failed to update activity' });
      }
      
      console.log('Custom activity updated:', updatedActivity);
      
      res.json({
        success: true,
        message: 'Custom activity updated successfully',
        activity: updatedActivity
      });
    } catch (error) {
      console.error('Error updating custom activity:', error);
      res.status(500).json({ error: 'Failed to update custom activity' });
    }
  });

  // Lead Stage and Phase Advancement Routes
  app.post('/api/leads/:id/advance-stage', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { newStageId, notes, expectedClosureDate } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }

      // Get the new stage details
      const newStage = await storage.leadStages.getLeadStageById(newStageId);
      if (!newStage) {
        return res.status(404).json({ error: 'Stage not found' });
      }

      // Validate expected closure date for non-end stages
      if (!newStage.isEndStage && !expectedClosureDate) {
        return res.status(400).json({ 
          error: 'Expected closure date is required for non-end stages' 
        });
      }

      // Update the lead
      const updateData: any = {
        currentStageId: newStageId,
      };

      if (expectedClosureDate) {
        updateData.expectedClosureDate = new Date(expectedClosureDate);
      }

      const updatedLead = await storage.updateLead(leadId, updateData);

      // Create progression tracking entry
      if (notes) {
        // TODO: Add progression history/notes tracking
        console.log(`Stage advancement note for lead ${leadId}: ${notes}`);
      }

      res.json({
        success: true,
        lead: updatedLead,
        message: `Lead advanced to ${newStage.name}`,
      });
    } catch (error) {
      console.error('Error advancing lead stage:', error);
      res.status(500).json({ error: 'Failed to advance lead stage' });
    }
  });

  app.post('/api/leads/:id/advance-phase', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { notes } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }

      // Get current phase tracking
      const tracking = await storage.leadProgression.getLeadProgressionTracking(leadId);
      if (!tracking || tracking.length === 0) {
        return res.status(400).json({ error: 'No active progression tracking found' });
      }

      const currentTracking = tracking.find(t => t.status === 'active') || tracking[0];
      if (!currentTracking) {
        return res.status(400).json({ error: 'No active phase found' });
      }

      // Mark current phase as completed
      await storage.leadProgression.updateLeadProgressionTracking(currentTracking.id, {
        status: 'completed',
        completedAt: new Date(),
        // notes: notes || null, // Removing this field as it doesn't exist in the schema
      });

      // Find the next phase (this would need to be implemented based on your phase ordering logic)
      // For now, we'll just mark the current phase as completed
      
      res.json({
        success: true,
        message: 'Phase advancement completed',
      });
    } catch (error) {
      console.error('Error advancing lead phase:', error);
      res.status(500).json({ error: 'Failed to advance lead phase' });
    }
  });

  app.post('/api/leads/:id/end-stage', async (req, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { endStageId, notes } = req.body;
      
      // Check if lead exists
      const lead = await storage.getLead(leadId);
      if (!lead) {
        return res.status(404).json({ error: 'Lead not found' });
      }

      // Get the end stage details
      const endStage = await storage.leadStages.getLeadStageById(endStageId);
      if (!endStage || !endStage.isEndStage) {
        return res.status(400).json({ error: 'Invalid end stage' });
      }

      // Update the lead to the end stage
      const updatedLead = await storage.updateLead(leadId, {
        currentStageId: endStageId,
      });

      // Mark any active progression tracking as completed
      const tracking = await storage.leadProgression.getLeadProgressionTracking(leadId);
      if (tracking && tracking.length > 0) {
        const activeTracking = tracking.find(t => t.status === 'active');
        if (activeTracking) {
          await storage.leadProgression.updateLeadProgressionTracking(activeTracking.id, {
            status: 'ended',
            completedAt: new Date(),
            // notes: notes || null, // Removing this field as it doesn't exist in the schema
          });
        }
      }

      res.json({
        success: true,
        lead: updatedLead,
        message: `Lead moved to ${endStage.name}`,
      });
    } catch (error) {
      console.error('Error moving lead to end stage:', error);
      res.status(500).json({ error: 'Failed to move lead to end stage' });
    }
  });

  // Note: phase-stage mappings route moved to lead-progression-routes.ts

  // Lead stages routes moved to lead-stages-routes.ts

  // Form submission endpoint (public, no auth required)
  app.post('/api/forms/:id/submit', async (req, res) => {
    try {
      const formId = parseInt(req.params.id);
      const form = await storage.getLeadForm(formId);
      
      if (!form || !form.isActive) {
        return res.status(404).json({ error: 'Form not found or inactive' });
      }

      // Extract form data and create lead
      const formData = req.body;
      const leadData = {
        name: formData.name || formData['Full Name'] || 'Unknown',
        company: formData.company || formData.Company || '',
        position: formData.position || formData.Position || '',
        email: formData.email || formData['Email Address'] || '',
        phone: formData.phone || formData.Phone || '',
        status: 'new' as const,
        value: 0,
        source: 'form',
        referrer: formId.toString(),
        formData: formData,
      };

      const lead = await storage.createLead(leadData);
      res.status(201).json({ 
        success: true, 
        message: 'Form submitted successfully',
        leadId: lead.id 
      });
    } catch (error) {
      res.status(400).json({ error: 'Failed to submit form', details: error });
    }
  });

  // Domain Management API
  app.get('/api/domains', async (req, res) => {
    try {
      const domains = await storage.getDomains();
      res.json(domains);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch domains' });
    }
  });

  app.post('/api/domains', async (req, res) => {
    try {
      const { domain } = req.body;
      
      // Check if domain already exists
      const existingDomain = await storage.getDomainByName(domain);
      if (existingDomain) {
        return res.status(409).json({ error: 'Domain already registered' });
      }

      // Check if domain exists and is reachable
      const domainExists = await checkDomainExists(domain);
      if (!domainExists) {
        return res.status(400).json({ error: 'Domain does not exist or is not reachable' });
      }

      // Create domain record
      const domainData = {
        domain,
        isActive: true,
        isVerified: false,
        createdBy: 1, // TODO: Get from auth context
      };

      const createdDomain = await storage.createDomain(domainData);
      
      // Start verification process
      const verificationResult = await verifyDomain(domain);
      
      // Update domain with verification results
      await storage.updateDomain(createdDomain.id, {
        isVerified: verificationResult.overall.verified,
        spfRecord: verificationResult.spf.record,
        dkimRecord: verificationResult.dkim.record,
        dmarcRecord: verificationResult.dmarc.record,
        verificationStatus: {
          spf: verificationResult.spf.valid,
          dkim: verificationResult.dkim.valid,
          dmarc: verificationResult.dmarc.valid,
        },
        lastChecked: new Date(),
      });

      res.status(201).json({
        domain: createdDomain,
        verification: verificationResult
      });
    } catch (error) {
      res.status(400).json({ error: 'Invalid domain data', details: error });
    }
  });

  app.post('/api/domains/:id/verify', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const domain = await storage.getDomain(id);
      
      if (!domain) {
        return res.status(404).json({ error: 'Domain not found' });
      }

      const verificationResult = await verifyDomain(domain.domain, domain.dkimSelector || undefined);
      
      // Update domain with verification results
      await storage.updateDomain(id, {
        isVerified: verificationResult.overall.verified,
        spfRecord: verificationResult.spf.record,
        dkimRecord: verificationResult.dkim.record,
        dkimSelector: verificationResult.dkim.selector,
        dmarcRecord: verificationResult.dmarc.record,
        verificationStatus: {
          spf: verificationResult.spf.valid,
          dkim: verificationResult.dkim.valid,
          dmarc: verificationResult.dmarc.valid,
        },
        lastChecked: new Date(),
      });

      res.json(verificationResult);
    } catch (error) {
      res.status(500).json({ error: 'Failed to verify domain' });
    }
  });

  // Get detailed domain verification information with suggestions
  app.get('/api/domains/:id/verification-details', async (req, res) => {
    try {
      const domainId = parseInt(req.params.id);
      const domain = await storage.getDomain(domainId);
      
      if (!domain) {
        return res.status(404).json({ error: 'Domain not found' });
      }

      const verificationResult = await verifyDomain(domain.domain, domain.dkimSelector || undefined);
      
      res.json({
        spf: {
          exists: verificationResult.spf.exists,
          record: verificationResult.spf.record,
          valid: verificationResult.spf.valid,
          issues: verificationResult.spf.issues,
          suggestedRecord: verificationResult.spf.suggestedRecord
        },
        dkim: {
          exists: verificationResult.dkim.exists,
          record: verificationResult.dkim.record,
          valid: verificationResult.dkim.valid,
          selector: verificationResult.dkim.selector,
          issues: verificationResult.dkim.issues,
          suggestedRecord: verificationResult.dkim.suggestedRecord,
          requiresUserInput: verificationResult.dkim.requiresUserInput
        },
        dmarc: {
          exists: verificationResult.dmarc.exists,
          record: verificationResult.dmarc.record,
          valid: verificationResult.dmarc.valid,
          issues: verificationResult.dmarc.issues,
          suggestedRecord: verificationResult.dmarc.suggestedRecord
        }
      });
    } catch (error) {
      console.error('Domain verification details error:', error);
      res.status(500).json({ error: 'Failed to get verification details' });
    }
  });

  // Update domain DKIM selector
  app.patch('/api/domains/:id/dkim-selector', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { dkimSelector } = req.body;
      
      if (!dkimSelector || typeof dkimSelector !== 'string') {
        return res.status(400).json({ error: 'DKIM selector is required' });
      }

      const domain = await storage.getDomain(id);
      if (!domain) {
        return res.status(404).json({ error: 'Domain not found' });
      }

      // Update domain with the user-provided DKIM selector
      await storage.updateDomain(id, { dkimSelector });

      // Re-verify the domain with the new selector
      const verificationResult = await verifyDomain(domain.domain, dkimSelector);
      
      // Update domain with new verification results
      await storage.updateDomain(id, {
        isVerified: verificationResult.overall.verified,
        dkimRecord: verificationResult.dkim.record,
        verificationStatus: {
          spf: verificationResult.spf.valid,
          dkim: verificationResult.dkim.valid,
          dmarc: verificationResult.dmarc.valid,
        },
        lastChecked: new Date(),
      });

      res.json({
        success: true,
        message: 'DKIM selector updated and domain re-verified',
        dkim: {
          exists: verificationResult.dkim.exists,
          record: verificationResult.dkim.record,
          valid: verificationResult.dkim.valid,
          selector: verificationResult.dkim.selector,
          issues: verificationResult.dkim.issues,
        }
      });
    } catch (error) {
      console.error('DKIM selector update error:', error);
      res.status(500).json({ error: 'Failed to update DKIM selector' });
    }
  });

  app.patch('/api/domains/:id/deactivate', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deactivateDomain(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Domain not found' });
      }

      res.json({ success: true, message: 'Domain deactivated successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to deactivate domain' });
    }
  });

  // Email Provider API
  app.get('/api/email-providers', async (req, res) => {
    try {
      const providers = await storage.getEmailProviders();
      
      // Mask sensitive configuration data before sending to client
      const safeProviders = providers.map(provider => ({
        ...provider,
        configuration: provider.configuration ? {
          ...provider.configuration,
          pass: '***MASKED***',
          password: '***MASKED***',
          clientSecret: '***MASKED***',
          refreshToken: '***MASKED***',
          credentials: '***MASKED***'
        } : provider.configuration
      }));
      
      res.json(safeProviders);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch email providers' });
    }
  });

  app.get('/api/email-providers/configs', async (req, res) => {
    try {
      // Return available provider configurations without sensitive data
      const configs = Object.entries(EMAIL_PROVIDER_CONFIGS).map(([type, config]) => ({
        type,
        name: (config as any).setupGuide?.title || config.name,
        requiresOAuth: (config as any).requiresOAuth || false,
        setupGuide: (config as any).setupGuide || { title: config.name, steps: [] },
      }));
      res.json(configs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch provider configurations' });
    }
  });

  app.post('/api/email-providers', async (req, res) => {
    try {
      const validatedData = insertEmailProviderSchema.parse(req.body);
      
      // Create provider
      const provider = await storage.createEmailProvider({
        ...validatedData,
        createdBy: 1, // TODO: Get from auth context
      });

      res.status(201).json(provider);
    } catch (error) {
      res.status(400).json({ error: 'Invalid provider data', details: error });
    }
  });

  app.post('/api/email-providers/:id/test', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const provider = await storage.getEmailProvider(id);
      
      if (!provider) {
        return res.status(404).json({ error: 'Provider not found' });
      }

      // Get default account for testing
      let accounts = await storage.getEmailAccountsByProvider(id);
      let defaultAccount = accounts.find(acc => acc.isDefault) || accounts[0];
      
      // If no account exists but provider has user/email in configuration, auto-create account
      if (!defaultAccount && provider.configuration && typeof provider.configuration === 'object' && 'user' in provider.configuration) {
        try {
          const email = (provider.configuration as any).user;
          const domainName = extractDomainFromEmail(email);
          
          console.log(`Attempting to auto-create account for email: ${email}, domain: ${domainName}`);
          
          if (domainName) {
            const domain = await storage.getDomainByName(domainName);
            console.log(`Found domain:`, domain);
            
            if (domain && domain.isActive) {
              // Create email account from provider configuration
              const accountData = {
                email,
                domainId: domain.id,
                providerId: id,
                credentials: {
                  pass: (provider.configuration as any)?.pass || (provider.configuration as any)?.password || '',
                  user: email
                },
                isDefault: true,
                createdBy: 1,
              };
              
              console.log(`Creating account with data:`, accountData);
              defaultAccount = await storage.createEmailAccount(accountData);
              console.log(`Auto-created email account for provider ${provider.name}: ${email}`);
            } else {
              console.log(`Domain not found or inactive for: ${domainName}`);
            }
          }
        } catch (autoCreateError) {
          console.error('Failed to auto-create email account:', autoCreateError);
        }
      }
      
      if (!defaultAccount) {
        return res.status(400).json({ error: 'No email account configured for this provider' });
      }

      const testResult = await testEmailConfiguration(provider, defaultAccount);
      
      // Update provider test status
      await storage.updateEmailProvider(id, {
        testStatus: testResult.success ? 'success' : 'failed',
        testResults: testResult,
        updatedAt: new Date(),
      });

      res.json(testResult);
    } catch (error) {
      res.status(500).json({ error: 'Failed to test email provider' });
    }
  });

  // Email Account API
  app.get('/api/email-accounts', async (req, res) => {
    try {
      const { providerId, domainId } = req.query;
      
      let accounts;
      if (providerId) {
        accounts = await storage.getEmailAccountsByProvider(parseInt(providerId as string));
      } else if (domainId) {
        accounts = await storage.getEmailAccountsByDomain(parseInt(domainId as string));
      } else {
        accounts = await storage.getEmailAccounts();
      }
      
      // Mask sensitive credentials before sending to client
      const safeAccounts = accounts.map(account => ({
        ...account,
        credentials: '***MASKED***'
      }));
      
      res.json(safeAccounts);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch email accounts' });
    }
  });

  app.post('/api/email-accounts', async (req, res) => {
    try {
      const { email, providerId, credentials } = req.body;
      
      // Extract domain from email
      const domainName = extractDomainFromEmail(email);
      if (!domainName) {
        return res.status(400).json({ error: 'Invalid email address' });
      }

      // Check if domain is registered and active
      const domain = await storage.getDomainByName(domainName);
      if (!domain) {
        return res.status(400).json({ 
          error: 'Domain not registered. Please add the domain first.' 
        });
      }
      if (!domain.isActive) {
        return res.status(400).json({ 
          error: 'Domain is deactivated. Please contact admin.' 
        });
      }

      // Create email account
      const accountData = {
        email,
        domainId: domain.id,
        providerId,
        credentials, // TODO: Encrypt credentials
        createdBy: 1, // TODO: Get from auth context
      };

      const account = await storage.createEmailAccount(accountData);
      res.status(201).json(account);
    } catch (error) {
      res.status(400).json({ error: 'Invalid account data', details: error });
    }
  });

  // Email account management routes
  app.get('/api/email-accounts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const account = await storage.getEmailAccount(id);
      
      if (account) {
        // Mask sensitive credentials before sending to client
        const safeAccount = {
          ...account,
          credentials: '***MASKED***'
        };
        res.json(safeAccount);
      } else {
        res.status(404).json({ error: 'Email account not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch email account' });
    }
  });

  app.put('/api/email-accounts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertEmailAccountSchema.partial().parse(req.body);
      
      const account = await storage.updateEmailAccount(id, updateData);
      
      if (account) {
        res.json(account);
      } else {
        res.status(404).json({ error: 'Email account not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to update email account' });
    }
  });

  app.delete('/api/email-accounts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteEmailAccount(id);
      
      if (success) {
        res.json({ success: true, message: 'Email account deleted successfully' });
      } else {
        res.status(404).json({ error: 'Email account not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete email account' });
    }
  });

  // Email provider management routes
  app.get('/api/email-providers/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const provider = await storage.getEmailProvider(id);
      
      if (provider) {
        // Mask sensitive configuration data before sending to client
        const safeProvider = {
          ...provider,
          configuration: provider.configuration ? {
            ...provider.configuration,
            pass: '***MASKED***',
            password: '***MASKED***',
            clientSecret: '***MASKED***',
            refreshToken: '***MASKED***',
            credentials: '***MASKED***'
          } : provider.configuration
        };
        res.json(safeProvider);
      } else {
        res.status(404).json({ error: 'Email provider not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch email provider' });
    }
  });

  app.put('/api/email-providers/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertEmailProviderSchema.partial().parse(req.body);
      
      const provider = await storage.updateEmailProvider(id, updateData);
      
      if (provider) {
        res.json(provider);
      } else {
        res.status(404).json({ error: 'Email provider not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to update email provider' });
    }
  });

  app.delete('/api/email-providers/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Check if provider has associated accounts
      const accounts = await storage.getEmailAccountsByProvider(id);
      if (accounts.length > 0) {
        return res.status(400).json({ 
          error: 'Cannot delete provider with active email accounts. Delete accounts first.',
          accountCount: accounts.length
        });
      }
      
      const success = await storage.deleteEmailProvider(id);
      
      if (success) {
        res.json({ success: true, message: 'Email provider deleted successfully' });
      } else {
        res.status(404).json({ error: 'Email provider not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete email provider' });
    }
  });

  // Audit Log routes
  app.get('/api/audit-logs', async (req, res) => {
    try {
      const { limit = 100, offset = 0, entity, entityId, userId, action, archived = 'false' } = req.query;
      
      // Handle "all" filter values
      const entityFilter = entity === 'all' ? undefined : entity as string;
      const actionFilter = action === 'all' ? undefined : action as string;
      const userIdFilter = userId ? parseInt(userId as string) : undefined;
      
      let logs;
      if (entityFilter && entityId) {
        logs = await storage.getAuditLogsByEntity(entityFilter, parseInt(entityId as string));
      } else if (userIdFilter) {
        logs = await storage.getAuditLogsByUser(userIdFilter);
      } else {
        logs = await storage.getAuditLogs(parseInt(limit as string));
      }
      
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
  });

  app.get('/api/audit-logs/archived', async (req, res) => {
    try {
      const logs = await storage.getArchivedAuditLogs();
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch archived audit logs' });
    }
  });

  app.post('/api/audit-logs/archive', async (req, res) => {
    try {
      const { ids } = req.body;
      
      if (!Array.isArray(ids)) {
        return res.status(400).json({ error: 'ids must be an array' });
      }
      
      const success = await storage.archiveOldAuditLogs();
      
      if (success) {
        res.json({ success: true, message: `${ids.length} audit logs archived successfully` });
      } else {
        res.status(404).json({ error: 'No audit logs found to archive' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to archive audit logs' });
    }
  });

  app.post('/api/audit-logs', async (req, res) => {
    try {
      const logData = insertAuditLogSchema.parse(req.body);
      const log = await storage.createAuditLog(logData);
      res.status(201).json(log);
    } catch (error) {
      res.status(400).json({ error: 'Invalid audit log data', details: error });
    }
  });

  // Test email account
  app.post('/api/email-accounts/:id/test', async (req, res) => {
    try {
      const accountId = parseInt(req.params.id);
      const { to } = req.body;
      
      if (!to) {
        return res.status(400).json({ error: 'Recipient email address is required' });
      }
      
      // Get the email account with full credentials for sending
      const account = await storage.getEmailAccountForSending(accountId);
      if (!account) {
        return res.status(404).json({ error: 'Email account not found' });
      }
      
      if (!account.isActive) {
        return res.status(400).json({ error: 'Email account is not active' });
      }
      
      // Get provider details
      if (!account.providerId) {
        return res.status(400).json({ error: 'Email account has no provider configured' });
      }
      const provider = await storage.getEmailProvider(account.providerId);
      if (!provider) {
        return res.status(404).json({ error: 'Email provider not found' });
      }
      
      // Get domain details
      if (!account.domainId) {
        return res.status(400).json({ error: 'Email account has no domain configured' });
      }
      const domain = await storage.getDomain(account.domainId);
      if (!domain) {
        return res.status(404).json({ error: 'Domain not found' });
      }
      
      // Create test email content
      const testEmailContent = {
        from: account.email,
        to: to,
        subject: `🧪 TEST EMAIL - Email Account Verification from ${domain.domain}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #f8f9fa; border: 2px solid #28a745; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
              <h1 style="color: #28a745; margin: 0; text-align: center;">🧪 TEST EMAIL</h1>
              <p style="color: #666; text-align: center; margin: 10px 0 0 0;">Email Configuration Verification</p>
            </div>
            
            <h2 style="color: #333;">Email Account Test Successful!</h2>
            <p>This is a test email to verify that your email account configuration is working correctly.</p>
            
            <div style="background: #f8f9fa; border-radius: 6px; padding: 15px; margin: 20px 0;">
              <h3 style="margin: 0 0 10px 0; color: #333;">Account Details:</h3>
              <ul style="margin: 0; padding-left: 20px; color: #666;">
                <li><strong>From Email:</strong> ${account.email}</li>
                <li><strong>Provider:</strong> ${provider.name}</li>
                <li><strong>Domain:</strong> ${domain.domain}</li>
                <li><strong>Test Date:</strong> ${new Date().toLocaleString()}</li>
              </ul>
            </div>
            
            <div style="background: #e7f3ff; border-radius: 6px; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #0066cc;"><strong>✅ If you received this email, your email configuration is working correctly!</strong></p>
            </div>
            
            <p style="color: #666; font-size: 14px; margin-top: 30px;">
              This is an automated test email sent from LeadNexus CRM system. 
              If you received this email in error, please ignore it.
            </p>
          </div>
        `,
        text: `
🧪 TEST EMAIL - Email Account Verification

This is a test email to verify that your email account configuration is working correctly.

Account Details:
- From Email: ${account.email}
- Provider: ${provider.name}
- Domain: ${domain.domain}
- Test Date: ${new Date().toLocaleString()}

✅ If you received this email, your email configuration is working correctly!

This is an automated test email sent from LeadNexus CRM system.
        `
      };
      

      
      // Check if credentials are properly configured
      if (!account.credentials || (!(account.credentials as any).password && !(account.credentials as any).pass)) {
        return res.status(400).json({
          error: 'Email account credentials not configured',
          details: 'Please configure the email account with proper credentials (password or app password) to send test emails.',
          instructions: {
            gmail: 'Use an App Password instead of your regular password. Generate one at: https://myaccount.google.com/apppasswords',
            office365: 'Use your regular Microsoft account password',
            zoho: 'Use your regular Zoho account password',
            outlook: 'Use your regular Outlook account password'
          }
        });
      }

      // Send actual email using the working email sender
      const { sendEmail } = await import('./utils/emailSender');
      
      const emailResult = await sendEmail(account, provider, testEmailContent);
      
      if (emailResult.success) {
        console.log(`✅ Test email sent successfully from ${account.email} to ${to} using provider ${provider.name}`);
        console.log(`📧 Message ID: ${emailResult.messageId}`);
        
        res.json({ 
          success: true, 
          message: 'Test email sent successfully!',
          details: {
            from: account.email,
            to: to,
            provider: provider.name,
            messageId: emailResult.messageId,
            timestamp: new Date().toISOString()
          }
        });
      } else {
        console.error(`❌ Failed to send test email: ${emailResult.error}`);
        res.status(500).json({ 
          error: 'Failed to send test email',
          details: emailResult.error,
          troubleshooting: {
            common_issues: [
              'Invalid credentials - check email and password',
              'Two-factor authentication enabled - use app password instead',
              'SMTP access disabled - enable in email provider settings',
              'Account locked or suspended'
            ]
          }
        });
      }
      
    } catch (error) {
      console.error('Test email error:', error);
      res.status(500).json({ error: 'Failed to send test email' });
    }
  });

  // System statistics
  app.get('/api/stats/email-system', async (req, res) => {
    try {
      const [domains, providers, accounts, auditLogs] = await Promise.all([
        storage.getDomains(),
        storage.getEmailProviders(),
        storage.getEmailAccounts(),
        storage.getAuditLogs(1) // Just get count
      ]);

      res.json({
        domains: domains.length,
        providers: providers.length,
        accounts: accounts.length,
        auditLogs: auditLogs.length,
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch system statistics' });
    }
  });

  // ==========================================
  // TEAM MANAGEMENT ROUTES
  // ==========================================

  // Get all teams (role-based visibility)
  app.get('/api/teams', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      const teams = await storage.getTeams();
      
      res.json(teams);
    } catch (error) {
      console.error('Error fetching teams:', error);
      res.status(500).json({ error: 'Failed to fetch teams' });
    }
  });

  // Get team statistics
  app.get('/api/teams/stats', async (req, res) => {
    try {
      const stats = await storage.getTeamStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching team stats:', error);
      res.status(500).json({ error: 'Failed to fetch team statistics' });
    }
  });

  // Get single team
  app.get('/api/teams/:id', async (req, res) => {
    try {
      const team = await storage.getTeam(parseInt(req.params.id));
      if (!team) {
        return res.status(404).json({ error: 'Team not found' });
      }
      res.json(team);
    } catch (error) {
      console.error('Error fetching team:', error);
      res.status(500).json({ error: 'Failed to fetch team' });
    }
  });

  // Create new team
  app.post('/api/teams', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      
      // Check permissions: Admin, Executive Members, and Sales Managers can create teams
      if (!['admin', 'executive_member', 'sales_manager'].includes(tokenData.role)) {
        return res.status(403).json({ error: 'Insufficient permissions to create teams' });
      }

      // Validate basic input
      if (!req.body.name || req.body.name.trim() === '') {
        return res.status(400).json({ error: 'Team name is required' });
      }

      const teamData: InsertTeam = {
        name: req.body.name.trim(),
        description: req.body.description?.trim() || undefined,
        ownerId: tokenData.id,
        createdBy: tokenData.id,
        isActive: true
      };
      const newTeam = await storage.createTeam(teamData);

      res.status(201).json(newTeam);
    } catch (error) {
      console.error('Error creating team:', error);
      res.status(500).json({ error: 'Failed to create team' });
    }
  });

  // Update team
  app.put('/api/teams/:id', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      const teamId = parseInt(req.params.id);
      
      // Check if user is team owner or admin/executive
      const isOwner = await storage.isTeamOwner(teamId, tokenData.id);
      const isAdminOrExecutive = ['admin', 'executive_member'].includes(tokenData.role);
      
      if (!isOwner && !isAdminOrExecutive) {
        return res.status(403).json({ error: 'Only team owners or administrators can update teams' });
      }

      // Validate basic input
      if (req.body.name && req.body.name.trim() === '') {
        return res.status(400).json({ error: 'Team name cannot be empty' });
      }

      const updates: Partial<InsertTeam> = {};
      if (req.body.name) updates.name = req.body.name.trim();
      if (req.body.description !== undefined) updates.description = req.body.description?.trim() || undefined;
      const updatedTeam = await storage.updateTeam(teamId, updates);
      
      if (!updatedTeam) {
        return res.status(404).json({ error: 'Team not found' });
      }

      res.json(updatedTeam);
    } catch (error) {
      console.error('Error updating team:', error);
      res.status(500).json({ error: 'Failed to update team' });
    }
  });

  // Delete team
  app.delete('/api/teams/:id', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      const teamId = parseInt(req.params.id);
      
      // Check if user is team owner or admin/executive
      const isOwner = await storage.isTeamOwner(teamId, tokenData.id);
      const isAdminOrExecutive = ['admin', 'executive_member'].includes(tokenData.role);
      
      if (!isOwner && !isAdminOrExecutive) {
        return res.status(403).json({ error: 'Only team owners or administrators can delete teams' });
      }

      const success = await storage.deleteTeam(teamId);
      
      if (!success) {
        return res.status(404).json({ error: 'Team not found' });
      }

      res.json({ success: true, message: 'Team deleted successfully' });
    } catch (error) {
      console.error('Error deleting team:', error);
      res.status(500).json({ error: 'Failed to delete team' });
    }
  });

  // Get team members
  app.get('/api/teams/:id/members', async (req, res) => {
    try {
      const teamId = parseInt(req.params.id);
      const members = await storage.getTeamMembers(teamId);
      res.json(members);
    } catch (error) {
      console.error('Error fetching team members:', error);
      res.status(500).json({ error: 'Failed to fetch team members' });
    }
  });

  // Add team member
  app.post('/api/teams/:id/members', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      const teamId = parseInt(req.params.id);
      
      // Check if user is team owner or admin/executive
      const isOwner = await storage.isTeamOwner(teamId, tokenData.id);
      const isAdminOrExecutive = ['admin', 'executive_member'].includes(tokenData.role);
      
      if (!isOwner && !isAdminOrExecutive) {
        return res.status(403).json({ error: 'Only team owners or administrators can add members' });
      }

      const { userId, role = 'member' } = req.body;
      
      // Check if user is already a member
      const isAlreadyMember = await storage.isTeamMember(teamId, userId);
      if (isAlreadyMember) {
        return res.status(400).json({ error: 'User is already a team member' });
      }

      const memberData: InsertTeamMembership = {
        teamId,
        userId,
        role,
        addedBy: tokenData.id,
        isActive: true
      };

      const membership = await storage.addTeamMember(memberData);
      await storage.logTeamMembership({
        teamId,
        userId,
        action: 'added',
        previousRole: null,
        newRole: role,
        performedBy: tokenData.id,
        notes: 'Member added to team'
      });

      res.status(201).json(membership);
    } catch (error) {
      console.error('Error adding team member:', error);
      res.status(500).json({ error: 'Failed to add team member' });
    }
  });

  // Remove team member
  app.delete('/api/teams/:id/members/:userId', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      const teamId = parseInt(req.params.id);
      const userId = parseInt(req.params.userId);
      
      // Check if user is team owner or admin/executive
      const isOwner = await storage.isTeamOwner(teamId, tokenData.id);
      const isAdminOrExecutive = ['admin', 'executive_member'].includes(tokenData.role);
      
      if (!isOwner && !isAdminOrExecutive) {
        return res.status(403).json({ error: 'Only team owners or administrators can remove members' });
      }

      // Prevent removing the team owner
      const isRemovingOwner = await storage.isTeamOwner(teamId, userId);
      if (isRemovingOwner) {
        return res.status(400).json({ error: 'Cannot remove the team owner' });
      }

      const success = await storage.removeTeamMember(teamId, userId, tokenData.id);
      
      if (!success) {
        return res.status(404).json({ error: 'Team member not found' });
      }

      res.json({ success: true, message: 'Team member removed successfully' });
    } catch (error) {
      console.error('Error removing team member:', error);
      res.status(500).json({ error: 'Failed to remove team member' });
    }
  });

  // Update team member role
  app.put('/api/teams/:id/members/:userId/role', async (req, res) => {
    try {
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const tokenData = JSON.parse(Buffer.from(authToken, 'base64').toString());
      const teamId = parseInt(req.params.id);
      const userId = parseInt(req.params.userId);
      const { role } = req.body;
      
      // Check if user is team owner or admin/executive
      const isOwner = await storage.isTeamOwner(teamId, tokenData.id);
      const isAdminOrExecutive = ['admin', 'executive_member'].includes(tokenData.role);
      
      if (!isOwner && !isAdminOrExecutive) {
        return res.status(403).json({ error: 'Only team owners or administrators can update member roles' });
      }

      // Prevent changing the team owner's role
      const isUpdatingOwner = await storage.isTeamOwner(teamId, userId);
      if (isUpdatingOwner) {
        return res.status(400).json({ error: 'Cannot change the team owner\'s role' });
      }

      const success = await storage.updateTeamMemberRole(teamId, userId, role, tokenData.id);
      
      if (!success) {
        return res.status(404).json({ error: 'Team member not found' });
      }

      res.json({ success: true, message: 'Team member role updated successfully' });
    } catch (error) {
      console.error('Error updating team member role:', error);
      res.status(500).json({ error: 'Failed to update team member role' });
    }
  });

  // Get team membership logs
  app.get('/api/teams/:id/logs', async (req, res) => {
    try {
      const teamId = parseInt(req.params.id);
      const logs = await storage.getTeamMembershipLogs(teamId);
      res.json(logs);
    } catch (error) {
      console.error('Error fetching team membership logs:', error);
      res.status(500).json({ error: 'Failed to fetch team membership logs' });
    }
  });

  // Get user's teams
  app.get('/api/users/:id/teams', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const teams = await storage.getUserTeams(userId);
      res.json(teams);
    } catch (error) {
      console.error('Error fetching user teams:', error);
      res.status(500).json({ error: 'Failed to fetch user teams' });
    }
  });

  // Custom Fields Management Routes
  const customFieldRoutes = await import('./routes/custom-fields-routes');
  const { customFieldRoutes: cfRoutes } = customFieldRoutes;

  // Field Groups
  app.get('/api/field-groups', cfRoutes.getFieldGroups);
  app.get('/api/field-groups/:id', cfRoutes.getFieldGroup);
  app.post('/api/field-groups', cfRoutes.createFieldGroup);
  app.put('/api/field-groups/:id', cfRoutes.updateFieldGroup);
  app.delete('/api/field-groups/:id', cfRoutes.deleteFieldGroup);

  // Custom Field Definitions (specific routes first, then parameterized routes)
  app.get('/api/custom-fields', cfRoutes.getCustomFields);
  
  // Field Analytics and Search (specific routes before parameterized)
  app.get('/api/custom-fields/stats', cfRoutes.getFieldStats);
  app.get('/api/custom-fields/search', cfRoutes.searchCustomFields);
  app.get('/api/custom-fields/validate-name', cfRoutes.validateFieldName);
  app.get('/api/custom-fields/leads', cfRoutes.getLeadCustomFields);
  
  // Parameterized routes last
  app.get('/api/custom-fields/:id', cfRoutes.getCustomField);
  app.post('/api/custom-fields', cfRoutes.createCustomField);
  app.put('/api/custom-fields/:id', cfRoutes.updateCustomField);
  app.delete('/api/custom-fields/:id', cfRoutes.deleteCustomField);

  // Global Search Route
  app.get('/api/global-search', async (req, res) => {
    try {
      const query = req.query.q as string;
      
      if (!query || query.length < 2) {
        return res.json([]);
      }

      const searchTerm = query.toLowerCase();
      const results: any[] = [];

      // Search accounts
      const accounts = await storage.getAccounts();
      accounts.forEach(account => {
        if (
          account.accountName.toLowerCase().includes(searchTerm) ||
          account.industry?.toLowerCase().includes(searchTerm) ||
          account.corporateEmail?.toLowerCase().includes(searchTerm) ||
          account.city?.toLowerCase().includes(searchTerm)
        ) {
          results.push({
            id: account.id,
            title: account.accountName,
            subtitle: `${account.industry || 'Unknown Industry'} • ${account.city || 'Unknown Location'}`,
            type: 'account'
          });
        }
      });

      // Search contacts (if storage method exists)
      if (typeof storage.getContacts === 'function') {
        try {
          const contacts = await storage.getContacts();
          contacts.forEach(contact => {
            const fullName = `${contact.firstName || ''} ${contact.lastName || ''}`.trim();
            if (
              fullName.toLowerCase().includes(searchTerm) ||
              contact.firstName?.toLowerCase().includes(searchTerm) ||
              contact.lastName?.toLowerCase().includes(searchTerm) ||
              contact.email?.toLowerCase().includes(searchTerm) ||
              contact.phone?.toLowerCase().includes(searchTerm) ||
              contact.title?.toLowerCase().includes(searchTerm)
            ) {
              results.push({
                id: contact.id,
                title: fullName || 'Unknown Contact',
                subtitle: `${contact.title || ''} ${contact.title && contact.email ? '•' : ''} ${contact.email || ''} ${(contact.title || contact.email) && contact.phone ? '•' : ''} ${contact.phone || ''}`,
                type: 'contact'
              });
            }
          });
        } catch (e) {
          // Contacts method may not exist, skip silently
        }
      }

      // Search leads (if storage method exists)
      if (typeof storage.getLeads === 'function') {
        try {
          const leads = await storage.getLeads();
          leads.forEach(lead => {
            if (
              lead.name?.toLowerCase().includes(searchTerm) ||
              lead.company?.toLowerCase().includes(searchTerm) ||
              lead.email?.toLowerCase().includes(searchTerm) ||
              lead.position?.toLowerCase().includes(searchTerm)
            ) {
              results.push({
                id: lead.id,
                title: lead.name || 'Unknown Lead',
                subtitle: `${lead.position ? lead.position + ' at ' : ''}${lead.company || ''} ${lead.company && lead.email ? '•' : ''} ${lead.email || ''}`,
                type: 'lead'
              });
            }
          });
        } catch (e) {
          // Leads method may not exist, skip silently
        }
      }

      // Limit results and sort by relevance
      const limitedResults = results
        .slice(0, 15) // Limit to 15 total results
        .sort((a, b) => a.title.localeCompare(b.title));

      res.json(limitedResults);
    } catch (error) {
      console.error('Global search error:', error);
      res.status(500).json({ error: 'Search failed' });
    }
  });

  // Account Management Routes

  // Get all accounts
  app.get('/api/accounts', async (req, res) => {
    try {
      const { search } = req.query;
      const searchTerm = search && typeof search === 'string' ? search.trim() : undefined;
      
      console.log(`Search request for: "${searchTerm}"`);
      
      const accounts = await storage.getAccounts(searchTerm);
      
      console.log(`Search returned ${accounts.length} results for: "${searchTerm}"`);
      
      res.json(accounts);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      res.status(500).json({ error: 'Failed to fetch accounts' });
    }
  });

  // Get single account
  app.get('/api/accounts/:id', async (req, res) => {
    const start = performance.now();
    try {
      const id = parseInt(req.params.id);
      const account = await storage.getAccount(id);
      
      if (!account) {
        return res.status(404).json({ error: 'Account not found' });
      }
      
      const end = performance.now();
      console.log(`GET /api/accounts/${id} completed in ${end - start}ms`);
      res.json(account);
    } catch (error) {
      console.error('Error fetching account:', error);
      res.status(500).json({ error: 'Failed to fetch account' });
    }
  });

  // Get complete account data with all related information in one request
  app.get('/api/accounts/:id/complete', async (req, res) => {
    const start = performance.now();
    try {
      const id = parseInt(req.params.id);
      
      // Use single optimized query for maximum performance
      const result = await storage.getCompleteAccountData(id);
      
      if (!result.account) {
        return res.status(404).json({ error: 'Account not found' });
      }
      
      const end = performance.now();
      console.log(`GET /api/accounts/${id}/complete completed in ${end - start}ms`);
      res.json(result);
    } catch (error) {
      console.error('Error fetching complete account data:', error);
      res.status(500).json({ error: 'Failed to fetch complete account data' });
    }
  });

  // Get contacts for a specific account
  app.get('/api/contacts/account/:accountId', async (req, res) => {
    const start = performance.now();
    try {
      const accountId = parseInt(req.params.accountId);
      const contacts = await storage.getContactsByAccount(accountId);
      const end = performance.now();
      console.log(`GET /api/contacts/account/${accountId} completed in ${end - start}ms`);
      res.json(contacts);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      res.status(500).json({ error: 'Failed to fetch contacts' });
    }
  });

  // Get opportunities for a specific account
  app.get('/api/opportunities/account/:accountId', async (req, res) => {
    const start = performance.now();
    try {
      const accountId = parseInt(req.params.accountId);
      const opportunities = await storage.getOpportunitiesByAccount(accountId);
      const end = performance.now();
      console.log(`GET /api/opportunities/account/${accountId} completed in ${end - start}ms`);
      res.json(opportunities);
    } catch (error) {
      console.error('Error fetching opportunities:', error);
      res.status(500).json({ error: 'Failed to fetch opportunities' });
    }
  });

  // Get activities for a specific account
  app.get('/api/activities/account/:accountId', async (req, res) => {
    const start = performance.now();
    try {
      const accountId = parseInt(req.params.accountId);
      const activities = await storage.getAccountActivitiesByAccount(accountId);
      const end = performance.now();
      console.log(`GET /api/activities/account/${accountId} completed in ${end - start}ms`);
      res.json(activities);
    } catch (error) {
      console.error('Error fetching activities:', error);
      res.status(500).json({ error: 'Failed to fetch activities' });
    }
  });

  // Create new account
  app.post('/api/accounts', async (req, res) => {
    try {
      const validationResult = insertAccountSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid account data',
          details: validationResult.error.errors
        });
      }

      const account = await storage.createAccount(validationResult.data);
      res.status(201).json(account);
    } catch (error) {
      console.error('Error creating account:', error);
      res.status(500).json({ error: 'Failed to create account' });
    }
  });

  // Update account
  app.put('/api/accounts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validationResult = updateAccountSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid account data',
          details: validationResult.error.errors
        });
      }

      const account = await storage.updateAccount(id, validationResult.data);
      
      if (!account) {
        return res.status(404).json({ error: 'Account not found' });
      }
      
      res.json(account);
    } catch (error) {
      console.error('Error updating account:', error);
      res.status(500).json({ error: 'Failed to update account' });
    }
  });

  // Delete account (soft delete)
  app.delete('/api/accounts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteAccount(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Account not found' });
      }
      
      res.json({ message: 'Account deleted successfully' });
    } catch (error) {
      console.error('Error deleting account:', error);
      res.status(500).json({ error: 'Failed to delete account' });
    }
  });

  // Contact Management Routes

  // Get all contacts with search and filtering
  app.get('/api/contacts', async (req, res) => {
    try {
      const { search, accountId, email } = req.query;
      const searchTerm = search && typeof search === 'string' ? search.trim() : undefined;
      const accountIdFilter = accountId && typeof accountId === 'string' ? parseInt(accountId) : undefined;
      const emailFilter = email && typeof email === 'string' ? email.trim() : undefined;
      
      let contacts = await storage.getContacts(searchTerm);
      
      // Apply additional filters if provided
      if (accountIdFilter !== undefined) {
        contacts = contacts.filter(contact => contact.accountId === accountIdFilter);
      }
      
      if (emailFilter) {
        contacts = contacts.filter(contact => contact.email === emailFilter);
      }
      
      res.json(contacts);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      res.status(500).json({ error: 'Failed to fetch contacts' });
    }
  });

  // Get contacts by account
  app.get('/api/accounts/:id/contacts', async (req, res) => {
    const start = performance.now();
    try {
      const accountId = parseInt(req.params.id);
      const contacts = await storage.getContactsByAccount(accountId);
      const end = performance.now();
      console.log(`GET /api/accounts/${accountId}/contacts completed in ${end - start}ms`);
      res.json(contacts);
    } catch (error) {
      console.error('Error fetching account contacts:', error);
      res.status(500).json({ error: 'Failed to fetch account contacts' });
    }
  });

  // Create new contact
  app.post('/api/contacts', async (req, res) => {
    try {
      const validationResult = insertContactSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid contact data',
          details: validationResult.error.errors
        });
      }

      const contact = await storage.createContact(validationResult.data);
      res.status(201).json(contact);
    } catch (error) {
      console.error('Error creating contact:', error);
      res.status(500).json({ error: 'Failed to create contact' });
    }
  });

  // Get single contact
  app.get('/api/contacts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const contact = await storage.getContact(id);
      
      if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
      }
      
      res.json(contact);
    } catch (error) {
      console.error('Error fetching contact:', error);
      res.status(500).json({ error: 'Failed to fetch contact' });
    }
  });

  // Update contact
  app.put('/api/contacts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Validate the update data using the insert schema as partial
      const validationResult = insertContactSchema.partial().safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid contact data',
          details: validationResult.error.errors
        });
      }
      
      const contact = await storage.updateContact(id, validationResult.data);
      
      if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
      }
      
      res.json(contact);
    } catch (error) {
      console.error('Error updating contact:', error);
      res.status(500).json({ error: 'Failed to update contact' });
    }
  });

  // De-associate contact from account
  app.put('/api/contacts/:id/deassociate', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const contact = await storage.updateContact(id, { accountId: null });
      
      if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
      }
      
      res.json(contact);
    } catch (error) {
      console.error('Error de-associating contact:', error);
      res.status(500).json({ error: 'Failed to de-associate contact' });
    }
  });

  // Delete contact
  app.delete('/api/contacts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteContact(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Contact not found' });
      }
      
      res.json({ message: 'Contact deleted successfully' });
    } catch (error) {
      console.error('Error deleting contact:', error);
      res.status(500).json({ error: 'Failed to delete contact' });
    }
  });

  // Opportunity Management Routes

  // Get all opportunities
  app.get('/api/opportunities', async (req, res) => {
    try {
      const opportunities = await storage.getOpportunities();
      res.json(opportunities);
    } catch (error) {
      console.error('Error fetching opportunities:', error);
      res.status(500).json({ error: 'Failed to fetch opportunities' });
    }
  });

  // Get opportunities by account
  app.get('/api/accounts/:id/opportunities', async (req, res) => {
    const start = performance.now();
    try {
      const accountId = parseInt(req.params.id);
      const opportunities = await storage.getOpportunitiesByAccount(accountId);
      const end = performance.now();
      console.log(`GET /api/accounts/${accountId}/opportunities completed in ${end - start}ms`);
      res.json(opportunities);
    } catch (error) {
      console.error('Error fetching account opportunities:', error);
      res.status(500).json({ error: 'Failed to fetch account opportunities' });
    }
  });

  // Create new opportunity
  app.post('/api/opportunities', async (req, res) => {
    try {
      const validationResult = insertOpportunitySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid opportunity data',
          details: validationResult.error.errors
        });
      }

      const opportunity = await storage.createOpportunity(validationResult.data);
      res.status(201).json(opportunity);
    } catch (error) {
      console.error('Error creating opportunity:', error);
      res.status(500).json({ error: 'Failed to create opportunity' });
    }
  });

  // Update opportunity
  app.put('/api/opportunities/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const opportunity = await storage.updateOpportunity(id, req.body);
      
      if (!opportunity) {
        return res.status(404).json({ error: 'Opportunity not found' });
      }
      
      res.json(opportunity);
    } catch (error) {
      console.error('Error updating opportunity:', error);
      res.status(500).json({ error: 'Failed to update opportunity' });
    }
  });

  // Delete opportunity
  app.delete('/api/opportunities/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteOpportunity(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Opportunity not found' });
      }
      
      res.json({ message: 'Opportunity deleted successfully' });
    } catch (error) {
      console.error('Error deleting opportunity:', error);
      res.status(500).json({ error: 'Failed to delete opportunity' });
    }
  });

  // Account Activities Routes

  // Get activities by account
  app.get('/api/accounts/:id/activities', async (req, res) => {
    const start = performance.now();
    try {
      const accountId = parseInt(req.params.id);
      const activities = await storage.getAccountActivitiesByAccount(accountId);
      const end = performance.now();
      console.log(`GET /api/accounts/${accountId}/activities completed in ${end - start}ms`);
      res.json(activities);
    } catch (error) {
      console.error('Error fetching account activities:', error);
      res.status(500).json({ error: 'Failed to fetch account activities' });
    }
  });

  // Create new activity
  app.post('/api/account-activities', async (req, res) => {
    try {
      const validationResult = insertAccountActivitySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid activity data',
          details: validationResult.error.errors
        });
      }

      const activity = await storage.createAccountActivity(validationResult.data);
      res.status(201).json(activity);
    } catch (error) {
      console.error('Error creating account activity:', error);
      res.status(500).json({ error: 'Failed to create account activity' });
    }
  });

  // Master Data Management - Product Types Routes

  // Get all product types
  app.get('/api/product-types', async (req, res) => {
    try {
      const { search } = req.query;
      
      let productTypes;
      if (search && typeof search === 'string') {
        productTypes = await storage.searchProductTypes(search);
      } else {
        productTypes = await storage.getProductTypes();
      }
      
      res.json(productTypes);
    } catch (error) {
      console.error('Error fetching product types:', error);
      res.status(500).json({ error: 'Failed to fetch product types' });
    }
  });

  // Get product type statistics (must be before :id route)
  app.get('/api/product-types/stats', async (req, res) => {
    try {
      const stats = await storage.getProductTypeStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching product type stats:', error);
      res.status(500).json({ error: 'Failed to fetch product type statistics' });
    }
  });

  // Get product type by code (must be before :id route)
  app.get('/api/product-types/code/:code', async (req, res) => {
    try {
      const code = req.params.code;
      const productType = await storage.getProductTypeByCode(code);
      
      if (!productType) {
        return res.status(404).json({ error: 'Product type not found' });
      }
      
      res.json(productType);
    } catch (error) {
      console.error('Error fetching product type by code:', error);
      res.status(500).json({ error: 'Failed to fetch product type' });
    }
  });

  // Get product type by ID (must be after specific routes)
  app.get('/api/product-types/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product type ID' });
      }
      
      const productType = await storage.getProductType(id);
      
      if (!productType) {
        return res.status(404).json({ error: 'Product type not found' });
      }
      
      res.json(productType);
    } catch (error) {
      console.error('Error fetching product type:', error);
      res.status(500).json({ error: 'Failed to fetch product type' });
    }
  });

  // Create new product type
  app.post('/api/product-types', async (req, res) => {
    try {
      const validationResult = insertProductTypeSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid product type data',
          details: validationResult.error.errors
        });
      }

      const productType = await storage.createProductType(validationResult.data);
      res.status(201).json(productType);
    } catch (error) {
      console.error('Error creating product type:', error);
      if ((error as any).code === '23505') { // Unique constraint violation
        res.status(409).json({ error: 'Product type name already exists' });
      } else {
        res.status(500).json({ error: 'Failed to create product type' });
      }
    }
  });

  // Update product type
  app.put('/api/product-types/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product type ID' });
      }
      
      const validationResult = updateProductTypeSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid product type data',
          details: validationResult.error.errors
        });
      }

      const productType = await storage.updateProductType(id, validationResult.data);
      
      if (!productType) {
        return res.status(404).json({ error: 'Product type not found' });
      }
      
      res.json(productType);
    } catch (error) {
      console.error('Error updating product type:', error);
      if ((error as any).code === '23505') { // Unique constraint violation
        res.status(409).json({ error: 'Product type name already exists' });
      } else {
        res.status(500).json({ error: 'Failed to update product type' });
      }
    }
  });

  // Delete product type (soft delete)
  app.delete('/api/product-types/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product type ID' });
      }
      
      const success = await storage.deleteProductType(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Product type not found' });
      }
      
      res.json({ message: 'Product type deleted successfully' });
    } catch (error) {
      console.error('Error deleting product type:', error);
      res.status(500).json({ error: 'Failed to delete product type' });
    }
  });

  // ================================
  // PRODUCTS API ROUTES
  // ================================

  // Get all products with filtering and search
  // Get products with pricing information for a specific currency
  app.get('/api/products/with-pricing', async (req, res) => {
    try {
      const { currencyId } = req.query;
      
      if (!currencyId) {
        return res.status(400).json({ error: 'currencyId is required' });
      }

      const products = await storage.products.getProductsWithPricing(parseInt(currencyId as string));
      res.json(products);
    } catch (error) {
      console.error('Error fetching products with pricing:', error);
      res.status(500).json({ error: 'Failed to fetch products with pricing' });
    }
  });

  app.get('/api/products', async (req, res) => {
    try {
      const { 
        search, 
        status, 
        productTypeId, 
        minPrice, 
        maxPrice, 
        startDate, 
        endDate, 
        isPhysical,
        includePricing 
      } = req.query;

      const filters: any = {};

      if (search) filters.search = search as string;
      if (status) filters.status = status as string;
      if (productTypeId) filters.productTypeId = parseInt(productTypeId as string);
      if (isPhysical !== undefined) filters.isPhysical = isPhysical === 'true';

      if (minPrice || maxPrice) {
        filters.priceRange = {};
        if (minPrice) filters.priceRange.min = parseFloat(minPrice as string);
        if (maxPrice) filters.priceRange.max = parseFloat(maxPrice as string);
      }

      if (startDate || endDate) {
        filters.dateRange = {};
        if (startDate) filters.dateRange.start = new Date(startDate as string);
        if (endDate) filters.dateRange.end = new Date(endDate as string);
      }

      // Use getProductsWithAllPrices when pricing is needed for quotes
      const products = includePricing === 'true' 
        ? await storage.getProductsWithAllPrices(filters)
        : await storage.getProducts(filters);
      
      res.json(products);
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ error: 'Failed to fetch products' });
    }
  });

  // Get product statistics (must come before /:id route)
  app.get('/api/products/stats', async (req, res) => {
    try {
      const stats = await storage.products.getProductStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching product statistics:', error);
      res.status(500).json({ error: 'Failed to fetch product statistics' });
    }
  });

  // Create new product
  app.post('/api/products', async (req, res) => {
    try {
      const validationResult = insertProductSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid product data',
          details: validationResult.error.errors
        });
      }

      const product = await storage.products.createProduct(validationResult.data);
      
      // Prices are now managed in the product_prices table
      res.status(201).json(product);
    } catch (error) {
      console.error('Error creating product:', error);
      if ((error as any).code === '23505') { // Unique constraint violation
        res.status(409).json({ error: 'Product SKU already exists' });
      } else {
        res.status(500).json({ error: 'Failed to create product' });
      }
    }
  });

  // Get single product by ID
  app.get('/api/products/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }

      const product = await storage.products.getProduct(id);
      
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Prices are now managed in the product_prices table
      res.json(product);
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({ error: 'Failed to fetch product' });
    }
  });

  // Update product
  app.put('/api/products/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }
      
      const validationResult = updateProductSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid product data',
          details: validationResult.error.errors
        });
      }

      const product = await storage.products.updateProduct(id, validationResult.data);
      
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Prices are now managed in the product_prices table
      res.json(product);
    } catch (error) {
      console.error('Error updating product:', error);
      if ((error as any).code === '23505') { // Unique constraint violation
        res.status(409).json({ error: 'Product SKU already exists' });
      } else {
        res.status(500).json({ error: 'Failed to update product' });
      }
    }
  });

  // Delete product (soft delete)
  app.delete('/api/products/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }
      
      const success = await storage.products.deleteProduct(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Product not found' });
      }
      
      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({ error: 'Failed to delete product' });
    }
  });

  // Update product inventory
  app.patch('/api/products/:id/inventory', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }

      const { quantity, operation = 'set' } = req.body;

      if (typeof quantity !== 'number' || quantity < 0) {
        return res.status(400).json({ error: 'Invalid quantity' });
      }

      if (!['set', 'add', 'subtract'].includes(operation)) {
        return res.status(400).json({ error: 'Invalid operation. Must be set, add, or subtract' });
      }

      const product = await storage.products.updateInventory(id, quantity, operation);
      
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json(product);
    } catch (error) {
      console.error('Error updating product inventory:', error);
      res.status(500).json({ error: 'Failed to update product inventory' });
    }
  });

  // ====== PRODUCT PRICES MANAGEMENT ROUTES ======

  // Get all prices for a product
  app.get('/api/products/:productId/prices', async (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      if (isNaN(productId)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }

      const prices = await storage.productPrices.getProductPricesWithCurrency(productId);
      
      // Return prices as whole amounts (no conversion needed)
      res.json(prices);
    } catch (error) {
      console.error('Error fetching product prices:', error);
      res.status(500).json({ error: 'Failed to fetch product prices' });
    }
  });

  // Create or update product prices
  app.post('/api/products/:productId/prices', async (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      if (isNaN(productId)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }

      const prices = req.body.prices;
      if (!Array.isArray(prices)) {
        return res.status(400).json({ error: 'Prices must be an array' });
      }

      // Store prices as decimal values
      const pricesAsDecimal = prices.map(price => ({
        currencyId: price.currencyId,
        purchasePrice: price.purchasePrice ? parseFloat(String(price.purchasePrice)) : undefined,
        sellingPrice: parseFloat(String(price.sellingPrice)),
        minSellingPrice: price.minSellingPrice ? parseFloat(String(price.minSellingPrice)) : undefined,
        priceValidFrom: price.priceValidFrom ? new Date(price.priceValidFrom) : new Date(),
        priceValidTo: price.priceValidTo ? new Date(price.priceValidTo) : null,
        isActive: price.isActive ?? true,
        createdBy: 1, // TODO: Get from auth
        updatedBy: 1, // TODO: Get from auth
      }));

      const createdPrices = await storage.productPrices.upsertProductPrices(productId, pricesAsDecimal);

      res.status(201).json(createdPrices);
    } catch (error) {
      console.error('Error creating product prices:', error);
      res.status(500).json({ error: 'Failed to create product prices' });
    }
  });

  // Delete a product price
  app.delete('/api/products/:productId/prices/:priceId', async (req, res) => {
    try {
      const priceId = parseInt(req.params.priceId);
      if (isNaN(priceId)) {
        return res.status(400).json({ error: 'Invalid price ID' });
      }

      const success = await storage.productPrices.deleteProductPrice(priceId);
      
      if (!success) {
        return res.status(404).json({ error: 'Product price not found' });
      }

      res.status(204).send();
    } catch (error) {
      console.error('Error deleting product price:', error);
      res.status(500).json({ error: 'Failed to delete product price' });
    }
  });

  // ====== PRODUCT TEMPLATE LINKING ROUTES ======

  // Link a proposal template to a product
  app.post('/api/products/:productId/templates', async (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      if (isNaN(productId)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }

      const { templateId, description } = req.body;
      if (!templateId) {
        return res.status(400).json({ error: 'Template ID is required' });
      }

      // Verify the product exists
      const product = await storage.products.getProduct(productId);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Verify the template exists
      const template = await storage.proposalTemplates.getById(parseInt(templateId));
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }

      // Find the Products taxonomy dynamically (never hardcode IDs!)
      const taxonomies = await storage.documentTaxonomy.getAll();
      const productsTaxonomy = taxonomies.find(t => t.name === 'Products' || t.linkedEntityTypes?.includes('product'));
      
      if (!productsTaxonomy) {
        return res.status(500).json({ error: 'Products document taxonomy not found. Please ensure document management is properly configured.' });
      }

      // Create a document registry entry for the template link
      const documentData = {
        name: `${template.name} - Product Specification`,
        originalName: `${template.name}.template`,
        description: description || `Product specification template for ${product.name}`,
        fileType: 'template',
        mimeType: 'application/template',
        fileSize: 0, // Template links don't have file size
        filePath: `/templates/${templateId}`,
        cloudProviderId: null,
        cloudFileId: templateId.toString(),
        cloudFileUrl: null,
        downloadUrl: null,
        taxonomyId: productsTaxonomy.id, // Dynamic lookup - production safe!
        linkedEntityType: 'product',
        linkedEntityId: productId,
        versionNumber: 1,
        versionLabel: 'v1.0',
        isCurrentVersion: true,
        parentDocumentId: null,
        uploadedBy: null, // Allow system to handle this
        customMetadata: { 
          templateId: parseInt(templateId),
          templateType: 'product-specification',
          productId: productId 
        },
        tags: ['template', 'product-specification', 'proposal']
      };

      const document = await storage.documentRegistry.create(documentData);
      
      res.status(201).json({ 
        success: true,
        documentId: document.id,
        templateId: parseInt(templateId),
        templateName: template.name,
        taxonomyId: productsTaxonomy.id,
        taxonomyName: productsTaxonomy.name,
        message: `Template "${template.name}" linked to product successfully`
      });
    } catch (error) {
      console.error('Error linking template to product:', error);
      res.status(500).json({ error: 'Failed to link template to product' });
    }
  });

  // Get comprehensive price list with product details
  app.get('/api/price-list', async (req, res) => {
    try {
      const priceList = await storage.productPrices.getPriceList();
      
      // Return prices as whole amounts (no conversion needed)
      res.json(priceList);
    } catch (error) {
      console.error('Error fetching price list:', error);
      res.status(500).json({ error: 'Failed to fetch price list' });
    }
  });

  // Export price list as PDF
  app.post('/api/price-list/export/pdf', async (req, res) => {
    try {
      const { filters } = req.body;
      const priceList = await storage.productPrices.getPriceList();
      
      // Apply filters if provided
      let filteredPriceList = priceList;
      if (filters) {
        filteredPriceList = priceList.filter(item => {
          let matches = true;
          
          // Search filter
          if (filters.search) {
            matches = matches && (
              item.productName.toLowerCase().includes(filters.search.toLowerCase()) ||
              item.productSku.toLowerCase().includes(filters.search.toLowerCase())
            );
          }
          
          // Currency filter
          if (filters.currency && filters.currency !== 'all') {
            matches = matches && item.currencyCode === filters.currency;
          }
          
          // Category filter
          if (filters.category && filters.category !== 'all') {
            matches = matches && item.categoryName === filters.category;
          }
          
          // Price range filters - Prices are stored as whole dollar amounts (not cents)
          if (filters.minPrice) {
            const priceValue = parseFloat(item.sellingPrice);
            matches = matches && priceValue >= parseFloat(filters.minPrice);
          }
          if (filters.maxPrice) {
            const priceValue = parseFloat(item.sellingPrice);
            matches = matches && priceValue <= parseFloat(filters.maxPrice);
          }
          
          return matches;
        });
      }
      
      // Generate simple text-based PDF content (for basic functionality)
      const pdfHeader = `PRICE LIST REPORT\nGenerated: ${new Date().toLocaleDateString()}\n${'='.repeat(80)}\n\n`;
      const pdfTable = filteredPriceList.map(item => {
        const name = item.productName.padEnd(25);
        const sku = item.productSku.padEnd(12);
        const currency = item.currencyCode.padEnd(4);
        const price = `${item.currencySymbol}${Number(item.sellingPrice).toFixed(2)}`.padEnd(10);
        const status = (item.isActive ? 'Active' : 'Inactive').padEnd(8);
        return `${name} ${sku} ${currency} ${price} ${status}`;
      }).join('\n');
      
      const pdfContent = pdfHeader + 
        'PRODUCT NAME             SKU          CUR  PRICE      STATUS\n' +
        '-'.repeat(80) + '\n' +
        pdfTable;
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename="price-list-${new Date().toISOString().split('T')[0]}.txt"`);
      res.send(pdfContent);
    } catch (error) {
      console.error('Error exporting price list as PDF:', error);
      res.status(500).json({ error: 'Failed to export price list as PDF' });
    }
  });

  // Export price list as Excel
  app.post('/api/price-list/export/excel', async (req, res) => {
    try {
      const { filters } = req.body;
      const priceList = await storage.productPrices.getPriceList();
      
      // Apply filters if provided
      let filteredPriceList = priceList;
      if (filters) {
        filteredPriceList = priceList.filter(item => {
          let matches = true;
          
          // Search filter
          if (filters.search) {
            matches = matches && (
              item.productName.toLowerCase().includes(filters.search.toLowerCase()) ||
              item.productSku.toLowerCase().includes(filters.search.toLowerCase())
            );
          }
          
          // Currency filter
          if (filters.currency && filters.currency !== 'all') {
            matches = matches && item.currencyCode === filters.currency;
          }
          
          // Category filter
          if (filters.category && filters.category !== 'all') {
            matches = matches && item.categoryName === filters.category;
          }
          
          // Price range filters - Prices are stored as whole dollar amounts (not cents)
          if (filters.minPrice) {
            const priceValue = parseFloat(item.sellingPrice);
            matches = matches && priceValue >= parseFloat(filters.minPrice);
          }
          if (filters.maxPrice) {
            const priceValue = parseFloat(item.sellingPrice);
            matches = matches && priceValue <= parseFloat(filters.maxPrice);
          }
          
          return matches;
        });
      }
      
      // Generate CSV content (simplified Excel format) - Prices are already in correct dollar format
      const csvHeader = 'Product Name,SKU,Category,Currency,Purchase Price,Selling Price,Min Price,Valid From,Valid To,Status\n';
      const csvContent = filteredPriceList.map(item => {
        const purchasePrice = item.purchasePrice ? Number(item.purchasePrice).toFixed(2) : 'N/A';
        const sellingPrice = Number(item.sellingPrice).toFixed(2);
        const minPrice = item.minSellingPrice ? Number(item.minSellingPrice).toFixed(2) : 'N/A';
        const validFrom = item.priceValidFrom ? new Date(item.priceValidFrom).toLocaleDateString() : 'N/A';
        const validTo = item.priceValidTo ? new Date(item.priceValidTo).toLocaleDateString() : 'No expiry';
        
        return `"${item.productName}","${item.productSku}","${item.categoryName || 'N/A'}","${item.currencyCode}","${purchasePrice}","${sellingPrice}","${minPrice}","${validFrom}","${validTo}","${item.isActive ? 'Active' : 'Inactive'}"`;
      }).join('\n');
      
      const fullCsvContent = csvHeader + csvContent;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="price-list-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(fullCsvContent);
    } catch (error) {
      console.error('Error exporting price list as Excel:', error);
      res.status(500).json({ error: 'Failed to export price list as Excel' });
    }
  });

  // ====================================
  // Currency Management API Routes
  // ====================================

  // Get all active currencies
  app.get('/api/currencies', async (req, res) => {
    try {
      const currencies = await storage.getCurrencies();
      res.json(currencies);
    } catch (error) {
      console.error('Error fetching currencies:', error);
      res.status(500).json({ error: 'Failed to fetch currencies' });
    }
  });

  // Get currency statistics - must come BEFORE /:id route
  app.get('/api/currencies/stats', async (req, res) => {
    try {
      const stats = await storage.getCurrencyStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching currency statistics:', error);
      res.status(500).json({ error: 'Failed to fetch currency statistics' });
    }
  });

  // Get default currency - must come BEFORE /:id route  
  app.get('/api/currencies/default', async (req, res) => {
    try {
      const defaultCurrency = await storage.getDefaultCurrency();
      res.json(defaultCurrency);
    } catch (error) {
      console.error('Error fetching default currency:', error);
      res.status(500).json({ error: 'Failed to fetch default currency' });
    }
  });

  // Currency conversion endpoint for reports
  app.post('/api/currencies/convert', async (req, res) => {
    try {
      const { amount, fromCurrency, toCurrency } = req.body;
      
      if (!amount || !fromCurrency || !toCurrency) {
        return res.status(400).json({ 
          error: 'Missing required fields: amount, fromCurrency, toCurrency' 
        });
      }

      const converter = new CurrencyConverter(storage);
      const convertedAmount = await converter.convertAmount(
        parseFloat(amount), 
        fromCurrency, 
        toCurrency
      );
      
      const targetCurrencySymbol = await converter.getCurrencySymbol(toCurrency);
      const formattedAmount = await converter.formatAmount(convertedAmount, toCurrency);

      res.json({
        originalAmount: parseFloat(amount),
        originalCurrency: fromCurrency,
        convertedAmount: convertedAmount,
        targetCurrency: toCurrency,
        targetSymbol: targetCurrencySymbol,
        formattedAmount: formattedAmount
      });
    } catch (error) {
      console.error('Error converting currency:', error);
      res.status(500).json({ error: 'Failed to convert currency' });
    }
  });

  // Get active currencies for currency selector
  app.get('/api/currencies/active', async (req, res) => {
    try {
      const allCurrencies = await storage.getCurrencies();
      const activeCurrencies = allCurrencies
        .filter(c => c.isActive)
        .map(c => ({
          code: c.code,
          symbol: c.symbol,
          name: c.name
        }));
      res.json(activeCurrencies);
    } catch (error) {
      console.error('Error fetching active currencies:', error);
      res.status(500).json({ error: 'Failed to fetch active currencies' });
    }
  });

  // Get currency by ID
  app.get('/api/currencies/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid currency ID' });
      }

      const currency = await storage.getCurrency(id);
      
      if (!currency) {
        return res.status(404).json({ error: 'Currency not found' });
      }

      res.json(currency);
    } catch (error) {
      console.error('Error fetching currency:', error);
      res.status(500).json({ error: 'Failed to fetch currency' });
    }
  });



  // Create new currency
  app.post('/api/currencies', async (req, res) => {
    try {
      const validationResult = insertCurrencySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid currency data',
          details: validationResult.error.errors
        });
      }

      const currencyData: InsertCurrency = {
        ...validationResult.data,
        createdBy: 1, // Default to system user - TODO: implement user context
      };

      const currency = await storage.createCurrency(currencyData);
      res.status(201).json(currency);
    } catch (error: any) {
      console.error('Error creating currency:', error);
      
      if (error.message?.includes('duplicate key') || error.code === '23505') {
        return res.status(400).json({ error: 'Currency code already exists' });
      }
      
      res.status(500).json({ error: 'Failed to create currency' });
    }
  });

  // Update currency
  app.put('/api/currencies/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid currency ID' });
      }

      const validationResult = updateCurrencySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid currency data',
          details: validationResult.error.errors
        });
      }

      const updateData: UpdateCurrency = validationResult.data;
      const currency = await storage.updateCurrency(id, updateData);
      
      if (!currency) {
        return res.status(404).json({ error: 'Currency not found' });
      }

      res.json(currency);
    } catch (error: any) {
      console.error('Error updating currency:', error);
      
      if (error.message?.includes('duplicate key') || error.code === '23505') {
        return res.status(400).json({ error: 'Currency code already exists' });
      }
      
      if (error.message?.includes('Cannot delete the default currency')) {
        return res.status(400).json({ error: error.message });
      }
      
      res.status(500).json({ error: 'Failed to update currency' });
    }
  });

  // Set default currency
  app.patch('/api/currencies/:id/set-default', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid currency ID' });
      }

      const currency = await storage.setDefaultCurrency(id);
      
      if (!currency) {
        return res.status(404).json({ error: 'Currency not found' });
      }

      res.json(currency);
    } catch (error) {
      console.error('Error setting default currency:', error);
      res.status(500).json({ error: 'Failed to set default currency' });
    }
  });

  // Delete currency (soft delete)
  app.delete('/api/currencies/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid currency ID' });
      }
      
      const success = await storage.deleteCurrency(id);
      
      if (!success) {
        return res.status(404).json({ error: 'Currency not found' });
      }
      
      res.json({ message: 'Currency deactivated successfully' });
    } catch (error: any) {
      console.error('Error deleting currency:', error);
      
      if (error.message?.includes('Cannot delete the default currency')) {
        return res.status(400).json({ error: error.message });
      }
      
      res.status(500).json({ error: 'Failed to delete currency' });
    }
  });

  // ===== MASTER DATA ROUTES =====
  
  // Account Types Routes
  app.get('/api/account-types', async (req, res) => {
    try {
      const accountTypes = await storage.accountTypes.getAllAccountTypes();
      res.json(accountTypes);
    } catch (error) {
      console.error('Error fetching account types:', error);
      res.status(500).json({ error: 'Failed to fetch account types' });
    }
  });

  app.post('/api/account-types', async (req, res) => {
    try {
      const validatedData = insertAccountTypeSchema.parse({
        ...req.body,
        createdBy: 1, // TODO: Add proper user authentication
      });
      const accountType = await storage.accountTypes.createAccountType(validatedData);
      res.status(201).json(accountType);
    } catch (error) {
      console.error('Error creating account type:', error);
      res.status(500).json({ error: 'Failed to create account type' });
    }
  });

  // Account Stages Routes
  app.get('/api/account-stages', async (req, res) => {
    try {
      const accountStages = await storage.accountStages.getAllAccountStages();
      res.json(accountStages);
    } catch (error) {
      console.error('Error fetching account stages:', error);
      res.status(500).json({ error: 'Failed to fetch account stages' });
    }
  });

  app.post('/api/account-stages', async (req, res) => {
    try {
      const validatedData = insertAccountStageSchema.parse({
        ...req.body,
        createdBy: 1, // TODO: Add proper user authentication
      });
      const accountStage = await storage.accountStages.createAccountStage(validatedData);
      res.status(201).json(accountStage);
    } catch (error) {
      console.error('Error creating account stage:', error);
      res.status(500).json({ error: 'Failed to create account stage' });
    }
  });

  // Industries Routes
  app.get('/api/industries', async (req, res) => {
    try {
      const industries = await storage.industries.getAllIndustries();
      res.json(industries);
    } catch (error) {
      console.error('Error fetching industries:', error);
      res.status(500).json({ error: 'Failed to fetch industries' });
    }
  });

  app.post('/api/industries', async (req, res) => {
    try {
      const validatedData = insertIndustrySchema.parse({
        ...req.body,
        createdBy: 1, // TODO: Add proper user authentication
      });
      const industry = await storage.industries.createIndustry(validatedData);
      res.status(201).json(industry);
    } catch (error) {
      console.error('Error creating industry:', error);
      res.status(500).json({ error: 'Failed to create industry' });
    }
  });

  // Update/Delete routes for Account Types
  app.put('/api/account-types/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateAccountTypeSchema.parse(req.body);
      const accountType = await storage.accountTypes.updateAccountType(id, validatedData);
      if (!accountType) {
        return res.status(404).json({ error: 'Account type not found' });
      }
      res.json(accountType);
    } catch (error) {
      console.error('Error updating account type:', error);
      res.status(500).json({ error: 'Failed to update account type' });
    }
  });

  app.delete('/api/account-types/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.accountTypes.deleteAccountType(id);
      if (!success) {
        return res.status(404).json({ error: 'Account type not found' });
      }
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting account type:', error);
      res.status(500).json({ error: 'Failed to delete account type' });
    }
  });

  // Update/Delete routes for Account Stages
  app.put('/api/account-stages/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateAccountStageSchema.parse(req.body);
      const accountStage = await storage.accountStages.updateAccountStage(id, validatedData);
      if (!accountStage) {
        return res.status(404).json({ error: 'Account stage not found' });
      }
      res.json(accountStage);
    } catch (error) {
      console.error('Error updating account stage:', error);
      res.status(500).json({ error: 'Failed to update account stage' });
    }
  });

  app.delete('/api/account-stages/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.accountStages.deleteAccountStage(id);
      if (!success) {
        return res.status(404).json({ error: 'Account stage not found' });
      }
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting account stage:', error);
      res.status(500).json({ error: 'Failed to delete account stage' });
    }
  });

  // Update/Delete routes for Industries
  app.put('/api/industries/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateIndustrySchema.parse(req.body);
      const industry = await storage.industries.updateIndustry(id, validatedData);
      if (!industry) {
        return res.status(404).json({ error: 'Industry not found' });
      }
      res.json(industry);
    } catch (error) {
      console.error('Error updating industry:', error);
      res.status(500).json({ error: 'Failed to update industry' });
    }
  });

  app.delete('/api/industries/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.industries.deleteIndustry(id);
      if (!success) {
        return res.status(404).json({ error: 'Industry not found' });
      }
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting industry:', error);
      res.status(500).json({ error: 'Failed to delete industry' });
    }
  });

  // ===== END MASTER DATA ROUTES =====

  // ===== GLOBAL LISTS ROUTES =====
  
  // Global Lists API Routes
  app.get('/api/global-lists', globalListsRoutes.getAllGlobalLists);
  app.get('/api/global-lists/:id', globalListsRoutes.getGlobalListById);
  app.post('/api/global-lists', globalListsRoutes.createGlobalList);
  app.patch('/api/global-lists/:id', globalListsRoutes.updateGlobalList);
  app.delete('/api/global-lists/:id', globalListsRoutes.deleteGlobalList);

  // Global List Items API Routes
  app.get('/api/global-lists/:listId/items', globalListsRoutes.getGlobalListItems);
  app.post('/api/global-lists/:listId/items', globalListsRoutes.createGlobalListItem);
  app.patch('/api/global-list-items/:id', globalListsRoutes.updateGlobalListItem);
  app.delete('/api/global-list-items/:id', globalListsRoutes.deleteGlobalListItem);

  // Combined operations
  app.get('/api/global-lists/:listId/complete', globalListsRoutes.getGlobalListWithItems);
  app.patch('/api/global-lists/items/sort-order', globalListsRoutes.updateItemsSortOrder);

  // ===== END GLOBAL LISTS ROUTES =====

  // ===== DYNAMIC OPTIONS ROUTES =====
  app.use('/', dynamicOptionsRoutes);
  // ===== END DYNAMIC OPTIONS ROUTES =====

  // ===== ACTIVITY TYPES ROUTES =====
  app.use('/api/activity-types', activityTypesRoutes);
  // ===== END ACTIVITY TYPES ROUTES =====

  // ===== ACTIVITY TEMPLATES ROUTES =====
  app.use('/api/activity-templates', activityTemplatesRoutes);
  // ===== END ACTIVITY TEMPLATES ROUTES =====

  // ===== DISCOUNT MANAGEMENT ROUTES =====
  app.use('/api/discount-management', discountManagementRoutes);
  app.use('/api/discount-management', discountApprovalRoutes);
  app.use('/api/discount-management', discountBulkApprovalRoutes);
  app.use('/api/discount-management/reports', discountReportingRoutes);
  // ===== END DISCOUNT MANAGEMENT ROUTES =====

  // ===== APPROVAL SYSTEM ROUTES =====
  app.use('/api/approvals', approvalRoutes);
  // ===== END APPROVAL SYSTEM ROUTES =====

  // ===== LEAD STAGES ROUTES =====
  app.use('/api/lead-stages', leadStagesRoutes);
  // ===== END LEAD STAGES ROUTES =====

  // ===== EMAIL INBOX ROUTES =====
  app.use('/api/inbox', inboxRouter);
  // ===== END EMAIL INBOX ROUTES =====

  // ===== EMAIL SYNC ROUTES =====
  app.use('/api/email-sync', emailSyncRouter);
  // ===== END EMAIL SYNC ROUTES =====

  // ===== EMAIL WHITELIST ROUTES =====
  app.use('/api/email-whitelist', emailWhitelistRouter);

  // EMAIL TEMPLATE ROUTES
  app.use('/api/email-templates', emailTemplatesRouter);
  // ===== END EMAIL WHITELIST ROUTES =====

  // ===== LEAD PROGRESSION ROUTES =====
  app.use('/api/lead-progression', leadProgressionRoutes);
  // ===== END LEAD PROGRESSION ROUTES =====

  // ===== LEAD ASSIGNMENT ROUTES =====
  app.use('/api/lead-assignment-rules', leadAssignmentRoutes);
  // ===== END LEAD ASSIGNMENT ROUTES =====

  // ===== LEAD ASSIGNMENT HISTORY ROUTES =====
  app.use('/api/leads', leadAssignmentHistoryRouter);
  // ===== END LEAD ASSIGNMENT HISTORY ROUTES =====

  // ===== ACCOUNT OWNER ROUTES =====
  app.use('/api', accountOwnerRoutes);
  // ===== END ACCOUNT OWNER ROUTES =====

  // ===== MANUAL PROGRESSION ROUTES =====
  app.use('/api/manual-progression', manualProgressionRoutes);
  // ===== END MANUAL PROGRESSION ROUTES =====

  // ===== FOLLOWUP TASKS ROUTES =====
  app.use('/api/followup-tasks', followupTaskRoutes);
  // ===== END FOLLOWUP TASKS ROUTES =====

  // ===== REPORTS ROUTES =====
  app.use('/api/reports', reportsRoutes);
  app.use('/api/growai', growaiRoutes);
  // ===== END REPORTS ROUTES =====

  // ===== NOTIFICATION ROUTES =====
  app.use('/api/notifications', notificationRoutes);
  // ===== END NOTIFICATION ROUTES =====

  // ===== MESSAGING ROUTES =====
  app.use('/api/messages', messagingRoutes);
  // ===== END MESSAGING ROUTES =====

  // ===== ANALYTICS ROUTES =====
  app.use('/api/analytics', analyticsRoutes);
  // ===== END ANALYTICS ROUTES =====

  // ===== DASHBOARD ROUTES =====
  app.use('/api/dashboard', dashboardRoutes);
  // ===== END DASHBOARD ROUTES =====

  // ===== QUOTE MANAGEMENT ROUTES =====
  app.use('/api', quoteRoutes);
  // ===== END QUOTE MANAGEMENT ROUTES =====

  // ===== RBAC MANAGEMENT ROUTES =====
  app.use('/api/rbac', rbacRoutes);
  app.use('/api/report-permissions', reportPermissionsRoutes);
  // ===== END RBAC MANAGEMENT ROUTES =====
  
  // ===== PDF GENERATION ROUTES =====
  app.use('/api/proposals', pdfGenerationRoutes);
  // ===== END PDF GENERATION ROUTES =====



  // ===== SWAGGER API DOCUMENTATION =====
  const { setupSwagger } = await import("./config/swagger");
  setupSwagger(app);
  
  // Serve the API test page
  app.get('/api-test', (req, res) => {
    res.sendFile(path.join(process.cwd(), 'server', 'swagger-test.html'));
  });
  // ===== END SWAGGER API DOCUMENTATION =====

  // ===== DOCUMENT MANAGEMENT ROUTES =====
  app.use('/api/document-management', documentManagementRoutes);
  app.use('/api/cloud-storage', cloudStorageTestingRoutes);
  // ===== END DOCUMENT MANAGEMENT ROUTES =====
  
  // ===== ADVANCED FIND ROUTES =====
  app.use('/api/advanced-find', advancedFindRoutes);
  // ===== END ADVANCED FIND ROUTES =====

  // ===== GOOGLE OAUTH ROUTES =====
  const googleOAuthRoutes = await import("./routes/google-oauth-routes");
  app.use('/api', googleOAuthRoutes.default);
  // ===== END GOOGLE OAUTH ROUTES =====

  // OAuth callback route for Google Drive integration
  app.get("/auth/google/callback", async (req, res) => {
    const { code, error } = req.query;
    
    if (error) {
      // OAuth error - redirect with error message
      return res.send(`
        <html>
          <head><title>OAuth Error</title></head>
          <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
            <div style="text-align: center;">
              <h2 style="color: #d73502;">OAuth Authentication Failed</h2>
              <p>Error: ${error}</p>
              <p>Please close this window and try again.</p>
              <button onclick="window.close()" style="background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer;">Close Window</button>
            </div>
          </body>
        </html>
      `);
    }

    if (code) {
      // Success - provide the authorization code for manual entry
      return res.send(`
        <html>
          <head><title>OAuth Success</title></head>
          <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
            <div style="text-align: center;">
              <h2 style="color: #28a745;">OAuth Authentication Successful!</h2>
              <p>Copy the authorization code below and paste it into the LeadNexus configuration form:</p>
              <div style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 5px; padding: 15px; margin: 20px 0; word-break: break-all; font-family: monospace;">
                ${code}
              </div>
              <button onclick="navigator.clipboard.writeText('${code}')" style="background: #28a745; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Copy Code</button>
              <button onclick="window.close()" style="background: #6c757d; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Close Window</button>
            </div>
            <script>
              // Auto-copy to clipboard
              navigator.clipboard.writeText('${code}').then(() => {
                console.log('Authorization code copied to clipboard');
              });
            </script>
          </body>
        </html>
      `);
    }

    // No code or error - unexpected state
    return res.send(`
      <html>
        <head><title>OAuth Incomplete</title></head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
          <div style="text-align: center;">
            <h2 style="color: #fd7e14;">OAuth Flow Incomplete</h2>
            <p>No authorization code received. Please try the OAuth process again.</p>
            <button onclick="window.close()" style="background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer;">Close Window</button>
          </div>
        </body>
      </html>
    `);
  });

  // Object storage endpoints for file uploads
  app.post('/api/objects/upload', async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error generating upload URL:', error);
      res.status(500).json({ error: 'Failed to generate upload URL' });
    }
  });

  // Serve public assets
  app.get('/public-objects/:filePath(*)', async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error('Error searching for public object:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
