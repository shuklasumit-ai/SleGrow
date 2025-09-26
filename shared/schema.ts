import { pgTable, text, serial, integer, boolean, timestamp, jsonb, numeric, date, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Reports system tables
export const reportCategories = pgTable("report_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  icon: text("icon").default("BarChart3"),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  categoryId: integer("category_id").references(() => reportCategories.id).notNull(),
  reportType: text("report_type").notNull(), // "system", "custom"
  queryConfig: jsonb("query_config").notNull(), // SQL query configuration and parameters
  chartConfig: jsonb("chart_config"), // Chart visualization configuration
  filtersConfig: jsonb("filters_config"), // Available filters and their types
  isPublic: boolean("is_public").default(true),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const reportBookmarks = pgTable("report_bookmarks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reportSchedules = pgTable("report_schedules", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  frequency: text("frequency").notNull(), // "daily", "weekly", "monthly"
  emailRecipients: jsonb("email_recipients").notNull(), // Array of email addresses
  lastSent: timestamp("last_sent"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Report permissions table for granular report access control
export const reportPermissions = pgTable("report_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").references(() => roles.id).notNull(),
  reportId: integer("report_id").references(() => reports.id).notNull(),
  canAccess: boolean("can_access").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// GrowAI Configuration table for LLM settings
export const growaiConfigurations = pgTable("growai_configurations", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").default(1), // Future multi-tenant support
  provider: text("provider").notNull(), // "openai", "anthropic", "gemini", "perplexity"
  apiKey: text("api_key").notNull(),
  model: text("model"), // Specific model like "gpt-4o", "claude-sonnet-4-20250514", etc.
  isActive: boolean("is_active").default(true),
  isDefault: boolean("is_default").default(false), // Only one can be default per org
  maxTokens: integer("max_tokens").default(2000),
  temperature: numeric("temperature", { precision: 3, scale: 2 }).default('0.7'),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const growaiPrompts = pgTable("growai_prompts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(), // "lead_analysis", "sales_strategy", "report_generation", "custom"
  promptTemplate: text("prompt_template").notNull(),
  systemPrompt: text("system_prompt"),
  isFavorite: boolean("is_favorite").default(false),
  isShared: boolean("is_shared").default(false), // Shared with team
  usageCount: integer("usage_count").default(0),
  lastUsed: timestamp("last_used"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const growaiInteractions = pgTable("growai_interactions", {
  id: serial("id").primaryKey(),
  configurationId: integer("configuration_id").references(() => growaiConfigurations.id).notNull(),
  promptId: integer("prompt_id").references(() => growaiPrompts.id),
  userPrompt: text("user_prompt").notNull(),
  systemPrompt: text("system_prompt"),
  aiResponse: text("ai_response").notNull(),
  tokensUsed: integer("tokens_used"),
  responseTime: integer("response_time"), // milliseconds
  contextData: jsonb("context_data"), // Lead data, report data, etc.
  rating: integer("rating"), // 1-5 user rating
  feedback: text("feedback"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Departments table for organization management
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced users table with profile and status management
export const users: any = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique(), // Optional username for login
  email: text("email").unique().notNull(),
  password: text("password"), // Nullable for invited users who haven't set password yet
  role: text("role").notNull().default("sales_person"), // admin, executive_member, sales_manager, sales_person
  
  // Profile fields
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  profilePhoto: text("profile_photo"), // URL/path to uploaded photo
  departmentId: integer("department_id").references(() => departments.id),
  managerId: integer("manager_id"), // Self-reference for manager hierarchy - will be constrained later
  
  // Status and activation
  status: text("status").default("invited"), // invited, active, inactive, suspended
  isActive: boolean("is_active").default(false),
  emailVerified: boolean("email_verified").default(false),
  lastLogin: timestamp("last_login"),
  
  // Invitation and setup tracking
  invitationToken: text("invitation_token").unique(), // For email invitation links
  invitationSentAt: timestamp("invitation_sent_at"),
  invitationAcceptedAt: timestamp("invitation_accepted_at"),
  profileCompletedAt: timestamp("profile_completed_at"),
  adminApprovedAt: timestamp("admin_approved_at"),
  adminApprovedBy: integer("admin_approved_by"), // Reference to users.id - constrained later
  
  // Password reset
  passwordResetToken: text("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  
  createdBy: integer("created_by"), // Reference to users.id - constrained later
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User invitations tracking table
export const userInvitations = pgTable("user_invitations", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  role: text("role").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  departmentId: integer("department_id").references(() => departments.id),
  managerId: integer("manager_id"), // Reference to users.id - constrained later
  invitationToken: text("invitation_token").notNull().unique(),
  status: text("status").default("pending"), // pending, accepted, expired, cancelled
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  invitedBy: integer("invited_by").notNull(), // Reference to users.id - constrained later
  createdAt: timestamp("created_at").defaultNow(),
});

// Currencies table for multi-currency support
export const currencies = pgTable("currencies", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // ISO 4217 currency codes (USD, EUR, GBP, etc.)
  name: text("name").notNull(), // Full currency name (US Dollar, Euro, etc.)
  symbol: text("symbol").notNull(), // Currency symbol ($, €, £, etc.)
  isDefault: boolean("is_default").default(false), // Only one default currency allowed
  isActive: boolean("is_active").default(true),
  decimalPlaces: integer("decimal_places").default(2), // Number of decimal places
  createdBy: integer("created_by"), // Reference to users.id - constrained later
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema exports for departments
export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
});

// Schema exports for currencies
export const insertCurrencySchema = createInsertSchema(currencies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateCurrencySchema = createInsertSchema(currencies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial();

// Schema exports for users
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Schema for user profile updates (after invitation acceptance)
export const updateUserProfileSchema = createInsertSchema(users).pick({
  firstName: true,
  lastName: true,
  phone: true,
  profilePhoto: true,
  departmentId: true,
}).extend({
  password: z.string().min(8).optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
  if (data.password && data.password !== data.confirmPassword) {
    return false;
  }
  return true;
}, "Passwords don't match");

// Schema specifically for invitation acceptance (no password confirmation validation)
export const acceptInvitationSchema = createInsertSchema(users).pick({
  firstName: true,
  lastName: true,
  phone: true,
  profilePhoto: true,
  departmentId: true,
}).extend({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

// Schema for admin user creation
export const createUserByAdminSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  role: z.enum(["admin", "executive_member", "sales_manager", "sales_person"]),
  departmentId: z.number().optional(),
  managerId: z.number().optional(),
});

// Teams table for team management
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  ownerId: integer("owner_id").notNull(), // Team owner/creator - Reference to users.id
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").notNull(), // Reference to users.id
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Team memberships table for tracking team members
export const teamMemberships = pgTable("team_memberships", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").references(() => teams.id).notNull(),
  userId: integer("user_id").notNull(), // Reference to users.id
  role: text("role").default("member"), // owner, admin, member
  addedBy: integer("added_by").notNull(), // Reference to users.id
  addedAt: timestamp("added_at").defaultNow(),
  removedBy: integer("removed_by"), // Reference to users.id
  removedAt: timestamp("removed_at"),
  isActive: boolean("is_active").default(true),
});

// Team membership logs for audit trail
export const teamMembershipLogs = pgTable("team_membership_logs", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").references(() => teams.id).notNull(),
  userId: integer("user_id").notNull(), // Reference to users.id
  action: text("action").notNull(), // added, removed, role_changed
  previousRole: text("previous_role"),
  newRole: text("new_role"),
  performedBy: integer("performed_by").notNull(), // Reference to users.id
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Email template categories for organization
export const emailTemplateCategories = pgTable("email_template_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Email templates for marketing and communication
export const emailTemplates = pgTable("email_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  htmlContent: text("html_content").notNull(), // HTML version of the template
  textContent: text("text_content"), // Plain text version (optional)
  categoryId: integer("category_id").references(() => emailTemplateCategories.id),
  
  // Dynamic field placeholders - will store array of available fields
  availableFields: jsonb("available_fields"), // {leads: ["name", "email", "company"], accounts: ["companyName", "industry"], contacts: ["firstName", "lastName"]}
  
  // Visibility and access control
  isPublic: boolean("is_public").default(false), // Public templates visible to all users
  isActive: boolean("is_active").default(true),
  
  // Metadata
  createdBy: integer("created_by").references(() => users.id).notNull(),
  lastModifiedBy: integer("last_modified_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema for user invitations
export const insertUserInvitationSchema = createInsertSchema(userInvitations).omit({
  id: true,
  createdAt: true,
});

// Team schemas
export const insertTeamSchema = createInsertSchema(teams).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTeamMembershipSchema = createInsertSchema(teamMemberships).omit({
  id: true,
  addedAt: true,
});

export const insertTeamMembershipLogSchema = createInsertSchema(teamMembershipLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Department = typeof departments.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
export type AcceptInvitation = z.infer<typeof acceptInvitationSchema>;
export type CreateUserByAdmin = z.infer<typeof createUserByAdminSchema>;
export type InsertUserInvitation = z.infer<typeof insertUserInvitationSchema>;
export type UserInvitation = typeof userInvitations.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type Team = typeof teams.$inferSelect;
export type InsertTeamMembership = z.infer<typeof insertTeamMembershipSchema>;
export type TeamMembership = typeof teamMemberships.$inferSelect;
export type InsertTeamMembershipLog = z.infer<typeof insertTeamMembershipLogSchema>;
export type TeamMembershipLog = typeof teamMembershipLogs.$inferSelect;
export type InsertCurrency = z.infer<typeof insertCurrencySchema>;
export type UpdateCurrency = z.infer<typeof updateCurrencySchema>;
export type Currency = typeof currencies.$inferSelect;

export const leadForms = pgTable("lead_forms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  fields: jsonb("fields").notNull(),
  style: jsonb("style").notNull(),
  isActive: boolean("is_active").default(false),
  submissions: integer("submissions").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  leadId: text("lead_id").unique(), // Custom lead ID format
  leadName: text("lead_name"), // Lead name (different from contact name)
  name: text("name").notNull(), // Contact name
  company: text("company"), // Company name (for display/legacy)
  companyId: integer("company_id").references(() => accounts.id), // Reference to accounts table
  position: text("position"),
  email: text("email").notNull(),
  phone: text("phone"),
  status: text("status").default('new'),
  value: integer("value").default(0),
  source: text("source").default('manual'),
  referrer: text("referrer"),
  formData: jsonb("form_data"),
  associatedProducts: jsonb("associated_products"), // Products associated with this lead
  assignedTo: integer("assigned_to").references(() => users.id), // Lead assignment to user
  assignedAt: timestamp("assigned_at"), // When lead was assigned
  assignedBy: integer("assigned_by").references(() => users.id), // Who assigned the lead
  assignmentRuleId: integer("assignment_rule_id"), // Which rule assigned this lead
  leadOwner: integer("lead_owner").references(() => users.id), // Lead owner (creator)
  
  // Lead stage management
  currentStageId: integer("current_stage_id").references(() => leadStages.id), // Current lead stage
  stageSetAt: timestamp("stage_set_at"), // When stage was last updated
  stageSetBy: integer("stage_set_by").references(() => users.id), // Who set the stage
  expectedClosureDate: date("expected_closure_date"), // Expected closure date for non-end stages
  
  // Lead progression tracking (independent of phases/stages configuration)
  progressionStarted: boolean("progression_started").default(false), // Whether progression has been initiated
  progressionStartedAt: timestamp("progression_started_at"), // When progression was started
  progressionStartedBy: integer("progression_started_by").references(() => users.id), // Who started progression
  
  // Lead closure fields
  closureStatus: text("closure_status"), // won, lost
  closureReason: text("closure_reason"), // Reason for closure
  closureNotes: text("closure_notes"), // Additional closure notes
  closedAt: timestamp("closed_at"), // When lead was closed
  closedBy: integer("closed_by").references(() => users.id), // Who closed the lead
  
  lastContact: timestamp("last_contact"),
  nextFollowUp: timestamp("next_follow_up"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertLeadFormSchema = createInsertSchema(leadForms).omit({
  id: true,
  submissions: true,
  createdAt: true,
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
});

export type InsertLeadForm = z.infer<typeof insertLeadFormSchema>;
export type LeadForm = typeof leadForms.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leads.$inferSelect;

// Dynamic Lead Management System - Custom Field Management

// Field groups for organizing custom fields
export const fieldGroups = pgTable("field_groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Custom field definitions with type safety and validation
export const customFieldDefinitions = pgTable("custom_field_definitions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // Field identifier (camelCase)
  label: text("label").notNull(), // Display label
  description: text("description"),
  fieldType: text("field_type").notNull(), // text, number, date, email, phone, dropdown, multiselect, boolean
  validationRules: jsonb("validation_rules"), // {required, minLength, maxLength, pattern, options, etc.}
  defaultValue: text("default_value"),
  isRequired: boolean("is_required").default(false),
  isSearchable: boolean("is_searchable").default(true),
  isFilterable: boolean("is_filterable").default(true),
  fieldGroupId: integer("field_group_id").references(() => fieldGroups.id),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Custom Lead Forms - User-created forms with display rules and custom layouts
export const customLeadForms = pgTable("custom_lead_forms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  slug: text("slug").notNull().unique(), // URL-friendly identifier
  
  // Display Rules (currently supporting industry-based visibility)
  displayRules: jsonb("display_rules"), // {industry: ["Technology", "Healthcare"], ...}
  
  // Form configuration
  isActive: boolean("is_active").default(true),
  
  // Styling and branding
  styling: jsonb("styling"), // {colors, fonts, layout preferences}
  
  // Metadata
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Form Sections - Organize fields into logical sections
export const customFormSections = pgTable("custom_form_sections", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").references(() => customLeadForms.id).notNull(),
  name: text("name").notNull(), // e.g., "Contact Information", "Company Details"
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
  isCollapsible: boolean("is_collapsible").default(false),
  isCollapsedByDefault: boolean("is_collapsed_by_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Form Fields - Individual fields or field groups within sections
export const customFormFields = pgTable("custom_form_fields", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").references(() => customLeadForms.id).notNull(),
  sectionId: integer("section_id").references(() => customFormSections.id),
  
  // Field can reference either a custom field definition OR field group
  fieldDefinitionId: integer("field_definition_id").references(() => customFieldDefinitions.id),
  fieldGroupId: integer("field_group_id").references(() => fieldGroups.id),
  
  // Form-specific field properties
  isRequired: boolean("is_required").default(false),
  isVisible: boolean("is_visible").default(true),
  placeholder: text("placeholder"),
  helpText: text("help_text"),
  
  // Form-specific validation rules (overrides field definition defaults)
  formValidationRules: jsonb("form_validation_rules"),
  
  // Layout properties
  sortOrder: integer("sort_order").default(0),
  width: text("width").default("full"), // "full", "half", "third", "quarter"
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Form Submissions - Capture data from custom lead forms
export const customFormSubmissions = pgTable("custom_form_submissions", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").references(() => customLeadForms.id).notNull(),
  leadId: integer("lead_id").references(() => leads.id), // Created lead from submission
  
  // Submission data and metadata
  submissionData: jsonb("submission_data").notNull(), // All form field values
  submissionSource: text("submission_source").default("web"), // "web", "api", "embed"
  submitterIp: text("submitter_ip"),
  submitterUserAgent: text("submitter_user_agent"),
  
  // Processing status
  status: text("status").default("new"), // "new", "processed", "error"
  processingNotes: text("processing_notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Hybrid approach: Searchable custom field values with proper indexing
export const leadCustomValues = pgTable("lead_custom_values", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  fieldDefinitionId: integer("field_definition_id").references(() => customFieldDefinitions.id).notNull(),
  // Type-specific columns for fast searching
  valueText: text("value_text"), // For text, email, phone, dropdown values
  valueNumber: numeric("value_number", { precision: 15, scale: 2 }), // For numbers, currency
  valueDate: date("value_date"), // For date fields
  valueBoolean: boolean("value_boolean"), // For boolean fields
  valueJson: jsonb("value_json"), // For complex data (multiselect, arrays)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced leads table to support custom fields
export const enhancedLeads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company"),
  position: text("position"),
  email: text("email").notNull(),
  phone: text("phone"),
  status: text("status").default('new'),
  value: integer("value").default(0),
  source: text("source").default('manual'),
  referrer: text("referrer"),
  formData: jsonb("form_data"), // Legacy form submissions
  customFieldHash: text("custom_field_hash"), // Hash for quick lookups
  lastContact: timestamp("last_contact"),
  nextFollowUp: timestamp("next_follow_up"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schemas for custom field management
export const insertFieldGroupSchema = createInsertSchema(fieldGroups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomFieldDefinitionSchema = createInsertSchema(customFieldDefinitions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadCustomValueSchema = createInsertSchema(leadCustomValues).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types for custom field system
export type InsertFieldGroup = z.infer<typeof insertFieldGroupSchema>;
export type FieldGroup = typeof fieldGroups.$inferSelect;
export type InsertCustomFieldDefinition = z.infer<typeof insertCustomFieldDefinitionSchema>;
export type CustomFieldDefinition = typeof customFieldDefinitions.$inferSelect;

export type InsertLeadCustomValue = z.infer<typeof insertLeadCustomValueSchema>;
export type LeadCustomValue = typeof leadCustomValues.$inferSelect;

// Email Provider and Domain Management Tables
export const domains = pgTable("domains", {
  id: serial("id").primaryKey(),
  domain: text("domain").notNull().unique(),
  isActive: boolean("is_active").default(true),
  isVerified: boolean("is_verified").default(false),
  spfRecord: text("spf_record"),
  dkimRecord: text("dkim_record"),
  dkimSelector: text("dkim_selector"), // Store discovered or user-provided DKIM selector
  dmarcRecord: text("dmarc_record"),
  verificationStatus: jsonb("verification_status"), // {spf: boolean, dkim: boolean, dmarc: boolean}
  lastChecked: timestamp("last_checked"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const emailProviders = pgTable("email_providers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'google_workspace', 'office365', 'zoho', 'gmail', 'outlook', 'custom_smtp'
  isActive: boolean("is_active").default(true),
  configuration: jsonb("configuration").notNull(), // Provider-specific config
  defaultAccount: text("default_account"), // Default email account
  testStatus: text("test_status").default('pending'), // 'pending', 'success', 'failed'
  testResults: jsonb("test_results"), // Test results and error messages
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const emailAccounts = pgTable("email_accounts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  fromName: text("from_name"), // Display name for outgoing emails
  domainId: integer("domain_id").references(() => domains.id),
  providerId: integer("provider_id").references(() => emailProviders.id),
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true),
  credentials: jsonb("credentials"), // Encrypted credentials for the account
  lastUsed: timestamp("last_used"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema exports for email system
export const insertDomainSchema = createInsertSchema(domains).omit({
  id: true,
  createdAt: true,
});

export const insertEmailProviderSchema = createInsertSchema(emailProviders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmailAccountSchema = createInsertSchema(emailAccounts).omit({
  id: true,
  createdAt: true,
});

export type InsertDomain = z.infer<typeof insertDomainSchema>;
export type Domain = typeof domains.$inferSelect;
export type InsertEmailProvider = z.infer<typeof insertEmailProviderSchema>;
export type EmailProvider = typeof emailProviders.$inferSelect;
export type InsertEmailAccount = z.infer<typeof insertEmailAccountSchema>;
export type EmailAccount = typeof emailAccounts.$inferSelect;

// Audit Log System
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(), // 'create', 'read', 'update', 'delete', 'login', 'logout', 'test_email', etc.
  entity: text("entity").notNull(), // 'user', 'lead', 'domain', 'email_provider', 'email_account', 'auth', etc.
  entityId: text("entity_id"), // ID of the affected entity (as string for flexibility)
  details: jsonb("details"), // Additional details about the action
  oldValues: jsonb("old_values"), // Previous values before update
  newValues: jsonb("new_values"), // New values after update
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  isArchived: boolean("is_archived").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;

// Email Inbox System - CRM-Only Email Management
export const emailMessages = pgTable("email_messages", {
  id: serial("id").primaryKey(),
  threadId: text("thread_id"), // For email conversation threading
  
  // Email content
  subject: text("subject").notNull(),
  body: text("body"), // Plain text content
  htmlBody: text("html_body"), // HTML content
  
  // Sender/Receiver information
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name"),
  toEmails: text("to_emails").array().notNull(), // Array of recipient emails
  ccEmails: text("cc_emails").array(), // CC recipients
  bccEmails: text("bcc_emails").array(), // BCC recipients
  
  // CRM Integration - RESTRICTED to CRM contacts only
  userId: integer("user_id").references(() => users.id), // Internal user involved
  contactId: integer("contact_id").references(() => contacts.id), // CRM contact involved
  leadId: integer("lead_id").references(() => leads.id), // Associated lead if any
  
  // Email metadata
  direction: text("direction").notNull(), // 'sent', 'received'
  status: text("status").default('unread'), // 'unread', 'read', 'archived', 'deleted'
  priority: text("priority").default('normal'), // 'low', 'normal', 'high'
  
  // Provider information (future enhancement)
  // emailAccountId: integer("email_account_id").references(() => emailAccounts.id),
  // providerId: integer("provider_id").references(() => emailProviders.id),
  
  // Timestamps
  sentAt: timestamp("sent_at"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Email attachments table
export const emailAttachments = pgTable("email_attachments", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").references(() => emailMessages.id).notNull(),
  filename: text("filename").notNull(),
  fileSize: integer("file_size"), // File size in bytes
  mimeType: text("content_type"), // Database uses content_type
  contentId: text("content_id"), // For inline attachments
  filePath: text("file_path"), // Storage path for uploaded files
  isInline: boolean("is_inline").default(false), // Whether attachment is inline
  createdAt: timestamp("created_at").defaultNow(),
});

// Email drafts table for composition
export const emailDrafts = pgTable("email_drafts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  subject: text("subject"),
  body: text("body"),
  htmlBody: text("html_body"),
  toEmails: text("to_emails").array().notNull(),
  ccEmails: text("cc_emails").array(),
  bccEmails: text("bcc_emails").array(),
  priority: text("priority").default('normal'),
  isScheduled: boolean("is_scheduled").default(false),
  scheduledAt: timestamp("scheduled_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema exports for email inbox system
export const insertEmailMessageSchema = createInsertSchema(emailMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmailAttachmentSchema = createInsertSchema(emailAttachments).omit({
  id: true,
  createdAt: true,
});

export const insertEmailDraftSchema = createInsertSchema(emailDrafts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type exports for email inbox system
export type InsertEmailMessage = z.infer<typeof insertEmailMessageSchema>;
export type EmailMessage = typeof emailMessages.$inferSelect;
export type InsertEmailAttachment = z.infer<typeof insertEmailAttachmentSchema>;
export type EmailAttachment = typeof emailAttachments.$inferSelect;
export type InsertEmailDraft = z.infer<typeof insertEmailDraftSchema>;
export type EmailDraft = typeof emailDrafts.$inferSelect;

// Email Whitelist table for CRM policy management
export const emailWhitelist = pgTable("email_whitelist", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'email' or 'domain'
  email: text("email"), // For email-specific entries
  domain: text("domain"), // For domain-wide entries
  description: text("description"), // Optional description
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEmailWhitelistSchema = createInsertSchema(emailWhitelist);
export type InsertEmailWhitelist = z.infer<typeof insertEmailWhitelistSchema>;
export type EmailWhitelist = typeof emailWhitelist.$inferSelect;

// Accounts table for B2B account management
export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  accountName: text("account_name").notNull(),
  accountType: text("account_type").notNull().default("prospect"),
  parentAccountId: integer("parent_account_id"),
  industry: text("industry"),
  companySize: text("company_size"),
  annualRevenue: integer("annual_revenue"),
  headOfficePhone: text("head_office_phone"),
  corporateEmail: text("corporate_email"),
  website: text("website"),
  country: text("country"),
  region: text("region"),
  city: text("city"),
  zipCode: text("zip_code"),
  accountTier: text("account_tier").default("C"),
  customerSegment: text("customer_segment"),
  territory: text("territory"),
  assignedAccountManager: integer("assigned_account_manager"),
  salesRegion: text("sales_region"),
  engagementScore: integer("engagement_score").default(0),
  lastContactedDate: timestamp("last_contacted_date"),
  accountStage: text("account_stage").default("prospecting"),
  numberOfContacts: integer("number_of_contacts").default(0),
  numberOfOpenOpportunities: integer("number_of_open_opportunities").default(0),
  numberOfClosedWonDeals: integer("number_of_closed_won_deals").default(0),
  paymentTerms: text("payment_terms"),
  currencyId: integer("currency_id").references(() => currencies.id),
  totalLifetimeValue: integer("total_lifetime_value").default(0),
  // Account Owner Management
  ownerId: integer("owner_id").references(() => users.id), // Current account owner
  ownerAssignedAt: timestamp("owner_assigned_at"), // When current owner was assigned
  ownerAssignedBy: integer("owner_assigned_by").references(() => users.id), // Who assigned the current owner
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contacts table for account-related contacts
export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => accounts.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  title: text("title"),
  department: text("department"),
  email: text("email"),
  phone: text("phone"),
  contactType: text("contact_type").default("business"),
  contactSource: text("contact_source").default("manual"),
  isPrimary: boolean("is_primary").default(false),
  isDecisionMaker: boolean("is_decision_maker").default(false),
  preferredContactMethod: text("preferred_contact_method").default("email"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Opportunities table for sales pipeline management
export const opportunities = pgTable("opportunities", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => accounts.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  value: integer("value").notNull().default(0),
  currencyId: integer("currency_id").references(() => currencies.id),
  stage: text("stage").default("prospecting"),
  probability: integer("probability").default(0),
  expectedCloseDate: timestamp("expected_close_date"),
  source: text("source").default("manual"),
  nextSteps: text("next_steps"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Account Activities table for tracking all interactions
export const accountActivities = pgTable("account_activities", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => accounts.id).notNull(),
  activityType: text("activity_type").notNull(),
  subject: text("subject").notNull(),
  description: text("description"),
  activityDate: timestamp("activity_date").defaultNow(),
  duration: integer("duration"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Account Owner History table for tracking ownership changes
export const accountOwnerHistory = pgTable("account_owner_history", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => accounts.id).notNull(),
  ownerId: integer("owner_id").references(() => users.id).notNull(), // Account owner
  assignedAt: timestamp("assigned_at").defaultNow(), // When owner was assigned
  removedAt: timestamp("removed_at"), // When owner was removed (null if current)
  assignedBy: integer("assigned_by").references(() => users.id).notNull(), // Who made the assignment
  removedBy: integer("removed_by").references(() => users.id), // Who removed the owner
  reason: text("reason"), // Reason for assignment/removal
  notes: text("notes"), // Additional notes
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema exports for accounts
export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

// Dashboard Widgets System Tables
export const dashboardWidgets = pgTable("dashboard_widgets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // Widget identifier (e.g., "revenue_stats", "leads_chart")
  title: text("title").notNull(), // Display title
  description: text("description"),
  category: text("category").notNull(), // "stats", "charts", "pipeline", "activities"
  componentName: text("component_name").notNull(), // React component name
  defaultConfig: jsonb("default_config"), // Default widget configuration
  queryType: text("query_type").notNull(), // "revenue", "leads", "activities", "pipeline"
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const userDashboardPreferences = pgTable("user_dashboard_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  widgetId: integer("widget_id").references(() => dashboardWidgets.id).notNull(),
  isVisible: boolean("is_visible").default(true),
  position: integer("position").default(0), // Widget order
  config: jsonb("config"), // User-specific widget configuration
  gridPosition: jsonb("grid_position"), // {row: number, col: number, width: number, height: number}
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const dashboardAnalytics = pgTable("dashboard_analytics", {
  id: serial("id").primaryKey(),
  metricType: text("metric_type").notNull(), // "revenue", "leads", "conversion", "activities"
  timeframe: text("timeframe").notNull(), // "daily", "weekly", "monthly", "yearly"
  date: date("date").notNull(),
  value: numeric("value", { precision: 15, scale: 2 }).notNull(),
  metadata: jsonb("metadata"), // Additional metric data (currency, breakdown, etc.)
  userId: integer("user_id").references(() => users.id), // For user-specific metrics
  calculatedAt: timestamp("calculated_at").defaultNow(),
});

// Schema exports for dashboard widgets
export const insertDashboardWidgetSchema = createInsertSchema(dashboardWidgets).omit({
  id: true,
  createdAt: true,
});

export const insertUserDashboardPreferenceSchema = createInsertSchema(userDashboardPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDashboardAnalyticsSchema = createInsertSchema(dashboardAnalytics).omit({
  id: true,
  calculatedAt: true,
});

// Type exports for dashboard system
export type DashboardWidget = typeof dashboardWidgets.$inferSelect;
export type InsertDashboardWidget = z.infer<typeof insertDashboardWidgetSchema>;
export type UserDashboardPreference = typeof userDashboardPreferences.$inferSelect;
export type InsertUserDashboardPreference = z.infer<typeof insertUserDashboardPreferenceSchema>;
export type DashboardAnalytics = typeof dashboardAnalytics.$inferSelect;
export type InsertDashboardAnalytics = z.infer<typeof insertDashboardAnalyticsSchema>;

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOpportunitySchema = createInsertSchema(opportunities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAccountActivitySchema = createInsertSchema(accountActivities).omit({
  id: true,
  createdAt: true,
});

export const insertAccountOwnerHistorySchema = createInsertSchema(accountOwnerHistory).omit({
  id: true,
  createdAt: true,
});

// Type exports
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type UpdateAccount = z.infer<typeof updateAccountSchema>;
export type Account = typeof accounts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;
export type InsertOpportunity = z.infer<typeof insertOpportunitySchema>;
export type Opportunity = typeof opportunities.$inferSelect;
export type InsertAccountActivity = z.infer<typeof insertAccountActivitySchema>;
export type AccountActivity = typeof accountActivities.$inferSelect;
export type InsertAccountOwnerHistory = z.infer<typeof insertAccountOwnerHistorySchema>;
export type AccountOwnerHistory = typeof accountOwnerHistory.$inferSelect;

// Master Data Management - Product Types
export const productTypes = pgTable("product_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(), // Auto-generated code
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Account Types table for account categorization
export const accountTypes = pgTable("account_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Account Stages table for account lifecycle management
export const accountStages = pgTable("account_stages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  description: text("description"),
  color: text("color").default("#3b82f6"), // Hex color for UI display
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Industries table for account industry classification
export const industries = pgTable("industries", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity Types table for activity classification
export const activityTypes = pgTable("activity_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  description: text("description"),
  color: text("color").default("#3b82f6"), // Hex color for UI display
  icon: text("icon").default("Activity"), // Icon name for UI display
  isActive: boolean("is_active").default(true),
  isSystemDefined: boolean("is_system_defined").default(false), // System-defined activities cannot be modified or deleted
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Stages table for lead lifecycle management
export const leadStages = pgTable("lead_stages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  description: text("description"),
  color: text("color").default("#3b82f6"), // Hex color for UI display
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  isBeginStage: boolean("is_begin_stage").default(false), // Only one begin stage allowed
  isEndStage: boolean("is_end_stage").default(false), // Multiple end stages allowed
  requiredActivities: jsonb("required_activities").default('[]'), // Array of activity IDs that must be completed for this stage
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProductTypeSchema = createInsertSchema(productTypes).omit({
  id: true,
  code: true, // Code is auto-generated
  createdAt: true,
  updatedAt: true,
});

export const updateProductTypeSchema = createInsertSchema(productTypes).omit({
  id: true,
  code: true, // Code cannot be updated
  createdAt: true,
  createdBy: true,
}).partial();

export type InsertProductType = z.infer<typeof insertProductTypeSchema>;
export type UpdateProductType = z.infer<typeof updateProductTypeSchema>;
export type ProductType = typeof productTypes.$inferSelect;

// Activity Types schemas
export const insertActivityTypeSchema = createInsertSchema(activityTypes).omit({
  id: true,
  code: true, // Code is auto-generated
  createdAt: true,
  updatedAt: true,
});

export const updateActivityTypeSchema = createInsertSchema(activityTypes).omit({
  id: true,
  code: true, // Code cannot be updated
  createdAt: true,
  createdBy: true,
}).partial();

export type InsertActivityType = z.infer<typeof insertActivityTypeSchema>;
export type UpdateActivityType = z.infer<typeof updateActivityTypeSchema>;
export type ActivityType = typeof activityTypes.$inferSelect;

// Lead Stages schemas
export const insertLeadStageSchema = createInsertSchema(leadStages).omit({
  id: true,
  code: true, // Code is auto-generated
  createdAt: true,
  updatedAt: true,
});

export const updateLeadStageSchema = createInsertSchema(leadStages).omit({
  id: true,
  code: true, // Code cannot be updated
  createdAt: true,
  createdBy: true,
}).partial();

export type InsertLeadStage = z.infer<typeof insertLeadStageSchema>;
export type UpdateLeadStage = z.infer<typeof updateLeadStageSchema>;
export type LeadStage = typeof leadStages.$inferSelect;



// Products table for individual product management
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(), // Auto-generated or manual
  description: text("description"),
  
  // Product categorization
  productTypeId: integer("product_type_id").references(() => productTypes.id),
  category: text("category"), // Additional flexible category field
  
  // Pricing information moved to separate product_prices table for multi-currency support
  
  // Inventory and physical details
  inventory: integer("inventory").default(0),
  weight: integer("weight"), // Weight in grams
  dimensions: jsonb("dimensions"), // {length, width, height, unit}
  
  // Status and lifecycle
  status: text("status").default("active"), // active, inactive, discontinued, out_of_stock
  isActive: boolean("is_active").default(true),
  isPhysical: boolean("is_physical").default(true), // true for physical products, false for services
  
  // Dates and tracking
  launchDate: timestamp("launch_date"),
  discontinuedDate: timestamp("discontinued_date"),
  lastStockUpdate: timestamp("last_stock_update"),
  
  // Audit fields
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  purchasePrice: z.preprocess((val) => val === '' || val === null ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
  sellingPrice: z.preprocess((val) => val === '' ? undefined : Number(val), z.number().positive()),
  minSellingPrice: z.preprocess((val) => val === '' || val === null ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
  inventory: z.preprocess((val) => val === '' ? 0 : Number(val), z.number().min(0)).optional(),
  weight: z.preprocess((val) => val === '' || val === null ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
});

export const updateProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial().extend({
  productTypeId: z.preprocess((val) => val === '' || val === null || val === undefined ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
  purchasePrice: z.preprocess((val) => val === '' || val === null ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
  sellingPrice: z.preprocess((val) => val === '' ? undefined : Number(val), z.number().positive()).optional(),
  minSellingPrice: z.preprocess((val) => val === '' || val === null ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
  inventory: z.preprocess((val) => val === '' ? 0 : Number(val), z.number().min(0)).optional(),
  weight: z.preprocess((val) => val === '' || val === null ? null : Number(val), z.union([z.number().positive(), z.null()])).optional(),
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type UpdateProduct = z.infer<typeof updateProductSchema>;
export type Product = typeof products.$inferSelect;

// Product Prices table for multi-currency pricing
export const productPrices = pgTable("product_prices", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  currencyId: integer("currency_id").references(() => currencies.id).notNull(),
  purchasePrice: numeric("purchase_price", { precision: 10, scale: 2 }), // Decimal price with 2 decimal places
  sellingPrice: numeric("selling_price", { precision: 10, scale: 2 }).notNull(), // Decimal price with 2 decimal places
  minSellingPrice: numeric("min_selling_price", { precision: 10, scale: 2 }), // Decimal price with 2 decimal places
  priceValidFrom: timestamp("price_valid_from").defaultNow(),
  priceValidTo: timestamp("price_valid_to"), // Optional expiry date for pricing
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Add unique constraint to prevent duplicate currency prices for same product
// This will be enforced at the database level through a unique constraint

export const insertProductPriceSchema = createInsertSchema(productPrices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  purchasePrice: z.number().positive().optional(),
  sellingPrice: z.number().positive(),
  minSellingPrice: z.number().positive().optional(),
});

export const updateProductPriceSchema = createInsertSchema(productPrices).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial().extend({
  purchasePrice: z.number().positive().optional(),
  sellingPrice: z.number().positive().optional(),
  minSellingPrice: z.number().positive().optional(),
});

export type InsertProductPrice = z.infer<typeof insertProductPriceSchema>;
export type UpdateProductPrice = z.infer<typeof updateProductPriceSchema>;
export type ProductPrice = typeof productPrices.$inferSelect;

// Master Data schemas - Account Types
export const insertAccountTypeSchema = createInsertSchema(accountTypes).omit({
  id: true,
  code: true,
  createdAt: true,
  updatedAt: true,
});

export const updateAccountTypeSchema = createInsertSchema(accountTypes).omit({
  id: true,
  code: true,
  createdAt: true,
  createdBy: true,
}).partial();

export type InsertAccountType = z.infer<typeof insertAccountTypeSchema>;
export type UpdateAccountType = z.infer<typeof updateAccountTypeSchema>;
export type AccountType = typeof accountTypes.$inferSelect;

// Master Data schemas - Account Stages
export const insertAccountStageSchema = createInsertSchema(accountStages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateAccountStageSchema = createInsertSchema(accountStages).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export type InsertAccountStage = z.infer<typeof insertAccountStageSchema>;
export type UpdateAccountStage = z.infer<typeof updateAccountStageSchema>;
export type AccountStage = typeof accountStages.$inferSelect;

// Master Data schemas - Industries
export const insertIndustrySchema = createInsertSchema(industries).omit({
  id: true,
  code: true,
  createdAt: true,
  updatedAt: true,
});

export const updateIndustrySchema = createInsertSchema(industries).omit({
  id: true,
  code: true,
  createdAt: true,
  createdBy: true,
}).partial();

export type InsertIndustry = z.infer<typeof insertIndustrySchema>;
export type UpdateIndustry = z.infer<typeof updateIndustrySchema>;
export type Industry = typeof industries.$inferSelect;



// Lead Forms schema exports (custom lead forms system)
export const insertCustomLeadFormSchema = createInsertSchema(customLeadForms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomFormSectionSchema = createInsertSchema(customFormSections).omit({
  id: true,
  createdAt: true,
});

export const insertCustomFormFieldSchema = createInsertSchema(customFormFields).omit({
  id: true,
  createdAt: true,
});

export const insertCustomFormSubmissionSchema = createInsertSchema(customFormSubmissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Export types for Custom Lead Forms
export type CustomLeadForm = typeof customLeadForms.$inferSelect;
export type CustomFormSection = typeof customFormSections.$inferSelect;
export type CustomFormField = typeof customFormFields.$inferSelect;
export type CustomFormSubmission = typeof customFormSubmissions.$inferSelect;

// Global Lists for dropdown field values - Admin managed lists for custom field dropdowns
export const globalLists = pgTable("global_lists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Global List Items for individual values in each list
export const globalListItems = pgTable("global_list_items", {
  id: serial("id").primaryKey(),
  listId: integer("list_id").references(() => globalLists.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  value: text("value"), // Optional custom value, defaults to name if not provided
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Global Lists schema exports
export const insertGlobalListSchema = createInsertSchema(globalLists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateGlobalListSchema = createInsertSchema(globalLists).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertGlobalListItemSchema = createInsertSchema(globalListItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateGlobalListItemSchema = createInsertSchema(globalListItems).omit({
  id: true,
  createdAt: true,
}).partial();

// Global Lists type exports
export type InsertGlobalList = z.infer<typeof insertGlobalListSchema>;
export type UpdateGlobalList = z.infer<typeof updateGlobalListSchema>;
export type GlobalList = typeof globalLists.$inferSelect;
export type InsertGlobalListItem = z.infer<typeof insertGlobalListItemSchema>;
export type UpdateGlobalListItem = z.infer<typeof updateGlobalListItemSchema>;
export type GlobalListItem = typeof globalListItems.$inferSelect;
export type InsertCustomLeadForm = z.infer<typeof insertCustomLeadFormSchema>;
export type InsertCustomFormSection = z.infer<typeof insertCustomFormSectionSchema>;
export type InsertCustomFormField = z.infer<typeof insertCustomFormFieldSchema>;
export type InsertCustomFormSubmission = z.infer<typeof insertCustomFormSubmissionSchema>;

// Email Template schemas
export const insertEmailTemplateCategorySchema = createInsertSchema(emailTemplateCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateEmailTemplateCategorySchema = createInsertSchema(emailTemplateCategories).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastModifiedBy: true,
});

export const updateEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

// Email Template types
export type InsertEmailTemplateCategory = z.infer<typeof insertEmailTemplateCategorySchema>;
export type UpdateEmailTemplateCategory = z.infer<typeof updateEmailTemplateCategorySchema>;
export type EmailTemplateCategory = typeof emailTemplateCategories.$inferSelect;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;
export type UpdateEmailTemplate = z.infer<typeof updateEmailTemplateSchema>;
export type EmailTemplate = typeof emailTemplates.$inferSelect;

// Lead Progression Flow System
// Lead Progression Phases - The 5 predefined phases in the lead progression flow
export const leadProgressionPhases = pgTable("lead_progression_phases", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // Discovery, Prospect, Nurture, Negotiation, Closure
  code: text("code").notNull().unique(), // DISCOVERY, PROSPECT, NURTURE, NEGOTIATION, CLOSURE
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
  color: text("color").default("#3b82f6"), // Hex color for UI display
  minPointsToAdvance: integer("min_points_to_advance").default(0), // Minimum points needed to advance to next phase
  isStartingPhase: boolean("is_starting_phase").default(false), // Mark which phase is the default starting phase
  isSystemDefault: boolean("is_system_default").default(false), // Mark if this is a system-defined phase
  isDeletable: boolean("is_deletable").default(true), // System default phases cannot be deleted
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Progression Activities - Activities that can be performed in each phase
export const leadProgressionActivities = pgTable("lead_progression_activities", {
  id: serial("id").primaryKey(),
  phaseId: integer("phase_id").references(() => leadProgressionPhases.id).notNull(),
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  isMandatory: boolean("is_mandatory").default(false), // Mandatory or Optional activity
  sortOrder: integer("sort_order").default(0),
  
  // Activity dependency fields
  isIndependent: boolean("is_independent").default(true), // Can be started anytime if true
  dependsOnActivityId: integer("depends_on_activity_id"), // Activity this depends on (self-reference)
  dependencyType: text("dependency_type").default("completion"), // "completion" = must be completed, "start" = must be started
  
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Progression Actions - Individual actions within activities with outcomes and points
export const leadProgressionActions = pgTable("lead_progression_actions", {
  id: serial("id").primaryKey(),
  activityId: integer("activity_id").references(() => leadProgressionActivities.id).notNull(),
  name: text("name").notNull(), // e.g., "Send Introductory Email"
  description: text("description"),
  expectedOutcome: text("expected_outcome").notNull(), // e.g., "Response Received within 3 Days"
  maxPoints: integer("max_points").default(10), // Maximum points for successful outcome
  negativePoints: integer("negative_points").default(0), // Points deducted for unsuccessful outcome
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Progression Phase-Stage Mapping - Maps which lead stages are available in each phase with scoring thresholds
export const leadProgressionPhaseStages = pgTable("lead_progression_phase_stages", {
  id: serial("id").primaryKey(),
  phaseId: integer("phase_id").references(() => leadProgressionPhases.id).notNull(),
  leadStageId: integer("lead_stage_id").references(() => leadStages.id).notNull(),
  minPointsToStage: integer("min_points_to_stage").default(0), // Minimum points needed to achieve this stage
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Progression Configuration - Global settings for the progression system
export const leadProgressionConfig = pgTable("lead_progression_config", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  value: text("value").notNull(),
  dataType: text("data_type").default("string"), // string, integer, boolean, json
  description: text("description"),
  updatedBy: integer("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// System Phase Configuration - Controls how phases are used system-wide
export const systemPhaseConfig = pgTable("system_phase_config", {
  id: serial("id").primaryKey(),
  phaseUsageMode: text("phase_usage_mode").notNull().default("system_default"), // "system_default", "custom_phases", "stages_only"
  isActive: boolean("is_active").default(true),
  description: text("description"),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =================================
// MANUAL PROGRESSION WORKFLOW SYSTEM
// =================================

// Manual Progression Configuration - Settings for manual progression workflow
export const manualProgressionConfig = pgTable("manual_progression_config", {
  id: serial("id").primaryKey(),
  isEnabled: boolean("is_enabled").default(false), // Whether manual progression is enabled
  workflowName: text("workflow_name").default("Manual Lead Progression"), // Name of the workflow
  description: text("description"), // Description of the manual progression workflow
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manual Progression Phase Setup - Phase requirements for manual progression
export const manualProgressionPhases = pgTable("manual_progression_phases", {
  id: serial("id").primaryKey(),
  phaseId: integer("phase_id").references(() => leadProgressionPhases.id).notNull(), // References existing phases
  requiredPointsToPass: integer("required_points_to_pass").default(0), // Points needed to pass this phase
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manual Progression Stage Requirements - Stage requirements within manual progression
export const manualProgressionStageRequirements = pgTable("manual_progression_stage_requirements", {
  id: serial("id").primaryKey(),
  manualPhaseId: integer("manual_phase_id").references(() => manualProgressionPhases.id).notNull(),
  leadStageId: integer("lead_stage_id").references(() => leadStages.id).notNull(),
  requirementType: text("requirement_type").notNull(), // 'points', 'activity', 'both', or 'user_decision'
  requiredPoints: integer("required_points").default(0), // Required points for this stage
  requiredActivityTypeId: integer("required_activity_type_id").references(() => activityTypes.id), // Required activity type
  requiresActivityCompletion: boolean("requires_activity_completion").default(false), // Must complete specific activity
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manual Progression Activity Scoring - Point values for different activity types in manual progression
export const manualProgressionActivityScoring = pgTable("manual_progression_activity_scoring", {
  id: serial("id").primaryKey(),
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(),
  pointsPerActivity: integer("points_per_activity").default(10), // Default points awarded per activity of this type
  maxActivitiesPerDay: integer("max_activities_per_day"), // Optional limit on activities per day
  bonusMultiplier: numeric("bonus_multiplier").default("1.0"), // Multiplier for bonus scenarios
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manual Progression Lead Tracking - Track leads using manual progression
export const manualProgressionLeadTracking = pgTable("manual_progression_lead_tracking", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  currentPhaseId: integer("current_phase_id").references(() => leadProgressionPhases.id).notNull(),
  currentStageId: integer("current_stage_id").references(() => leadStages.id),
  totalPoints: integer("total_points").default(0), // Total accumulated points
  currentPhasePoints: integer("current_phase_points").default(0), // Points in current phase
  lastActivityDate: timestamp("last_activity_date"),
  progressionStartedAt: timestamp("progression_started_at").defaultNow(),
  status: text("status").default("active"), // active, completed, paused
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manual Progression Activities - Define activities for manual progression workflow (references activity types)
export const manualProgressionActivities = pgTable("manual_progression_activities", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // User-friendly activity name
  description: text("description"), // Activity description
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(), // References master activity type
  phaseId: integer("phase_id").references(() => leadProgressionPhases.id), // Optional phase association
  stageId: integer("stage_id").references(() => leadStages.id), // Optional stage association
  pointsValue: integer("points_value").default(0), // Points awarded for completing this activity
  isRequired: boolean("is_required").default(false), // Whether this activity is required
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Manual Progression Activity Log - Track individual activities in manual progression
export const manualProgressionActivityLog = pgTable("manual_progression_activity_log", {
  id: serial("id").primaryKey(),
  leadTrackingId: integer("lead_tracking_id").references(() => manualProgressionLeadTracking.id).notNull(),
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(),
  activityName: text("activity_name").notNull(), // User-defined activity name
  description: text("description"), // Activity description
  pointsAwarded: integer("points_awarded").default(0), // Points awarded for this activity
  activityDate: timestamp("activity_date").defaultNow(),
  outcome: text("outcome"), // Activity outcome/result
  notes: text("notes"), // Additional notes
  completedBy: integer("completed_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Lead Progression Tracking - Track lead progression through phases and activities
export const leadProgressionTracking = pgTable("lead_progression_tracking", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  phaseId: integer("phase_id").references(() => leadProgressionPhases.id).notNull(),
  currentPoints: integer("current_points").default(0), // Current points accumulated in this phase
  totalPhaseScore: integer("total_phase_score").default(0), // Total score for the current phase
  totalLeadScore: integer("total_lead_score").default(0), // Total score across all phases for the lead
  status: text("status").default("active"), // active, completed, skipped
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Activity Execution - Track execution of specific activities for leads
export const leadActivityExecution = pgTable("lead_activity_execution", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  activityId: integer("activity_id").references(() => leadProgressionActivities.id).notNull(),
  phaseTrackingId: integer("phase_tracking_id").references(() => leadProgressionTracking.id).notNull(),
  status: text("status").default("pending"), // pending, in_progress, completed, skipped
  pointsEarned: integer("points_earned").default(0), // Points earned from this activity
  completedBy: integer("completed_by").references(() => users.id),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Action Execution - Track execution of specific actions within activities
export const leadActionExecution = pgTable("lead_action_execution", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  actionId: integer("action_id").references(() => leadProgressionActions.id).notNull(),
  activityExecutionId: integer("activity_execution_id").references(() => leadActivityExecution.id).notNull(),
  outcomeAchieved: boolean("outcome_achieved").default(false), // Whether the expected outcome was achieved
  pointsAwarded: integer("points_awarded").default(0), // Actual points awarded (positive or negative)
  notes: text("notes"),
  executedBy: integer("executed_by").references(() => users.id),
  executedAt: timestamp("executed_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema exports for Lead Progression system
export const insertLeadProgressionPhaseSchema = createInsertSchema(leadProgressionPhases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateLeadProgressionPhaseSchema = createInsertSchema(leadProgressionPhases).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertLeadProgressionActivitySchema = createInsertSchema(leadProgressionActivities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateLeadProgressionActivitySchema = createInsertSchema(leadProgressionActivities).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertLeadProgressionActionSchema = createInsertSchema(leadProgressionActions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateLeadProgressionActionSchema = createInsertSchema(leadProgressionActions).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

// System Phase Configuration schema
export const insertSystemPhaseConfigSchema = createInsertSchema(systemPhaseConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateSystemPhaseConfigSchema = createInsertSchema(systemPhaseConfig).omit({
  id: true,
  createdAt: true,
}).partial();

// Activity Templates - Admin-defined templates for activity reporting with custom fields
export const activityTemplates = pgTable("activity_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(),
  isDefault: boolean("is_default").default(false), // Default template for this activity type
  isSystem: boolean("is_system").default(false), // System templates cannot be deleted
  isActive: boolean("is_active").default(true),
  templateData: jsonb("template_data").$type<{
    fields: {
      id: string;
      type: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'multiselect' | 'checkbox' | 'email' | 'phone';
      label: string;
      placeholder?: string;
      required: boolean;
      options?: string[]; // For manual/static options
      dataSource?: {
        type: 'manual' | 'master_data' | 'templates' | 'global_lists';
        config?: {
          // For master_data
          entity?: 'departments' | 'users' | 'user_roles' | 'activity_types' | 'lead_stages' | 'lead_sources';
          // For templates
          templateType?: 'email_templates' | 'activity_templates' | 'lead_forms';
          // For global_lists
          listId?: number;
          // Common options
          displayField?: string;
          valueField?: string;
          filters?: Record<string, any>;
        };
      };
      defaultValue?: any;
      validation?: {
        min?: number;
        max?: number;
        pattern?: string;
      };
    }[];
    layout?: {
      columns: number;
      spacing: 'compact' | 'normal' | 'relaxed';
    };
  }>(),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity Template Actions - Actions within templates with point assignments
export const activityTemplateActions = pgTable("activity_template_actions", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => activityTemplates.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  points: integer("points").notNull().default(0),
  isRequired: boolean("is_required").default(false),
  actionType: text("action_type").notNull().default("process"), // "process" or "outcome"
  actionGroupId: text("action_group_id"), // For grouping mutually exclusive actions
  groupSelectionType: text("group_selection_type").default("single"), // "single", "multiple", "required_single"
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity Template schema exports
export const insertActivityTemplateSchema = createInsertSchema(activityTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateActivityTemplateSchema = insertActivityTemplateSchema.partial();

export const insertActivityTemplateActionSchema = createInsertSchema(activityTemplateActions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateActivityTemplateActionSchema = insertActivityTemplateActionSchema.partial();

export const insertLeadProgressionTrackingSchema = createInsertSchema(leadProgressionTracking).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadActivityExecutionSchema = createInsertSchema(leadActivityExecution).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadActionExecutionSchema = createInsertSchema(leadActionExecution).omit({
  id: true,
  createdAt: true,
});

export const insertLeadProgressionPhaseStageSchema = createInsertSchema(leadProgressionPhaseStages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateLeadProgressionPhaseStageSchema = createInsertSchema(leadProgressionPhaseStages).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

// =================================
// Manual Progression Schema Exports
// =================================

export const insertManualProgressionConfigSchema = createInsertSchema(manualProgressionConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateManualProgressionConfigSchema = createInsertSchema(manualProgressionConfig).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertManualProgressionPhaseSchema = createInsertSchema(manualProgressionPhases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateManualProgressionPhaseSchema = createInsertSchema(manualProgressionPhases).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertManualProgressionStageRequirementSchema = createInsertSchema(manualProgressionStageRequirements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateManualProgressionStageRequirementSchema = createInsertSchema(manualProgressionStageRequirements).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertManualProgressionActivityScoringSchema = createInsertSchema(manualProgressionActivityScoring).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateManualProgressionActivityScoringSchema = createInsertSchema(manualProgressionActivityScoring).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertManualProgressionLeadTrackingSchema = createInsertSchema(manualProgressionLeadTracking).omit({
  id: true,
  createdAt: true,  
  updatedAt: true,
});

export const updateManualProgressionLeadTrackingSchema = createInsertSchema(manualProgressionLeadTracking).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertManualProgressionActivitiesSchema = createInsertSchema(manualProgressionActivities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateManualProgressionActivitiesSchema = createInsertSchema(manualProgressionActivities).omit({
  id: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertManualProgressionActivityLogSchema = createInsertSchema(manualProgressionActivityLog).omit({
  id: true,
  createdAt: true,
});

// Type exports for Lead Progression system
export type InsertLeadProgressionPhase = z.infer<typeof insertLeadProgressionPhaseSchema>;
export type UpdateLeadProgressionPhase = z.infer<typeof updateLeadProgressionPhaseSchema>;
export type LeadProgressionPhase = typeof leadProgressionPhases.$inferSelect;

export type InsertLeadProgressionActivity = z.infer<typeof insertLeadProgressionActivitySchema>;
export type UpdateLeadProgressionActivity = z.infer<typeof updateLeadProgressionActivitySchema>;
export type LeadProgressionActivity = typeof leadProgressionActivities.$inferSelect;

export type InsertLeadProgressionAction = z.infer<typeof insertLeadProgressionActionSchema>;
export type UpdateLeadProgressionAction = z.infer<typeof updateLeadProgressionActionSchema>;
export type LeadProgressionAction = typeof leadProgressionActions.$inferSelect;

export type InsertLeadProgressionTracking = z.infer<typeof insertLeadProgressionTrackingSchema>;
export type LeadProgressionTracking = typeof leadProgressionTracking.$inferSelect;

export type InsertLeadActivityExecution = z.infer<typeof insertLeadActivityExecutionSchema>;
export type LeadActivityExecution = typeof leadActivityExecution.$inferSelect;

export type InsertLeadActionExecution = z.infer<typeof insertLeadActionExecutionSchema>;
export type LeadActionExecution = typeof leadActionExecution.$inferSelect;

export type InsertLeadProgressionPhaseStage = z.infer<typeof insertLeadProgressionPhaseStageSchema>;
export type UpdateLeadProgressionPhaseStage = z.infer<typeof updateLeadProgressionPhaseStageSchema>;

// Activity Templates type exports
export type InsertActivityTemplate = z.infer<typeof insertActivityTemplateSchema>;
export type UpdateActivityTemplate = z.infer<typeof updateActivityTemplateSchema>;
export type ActivityTemplate = typeof activityTemplates.$inferSelect;

export type InsertActivityTemplateAction = z.infer<typeof insertActivityTemplateActionSchema>;
export type UpdateActivityTemplateAction = z.infer<typeof updateActivityTemplateActionSchema>;
export type ActivityTemplateAction = typeof activityTemplateActions.$inferSelect;

export type LeadProgressionPhaseStage = typeof leadProgressionPhaseStages.$inferSelect;

// System Phase Configuration type exports
export type InsertSystemPhaseConfig = z.infer<typeof insertSystemPhaseConfigSchema>;
export type UpdateSystemPhaseConfig = z.infer<typeof updateSystemPhaseConfigSchema>;
export type SystemPhaseConfig = typeof systemPhaseConfig.$inferSelect;

// =================================
// Manual Progression Type Exports  
// =================================

export type InsertManualProgressionConfig = z.infer<typeof insertManualProgressionConfigSchema>;
export type UpdateManualProgressionConfig = z.infer<typeof updateManualProgressionConfigSchema>;
export type ManualProgressionConfig = typeof manualProgressionConfig.$inferSelect;

export type InsertManualProgressionPhase = z.infer<typeof insertManualProgressionPhaseSchema>;
export type UpdateManualProgressionPhase = z.infer<typeof updateManualProgressionPhaseSchema>;
export type ManualProgressionPhase = typeof manualProgressionPhases.$inferSelect;

export type InsertManualProgressionStageRequirement = z.infer<typeof insertManualProgressionStageRequirementSchema>;
export type UpdateManualProgressionStageRequirement = z.infer<typeof updateManualProgressionStageRequirementSchema>;
export type ManualProgressionStageRequirement = typeof manualProgressionStageRequirements.$inferSelect;

export type InsertManualProgressionActivityScoring = z.infer<typeof insertManualProgressionActivityScoringSchema>;
export type UpdateManualProgressionActivityScoring = z.infer<typeof updateManualProgressionActivityScoringSchema>;
export type ManualProgressionActivityScoring = typeof manualProgressionActivityScoring.$inferSelect;

export type InsertManualProgressionLeadTracking = z.infer<typeof insertManualProgressionLeadTrackingSchema>;
export type UpdateManualProgressionLeadTracking = z.infer<typeof updateManualProgressionLeadTrackingSchema>;
export type ManualProgressionLeadTracking = typeof manualProgressionLeadTracking.$inferSelect;

export type InsertManualProgressionActivities = z.infer<typeof insertManualProgressionActivitiesSchema>;
export type UpdateManualProgressionActivities = z.infer<typeof updateManualProgressionActivitiesSchema>;
export type ManualProgressionActivities = typeof manualProgressionActivities.$inferSelect;

export type InsertManualProgressionActivityLog = z.infer<typeof insertManualProgressionActivityLogSchema>;
export type ManualProgressionActivityLog = typeof manualProgressionActivityLog.$inferSelect;

// Lead Assignment Rules System
// Lead assignment rules for automatic lead assignment based on criteria
export const leadAssignmentRules = pgTable("lead_assignment_rules", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  priority: integer("priority").default(0), // Lower number = higher priority
  
  // Assignment target
  assignToUserId: integer("assign_to_user_id").references(() => users.id),
  assignToTeamId: integer("assign_to_team_id").references(() => teams.id),
  distributionType: text("distribution_type").default("user"), // "user", "team", "round_robin"
  
  // Rule conditions (JSON structure for complex criteria)
  conditions: jsonb("conditions").notNull(), // {field: "industry", operator: "equals", value: "Manufacturing"}
  
  // Business hours and time-based rules
  businessHoursOnly: boolean("business_hours_only").default(false),
  timeZone: text("time_zone").default("UTC"),
  
  // Rule stats
  rulesMatched: integer("rules_matched").default(0),
  leadsAssigned: integer("leads_assigned").default(0),
  lastTriggered: timestamp("last_triggered"),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead assignment rule conditions for building complex rule logic
export const leadAssignmentRuleConditions = pgTable("lead_assignment_rule_conditions", {
  id: serial("id").primaryKey(),
  ruleId: integer("rule_id").references(() => leadAssignmentRules.id, { onDelete: 'cascade' }).notNull(),
  
  // Condition details
  fieldName: text("field_name").notNull(), // e.g., "company", "source", "value", "industry" 
  fieldType: text("field_type").notNull(), // "text", "number", "select", "date", "boolean"
  operator: text("operator").notNull(), // "equals", "not_equals", "contains", "greater_than", "less_than", "in", "not_in"
  value: text("value"), // Single value for simple conditions
  values: jsonb("values"), // Array of values for "in"/"not_in" operators
  
  // Logical grouping
  conditionGroup: integer("condition_group").default(1), // Group conditions with AND/OR logic
  logicalOperator: text("logical_operator").default("AND"), // "AND", "OR"
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Lead assignment history for audit trail
export const leadAssignmentHistory = pgTable("lead_assignment_history", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  
  // Assignment details
  previousAssignedTo: integer("previous_assigned_to").references(() => users.id),
  newAssignedTo: integer("new_assigned_to").references(() => users.id),
  assignmentRuleId: integer("assignment_rule_id").references(() => leadAssignmentRules.id),
  
  // Assignment type and reason
  assignmentType: text("assignment_type").notNull(), // "automatic", "manual", "reassignment"
  reason: text("reason"), // Reason for assignment/reassignment
  assignedBy: integer("assigned_by").references(() => users.id), // Who made the assignment (for manual)
  
  createdAt: timestamp("created_at").defaultNow(),
});

// User assignment capacity and workload management
export const userAssignmentCapacity = pgTable("user_assignment_capacity", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  
  // Capacity settings
  maxDailyAssignments: integer("max_daily_assignments").default(10),
  maxWeeklyAssignments: integer("max_weekly_assignments").default(50),
  maxMonthlyAssignments: integer("max_monthly_assignments").default(200),
  
  // Current workload
  currentActiveLeads: integer("current_active_leads").default(0),
  
  // Availability settings
  isAvailableForAssignment: boolean("is_available_for_assignment").default(true),
  temporaryUnavailableUntil: timestamp("temporary_unavailable_until"),
  workingHours: jsonb("working_hours"), // {monday: {start: "09:00", end: "17:00"}, ...}
  
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema exports for Lead Assignment Rules
export const insertLeadAssignmentRuleSchema = createInsertSchema(leadAssignmentRules).omit({
  id: true,
  rulesMatched: true,
  leadsAssigned: true,
  lastTriggered: true,
  createdAt: true,
  updatedAt: true,
});

export const updateLeadAssignmentRuleSchema = createInsertSchema(leadAssignmentRules).omit({
  id: true,
  rulesMatched: true,
  leadsAssigned: true,
  lastTriggered: true,
  createdAt: true,
  createdBy: true,
}).partial();

export const insertLeadAssignmentRuleConditionSchema = createInsertSchema(leadAssignmentRuleConditions).omit({
  id: true,
  createdAt: true,
});

export const insertLeadAssignmentHistorySchema = createInsertSchema(leadAssignmentHistory).omit({
  id: true,
  createdAt: true,
});

export const insertUserAssignmentCapacitySchema = createInsertSchema(userAssignmentCapacity).omit({
  id: true,
  updatedAt: true,
});

export const updateUserAssignmentCapacitySchema = createInsertSchema(userAssignmentCapacity).omit({
  id: true,
  userId: true,
}).partial();

// Type exports for Lead Assignment Rules
export type InsertLeadAssignmentRule = z.infer<typeof insertLeadAssignmentRuleSchema>;
export type UpdateLeadAssignmentRule = z.infer<typeof updateLeadAssignmentRuleSchema>;
export type LeadAssignmentRule = typeof leadAssignmentRules.$inferSelect;

export type InsertLeadAssignmentRuleCondition = z.infer<typeof insertLeadAssignmentRuleConditionSchema>;
export type LeadAssignmentRuleCondition = typeof leadAssignmentRuleConditions.$inferSelect;

export type InsertLeadAssignmentHistory = z.infer<typeof insertLeadAssignmentHistorySchema>;
export type LeadAssignmentHistory = typeof leadAssignmentHistory.$inferSelect;

export type InsertUserAssignmentCapacity = z.infer<typeof insertUserAssignmentCapacitySchema>;
export type UpdateUserAssignmentCapacity = z.infer<typeof updateUserAssignmentCapacitySchema>;
export type UserAssignmentCapacity = typeof userAssignmentCapacity.$inferSelect;

// =================================
// COMPREHENSIVE QUOTE MANAGEMENT SYSTEM
// =================================

// Main quotes table
export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  quoteNumber: text("quote_number").notNull().unique(), // Auto-generated: QT-YYYYMMDD-001
  
  // Relationships
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  accountId: integer("account_id").references(() => accounts.id),
  contactId: integer("contact_id").references(() => contacts.id),
  
  // Quote details
  title: text("title").notNull(),
  description: text("description"),
  notes: text("notes"),
  
  // Status and lifecycle
  status: text("status").default("draft"), // draft, sent, viewed, accepted, rejected, expired, revised
  version: integer("version").default(1), // Quote version for revisions
  parentQuoteId: integer("parent_quote_id").references(() => quotes.id), // For revisions
  
  // Pricing totals (in cents to avoid decimal precision issues)
  subtotal: integer("subtotal").default(0), // Sum of all line items before discounts/taxes
  totalDiscount: integer("total_discount").default(0), // Total discount amount
  totalTax: integer("total_tax").default(0), // Total tax amount
  totalFees: integer("total_fees").default(0), // Total additional fees
  grandTotal: integer("grand_total").default(0), // Final total amount
  
  // Currency and pricing details
  currencyId: integer("currency_id").references(() => currencies.id).notNull(),
  exchangeRate: numeric("exchange_rate").default("1.0"), // Exchange rate at time of quote creation
  
  // Validity and terms
  validUntil: timestamp("valid_until"), // Quote expiration date
  paymentTerms: text("payment_terms").default("Net 30"), // Payment terms
  deliveryTerms: text("delivery_terms"), // Delivery/service terms
  termsAndConditions: text("terms_and_conditions"), // Custom T&C for this quote
  
  // Quote footer customization
  footerCompanyName: text("footer_company_name"),
  footerAddress: text("footer_address"),
  footerPhone: text("footer_phone"),
  footerEmail: text("footer_email"),
  
  // Customer details (snapshot at time of quote)
  customerDetails: jsonb("customer_details"), // Billing/shipping address, contact info
  
  // Quote configuration
  showPricing: boolean("show_pricing").default(true), // Whether to show pricing in quote
  allowOnlineAcceptance: boolean("allow_online_acceptance").default(true),
  requireSignature: boolean("require_signature").default(false),
  
  // Document and template settings
  templateId: integer("template_id"), // Reference to quote template (to be implemented)
  customStyling: jsonb("custom_styling"), // Custom styling overrides
  attachments: jsonb("attachments").default('[]'), // File attachments
  
  // Tracking and analytics
  viewCount: integer("view_count").default(0),
  lastViewedAt: timestamp("last_viewed_at"),
  sentAt: timestamp("sent_at"),
  acceptedAt: timestamp("accepted_at"),
  rejectedAt: timestamp("rejected_at"),
  
  // Audit trail
  createdBy: integer("created_by").references(() => users.id).notNull(),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Quote line items - products/services in the quote
export const quoteLineItems = pgTable("quote_line_items", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: 'cascade' }).notNull(),
  
  // Product reference (can be null for custom items)
  productId: integer("product_id").references(() => products.id),
  
  // Item details (for both existing products and custom items)
  itemType: text("item_type").notNull().default("product"), // product, service, custom, discount_line
  name: text("name").notNull(), // Product name or custom item name
  description: text("description"),
  sku: text("sku"), // Product SKU or custom identifier
  category: text("category"), // Product category
  
  // Quantity and units
  quantity: numeric("quantity").notNull().default("1"),
  unit: text("unit").default("each"), // each, hour, month, year, etc.
  
  // Pricing (in cents)
  unitPrice: integer("unit_price").notNull(), // Price per unit
  originalUnitPrice: integer("original_unit_price"), // Original price before discounts
  
  // Line totals
  lineSubtotal: integer("line_subtotal").notNull(), // quantity * unitPrice
  lineDiscountAmount: integer("line_discount_amount").default(0),
  lineTaxAmount: integer("line_tax_amount").default(0),
  lineTotal: integer("line_total").notNull(), // Final line total
  
  // Discounts and pricing tiers
  discountType: text("discount_type"), // percentage, fixed_amount, tiered
  discountValue: numeric("discount_value"), // Discount percentage or amount
  pricingTierId: integer("pricing_tier_id").references(() => quoteLineItemPricingTiers.id),
  
  // Product configuration
  isOptional: boolean("is_optional").default(false), // Optional line items
  isRecurring: boolean("is_recurring").default(false), // Recurring charges
  recurringPeriod: text("recurring_period"), // monthly, quarterly, annually
  recurringDuration: integer("recurring_duration"), // Number of periods
  
  // Sort order and grouping
  sortOrder: integer("sort_order").default(0),
  groupName: text("group_name"), // Group related line items
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Pricing tiers for volume-based pricing
export const quoteLineItemPricingTiers = pgTable("quote_line_item_pricing_tiers", {
  id: serial("id").primaryKey(),
  lineItemId: integer("line_item_id").references(() => quoteLineItems.id, { onDelete: 'cascade' }).notNull(),
  
  // Tier configuration
  tierName: text("tier_name").notNull(), // e.g., "Volume Discount", "Enterprise Tier"
  minQuantity: numeric("min_quantity").notNull(),
  maxQuantity: numeric("max_quantity"), // null for unlimited
  
  // Pricing for this tier
  tierUnitPrice: integer("tier_unit_price").notNull(), // Price per unit at this tier
  discountPercentage: numeric("discount_percentage"), // Discount from base price
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Quote-level discounts (separate from line item discounts)
export const quoteDiscounts = pgTable("quote_discounts", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: 'cascade' }).notNull(),
  
  // Discount details
  name: text("name").notNull(), // e.g., "Early Bird Discount", "Bulk Order Discount"
  description: text("description"),
  discountType: text("discount_type").notNull(), // percentage, fixed_amount, line_item_based
  
  // Discount calculation
  discountValue: numeric("discount_value").notNull(), // Percentage or fixed amount
  appliesTo: text("applies_to").default("subtotal"), // subtotal, specific_lines, total
  minimumAmount: integer("minimum_amount"), // Minimum order amount to qualify
  maximumDiscount: integer("maximum_discount"), // Maximum discount amount (for percentage)
  
  // Application scope
  lineItemIds: jsonb("line_item_ids").default('[]'), // Specific line items (if applicable)
  
  // Discount amount (calculated)
  discountAmount: integer("discount_amount").notNull().default(0),
  
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tax calculations for quotes
export const quoteTaxes = pgTable("quote_taxes", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: 'cascade' }).notNull(),
  
  // Tax details
  taxName: text("tax_name").notNull(), // e.g., "VAT", "Sales Tax", "GST"
  taxType: text("tax_type").notNull(), // percentage, fixed_amount, compound
  taxRate: numeric("tax_rate").notNull(), // Tax rate (percentage or fixed amount)
  
  // Tax application
  appliesTo: text("applies_to").default("subtotal"), // subtotal, after_discount, specific_lines
  lineItemIds: jsonb("line_item_ids").default('[]'), // Specific line items (if applicable)
  
  // Tax calculation
  taxableAmount: integer("taxable_amount").notNull().default(0), // Amount subject to tax
  taxAmount: integer("tax_amount").notNull().default(0), // Calculated tax amount
  
  // Geographic and regulatory
  taxJurisdiction: text("tax_jurisdiction"), // State, country, etc.
  taxCode: text("tax_code"), // Tax authority code
  
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Additional fees (shipping, handling, setup, etc.)
export const quoteFees = pgTable("quote_fees", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: 'cascade' }).notNull(),
  
  // Fee details
  feeName: text("fee_name").notNull(), // e.g., "Shipping", "Setup Fee", "Processing Fee"
  feeType: text("fee_type").notNull(), // fixed_amount, percentage, per_item, tiered
  description: text("description"),
  
  // Fee calculation
  feeValue: numeric("fee_value").notNull(), // Amount or percentage
  calculationBase: text("calculation_base").default("subtotal"), // subtotal, total, item_count
  minimumFee: integer("minimum_fee"), // Minimum fee amount
  maximumFee: integer("maximum_fee"), // Maximum fee amount
  
  // Fee amount (calculated)
  feeAmount: integer("fee_amount").notNull().default(0),
  
  // Application conditions
  conditionalRules: jsonb("conditional_rules"), // Conditions for applying fee
  
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Quote activity log (tracking quote interactions)
export const quoteActivityLog = pgTable("quote_activity_log", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: 'cascade' }).notNull(),
  
  // Activity details
  activityType: text("activity_type").notNull(), // created, sent, viewed, accepted, rejected, revised, expired
  activityDescription: text("activity_description"),
  
  // User and metadata
  userId: integer("user_id").references(() => users.id), // Internal user (can be null for external activities)
  userEmail: text("user_email"), // Email of person who performed action (for external users)
  userIP: text("user_ip"), // IP address for tracking
  
  // Additional context
  metadata: jsonb("metadata"), // Additional activity data
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Quote templates for standardized quotes
export const quoteTemplates = pgTable("quote_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  
  // Template configuration
  templateType: text("template_type").default("standard"), // standard, product_specific, industry_specific
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true),
  
  // Template content
  templateData: jsonb("template_data"), // Template structure and default values
  styling: jsonb("styling"), // Template styling configuration
  
  // Usage tracking
  usageCount: integer("usage_count").default(0),
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =================================
// QUOTE MANAGEMENT SCHEMA EXPORTS
// =================================

// Quote schemas
export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  quoteNumber: true, // Auto-generated
  version: true,
  viewCount: true,
  lastViewedAt: true,
  sentAt: true,
  acceptedAt: true,
  rejectedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const updateQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  quoteNumber: true,
  createdAt: true,
  createdBy: true,
}).partial();

// Quote line item schemas
export const insertQuoteLineItemSchema = createInsertSchema(quoteLineItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateQuoteLineItemSchema = insertQuoteLineItemSchema.partial();

// Quote pricing tier schemas
export const insertQuoteLineItemPricingTierSchema = createInsertSchema(quoteLineItemPricingTiers).omit({
  id: true,
  createdAt: true,
});

export const updateQuoteLineItemPricingTierSchema = insertQuoteLineItemPricingTierSchema.partial();

// Quote discount schemas
export const insertQuoteDiscountSchema = createInsertSchema(quoteDiscounts).omit({
  id: true,
  discountAmount: true, // Calculated field
  createdAt: true,
});

export const updateQuoteDiscountSchema = insertQuoteDiscountSchema.partial();

// Quote tax schemas
export const insertQuoteTaxSchema = createInsertSchema(quoteTaxes).omit({
  id: true,
  taxableAmount: true, // Calculated field
  taxAmount: true, // Calculated field
  createdAt: true,
});

export const updateQuoteTaxSchema = insertQuoteTaxSchema.partial();

// Quote fee schemas
export const insertQuoteFeeSchema = createInsertSchema(quoteFees).omit({
  id: true,
  feeAmount: true, // Calculated field
  createdAt: true,
});

export const updateQuoteFeeSchema = insertQuoteFeeSchema.partial();

// Quote activity log schema
export const insertQuoteActivityLogSchema = createInsertSchema(quoteActivityLog).omit({
  id: true,
  createdAt: true,
});

// Quote template schemas
export const insertQuoteTemplateSchema = createInsertSchema(quoteTemplates).omit({
  id: true,
  usageCount: true,
  createdAt: true,
  updatedAt: true,
});

export const updateQuoteTemplateSchema = insertQuoteTemplateSchema.partial();

// =================================
// QUOTE MANAGEMENT TYPE EXPORTS
// =================================

export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type UpdateQuote = z.infer<typeof updateQuoteSchema>;
export type Quote = typeof quotes.$inferSelect;

export type InsertQuoteLineItem = z.infer<typeof insertQuoteLineItemSchema>;
export type UpdateQuoteLineItem = z.infer<typeof updateQuoteLineItemSchema>;
export type QuoteLineItem = typeof quoteLineItems.$inferSelect;

export type InsertQuoteLineItemPricingTier = z.infer<typeof insertQuoteLineItemPricingTierSchema>;
export type UpdateQuoteLineItemPricingTier = z.infer<typeof updateQuoteLineItemPricingTierSchema>;
export type QuoteLineItemPricingTier = typeof quoteLineItemPricingTiers.$inferSelect;

export type InsertQuoteDiscount = z.infer<typeof insertQuoteDiscountSchema>;
export type UpdateQuoteDiscount = z.infer<typeof updateQuoteDiscountSchema>;
export type QuoteDiscount = typeof quoteDiscounts.$inferSelect;

export type InsertQuoteTax = z.infer<typeof insertQuoteTaxSchema>;
export type UpdateQuoteTax = z.infer<typeof updateQuoteTaxSchema>;
export type QuoteTax = typeof quoteTaxes.$inferSelect;

export type InsertQuoteFee = z.infer<typeof insertQuoteFeeSchema>;
export type UpdateQuoteFee = z.infer<typeof updateQuoteFeeSchema>;
export type QuoteFee = typeof quoteFees.$inferSelect;

export type InsertQuoteActivityLog = z.infer<typeof insertQuoteActivityLogSchema>;
export type QuoteActivityLog = typeof quoteActivityLog.$inferSelect;

export type InsertQuoteTemplate = z.infer<typeof insertQuoteTemplateSchema>;
export type UpdateQuoteTemplate = z.infer<typeof updateQuoteTemplateSchema>;
export type QuoteTemplate = typeof quoteTemplates.$inferSelect;

// Lead Custom Activities - User-created activities for leads using Activity Templates
export const leadCustomActivities = pgTable("lead_custom_activities", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).notNull(),
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(),
  templateId: integer("template_id").references(() => activityTemplates.id), // Optional template reference
  title: text("title").notNull(), // User-defined activity title
  description: text("description"), // User-defined activity description
  templateData: jsonb("template_data"), // Data filled in from activity template
  actionExecutionData: jsonb("action_execution_data"), // Action completion tracking data
  notes: text("notes"), // Additional notes
  status: text("status").default("pending"), // pending, in_progress, completed, cancelled
  priority: text("priority").default("medium"), // low, medium, high
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  assignedTo: integer("assigned_to").references(() => users.id), // Who is responsible for this activity
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema exports for Lead Custom Activities
export const insertLeadCustomActivitySchema = createInsertSchema(leadCustomActivities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateLeadCustomActivitySchema = insertLeadCustomActivitySchema.partial();

// Type exports for Lead Custom Activities
export type InsertLeadCustomActivity = z.infer<typeof insertLeadCustomActivitySchema>;
export type UpdateLeadCustomActivity = z.infer<typeof updateLeadCustomActivitySchema>;
export type LeadCustomActivity = typeof leadCustomActivities.$inferSelect;

// =================================
// Document Management System
// =================================

// Cloud Storage Configurations - Store API configurations for different cloud providers
export const cloudStorageConfigurations = pgTable("cloud_storage_configurations", {
  id: serial("id").primaryKey(),
  providerName: text("provider_name").notNull(), // "google_drive", "onedrive", "sharepoint", "dropbox", "box"
  providerDisplayName: text("provider_display_name").notNull(), // "Google Drive", "OneDrive", etc.
  isActive: boolean("is_active").default(false),
  isPrimary: boolean("is_primary").default(false), // Only one can be primary
  
  // API Configuration (encrypted)
  apiCredentials: jsonb("api_credentials").notNull(), // Encrypted JSON with provider-specific configs
  accessToken: text("access_token"), // Encrypted OAuth token
  refreshToken: text("refresh_token"), // Encrypted refresh token
  tokenExpiresAt: timestamp("token_expires_at"),
  
  // Folder Configuration
  rootFolderName: text("root_folder_name").notNull().default("LeadNexus_Documents"), // Top-level folder name
  rootFolderId: text("root_folder_id"), // Provider's folder ID after creation
  
  // Connection Status
  connectionStatus: text("connection_status").default("pending"), // "pending", "connected", "failed", "expired"
  lastSyncAt: timestamp("last_sync_at"),
  lastErrorMessage: text("last_error_message"),
  
  // Admin info
  configuredBy: integer("configured_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Document Taxonomy Hierarchy - Hierarchical folder structure for document organization
export const documentTaxonomy = pgTable("document_taxonomy", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  parentId: integer("parent_id").references(() => documentTaxonomy.id), // Self-reference for hierarchy
  
  // Hierarchy Information
  level: integer("level").notNull().default(0), // 0 = root, 1 = first level, etc.
  path: text("path").notNull(), // Full path like "/Proposals/Customer_Proposals"
  sortOrder: integer("sort_order").default(0),
  
  // Visual Properties
  icon: text("icon").default("Folder"), // Lucide icon name
  color: text("color").default("#3b82f6"), // Hex color for visual distinction
  
  // Cloud Storage Mapping
  cloudFolderId: text("cloud_folder_id"), // Provider's folder ID
  cloudFolderUrl: text("cloud_folder_url"), // Direct link to folder
  
  // Status
  isActive: boolean("is_active").default(true),
  isSystemDefined: boolean("is_system_defined").default(false), // System vs user-created
  isSystemProtected: boolean("is_system_protected").default(false), // Cannot be deleted/edited
  
  // Entity Linking
  linkedEntityTypes: text("linked_entity_types").array(), // ['lead', 'account', 'contact']
  
  // Metadata
  documentCount: integer("document_count").default(0), // Cached count of documents
  totalSize: integer("total_size").default(0), // Total size in bytes
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Document Registry - Metadata registry for all documents stored in cloud
export const documentRegistry = pgTable("document_registry", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  originalName: text("original_name").notNull(), // Original filename when uploaded
  description: text("description"),
  
  // File Information
  fileType: text("file_type").notNull(), // "pdf", "docx", "xlsx", "pptx", etc.
  mimeType: text("mime_type").notNull(),
  fileSize: integer("file_size").notNull(), // Size in bytes
  filePath: text("file_path").notNull(), // Storage path in cloud provider
  
  // Cloud Storage Information
  cloudProviderId: integer("cloud_provider_id").references(() => cloudStorageConfigurations.id).notNull(),
  cloudFileId: text("cloud_file_id").notNull(), // Provider's unique file ID
  cloudFileUrl: text("cloud_file_url"), // Direct access URL
  downloadUrl: text("download_url"), // Download URL (may be temporary)
  
  // Organization
  taxonomyId: integer("taxonomy_id").references(() => documentTaxonomy.id).notNull(),
  
  // Entity Relationships
  linkedEntityType: text("linked_entity_type"), // "lead", "account", "opportunity", "product", "contact"
  linkedEntityId: integer("linked_entity_id"), // ID of the linked entity
  
  // Version Control (Phase 1 Implementation)
  versionNumber: integer("version_number").default(1), // Sequential version number (1, 2, 3...)
  versionLabel: text("version_label"), // Optional label like "Draft", "Final", "Revision A"
  isCurrentVersion: boolean("is_current_version").default(true), // Only one current version per document group
  parentDocumentId: integer("parent_document_id").references(() => documentRegistry.id), // Links versions to original document
  versionCreatedBy: integer("version_created_by").references(() => users.id), // User who created this version
  versionNotes: text("version_notes"), // Description of changes made in this version
  versionCreatedAt: timestamp("version_created_at").defaultNow(), // When this version was created
  
  // Legacy Version Fields (maintained for backward compatibility)
  version: text("version").default("1.0"),
  isLatestVersion: boolean("is_latest_version").default(true),
  
  // Access Control
  accessLevel: text("access_level").default("private"), // "public", "private", "restricted"
  allowedUserIds: jsonb("allowed_user_ids"), // Array of user IDs for restricted access
  allowedTeamIds: jsonb("allowed_team_ids"), // Array of team IDs for restricted access
  
  // Tags and Metadata
  tags: jsonb("tags"), // Array of strings for tagging
  customMetadata: jsonb("custom_metadata"), // Additional metadata as key-value pairs
  
  // Status and Tracking
  status: text("status").default("active"), // "active", "archived", "deleted"
  isEncrypted: boolean("is_encrypted").default(false),
  
  // Sync Information
  lastSyncedAt: timestamp("last_synced_at"),
  cloudLastModified: timestamp("cloud_last_modified"),
  syncStatus: text("sync_status").default("synced"), // "synced", "pending", "conflict", "error"
  
  // Audit Information
  uploadedBy: integer("uploaded_by").references(() => users.id).notNull(),
  lastModifiedBy: integer("last_modified_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Document Access Log - Track document access for audit purposes
export const documentAccessLog = pgTable("document_access_log", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documentRegistry.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  
  // Access Information
  actionType: text("action_type").notNull(), // "view", "download", "edit", "share", "delete"
  accessMethod: text("access_method").default("web"), // "web", "api", "mobile"
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  
  // Context
  referenceEntity: text("reference_entity"), // Which entity context was used to access
  referenceEntityId: integer("reference_entity_id"),
  
  accessedAt: timestamp("accessed_at").defaultNow(),
});

// Document Sharing - Track document sharing configurations
export const documentSharing = pgTable("document_sharing", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documentRegistry.id).notNull(),
  
  // Sharing Configuration
  shareType: text("share_type").notNull(), // "public_link", "user_specific", "team_specific", "external_email"
  shareToken: text("share_token").unique(), // Unique token for public links
  expiresAt: timestamp("expires_at"),
  
  // Access Permissions
  permissions: jsonb("permissions").notNull(), // {read: true, download: true, edit: false}
  passwordProtected: boolean("password_protected").default(false),
  passwordHash: text("password_hash"), // For password-protected shares
  
  // Recipients (for specific shares)
  sharedWithUserIds: jsonb("shared_with_user_ids"), // Array of user IDs
  sharedWithTeamIds: jsonb("shared_with_team_ids"), // Array of team IDs
  externalEmails: jsonb("external_emails"), // Array of external email addresses
  
  // Usage Statistics
  accessCount: integer("access_count").default(0),
  lastAccessedAt: timestamp("last_accessed_at"),
  
  // Metadata
  shareMessage: text("share_message"), // Custom message when sharing
  isActive: boolean("is_active").default(true),
  
  sharedBy: integer("shared_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =================================
// Document Management Schema Exports
// =================================

export const insertCloudStorageConfigurationSchema = createInsertSchema(cloudStorageConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateCloudStorageConfigurationSchema = insertCloudStorageConfigurationSchema.partial();

export const insertDocumentTaxonomySchema = createInsertSchema(documentTaxonomy).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDocumentTaxonomySchema = insertDocumentTaxonomySchema.partial();

export const insertDocumentRegistrySchema = createInsertSchema(documentRegistry).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDocumentRegistrySchema = insertDocumentRegistrySchema.partial();

export const insertDocumentAccessLogSchema = createInsertSchema(documentAccessLog).omit({
  id: true,
  accessedAt: true,
});

export const insertDocumentSharingSchema = createInsertSchema(documentSharing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDocumentSharingSchema = insertDocumentSharingSchema.partial();

// =================================
// Document Management Type Exports
// =================================

export type InsertCloudStorageConfiguration = z.infer<typeof insertCloudStorageConfigurationSchema>;
export type UpdateCloudStorageConfiguration = z.infer<typeof updateCloudStorageConfigurationSchema>;
export type CloudStorageConfiguration = typeof cloudStorageConfigurations.$inferSelect;

export type InsertDocumentTaxonomy = z.infer<typeof insertDocumentTaxonomySchema>;
export type UpdateDocumentTaxonomy = z.infer<typeof updateDocumentTaxonomySchema>;
export type DocumentTaxonomy = typeof documentTaxonomy.$inferSelect;

export type InsertDocumentRegistry = z.infer<typeof insertDocumentRegistrySchema>;
export type UpdateDocumentRegistry = z.infer<typeof updateDocumentRegistrySchema>;
export type DocumentRegistry = typeof documentRegistry.$inferSelect;

export type InsertDocumentAccessLog = z.infer<typeof insertDocumentAccessLogSchema>;
export type DocumentAccessLog = typeof documentAccessLog.$inferSelect;

export type InsertDocumentSharing = z.infer<typeof insertDocumentSharingSchema>;
export type UpdateDocumentSharing = z.infer<typeof updateDocumentSharingSchema>;
export type DocumentSharing = typeof documentSharing.$inferSelect;

// =================================
// Upload Settings Table
// =================================

export const uploadSettings = pgTable("upload_settings", {
  id: serial("id").primaryKey(),
  maxFileSize: integer("max_file_size").notNull().default(50), // in MB
  allowedFileTypes: jsonb("allowed_file_types").notNull().default([
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'txt', 'rtf', 'odt', 'ods', 'odp',
    'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg',
    'mp4', 'avi', 'mov', 'wmv', 'mp3', 'wav',
    'zip', 'rar', '7z', 'tar', 'gz'
  ]),
  maxFilesPerUpload: integer("max_files_per_upload").notNull().default(10),
  requireDescription: boolean("require_description").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUploadSettingsSchema = createInsertSchema(uploadSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateUploadSettingsSchema = insertUploadSettingsSchema.partial();

export type InsertUploadSettings = z.infer<typeof insertUploadSettingsSchema>;
export type UpdateUploadSettings = z.infer<typeof updateUploadSettingsSchema>;
export type UploadSettings = typeof uploadSettings.$inferSelect;

// =================================
// PROPOSAL SYSTEM SCHEMA
// =================================

// Proposal templates for standardized proposal structures
export const proposalTemplates = pgTable("proposal_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  
  // Template configuration
  templateType: text("template_type").notNull().default("standard"), // standard, industry_specific, product_specific
  industry: text("industry"), // For industry-specific templates
  productCategory: text("product_category"), // For product-specific templates
  
  // Template settings
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true),
  isPublic: boolean("is_public").default(false), // Can be shared across organization
  
  // Styling configuration (JSON object with fonts, colors, layouts)
  stylingConfig: jsonb("styling_config"), // {fonts: {}, colors: {}, layout: {}}
  
  // Grid-based template design system - Multi-page support
  gridConfiguration: jsonb("grid_configuration"), // {columns: 12, rows: 8, gap: '1px'}
  gridSections: jsonb("grid_sections"), // Array of grid sections with positioning and content
  
  // Multi-page template support
  pageCount: integer("page_count").default(1), // Number of pages in template
  sharedHeaderFooter: jsonb("shared_header_footer"), // {header: {enabled: boolean, content: string}, footer: {enabled: boolean, content: string}}
  pageSettings: jsonb("page_settings"), // Per-page settings and configurations
  
  // Template metadata
  version: text("version").default("1.0"),
  tags: jsonb("tags"), // Array of tags for categorization
  
  // Usage tracking
  usageCount: integer("usage_count").default(0),
  lastUsedAt: timestamp("last_used_at"),
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Template components (individual pages/sections of proposals)
export const proposalComponents = pgTable("proposal_components", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => proposalTemplates.id, { onDelete: 'cascade' }).notNull(),
  
  // Component identification
  componentType: text("component_type").notNull(), // cover_page, cover_letter, specifications, financial_quote, special_conditions, conclusion
  name: text("name").notNull(),
  description: text("description"),
  
  // Component ordering and dependencies
  sortOrder: integer("sort_order").notNull().default(0),
  isRequired: boolean("is_required").default(true),
  isConditional: boolean("is_conditional").default(false), // Shows based on conditions
  conditions: jsonb("conditions"), // Conditions for showing this component
  
  // Template data (JSON object with component structure)
  templateData: jsonb("template_data").notNull(), // Component HTML/structure
  mergeFields: jsonb("merge_fields"), // Available merge fields for this component
  
  // Styling specific to this component
  componentStyling: jsonb("component_styling"), // Override template styling
  
  // Document format settings
  documentFormat: text("document_format").default("html"), // html, word, pdf
  pageBreak: text("page_break").default("auto"), // auto, before, after, none
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Generated proposals (instances of templates with real data)
export const proposals = pgTable("proposals", {
  id: serial("id").primaryKey(),
  proposalNumber: text("proposal_number").notNull().unique(), // Auto-generated P-YYYYMMDD-XXXX
  
  // Relationship to existing entities
  quoteId: integer("quote_id").references(() => quotes.id),
  leadId: integer("lead_id").references(() => leads.id),
  accountId: integer("account_id").references(() => accounts.id),
  templateId: integer("template_id").references(() => proposalTemplates.id).notNull(),
  
  // Proposal metadata
  title: text("title").notNull(),
  description: text("description"),
  version: text("version").default("1.0"),
  
  // Status tracking
  status: text("status").default("draft"), // draft, review, approved, sent, viewed, accepted, rejected
  
  // Document generation
  isGenerated: boolean("is_generated").default(false),
  generatedAt: timestamp("generated_at"),
  pdfPath: text("pdf_path"), // Path to generated PDF
  documentSize: integer("document_size"), // File size in bytes
  pageCount: integer("page_count"),
  
  // Client interaction
  sentAt: timestamp("sent_at"),
  viewedAt: timestamp("viewed_at"),
  viewCount: integer("view_count").default(0),
  lastViewedAt: timestamp("last_viewed_at"),
  
  // Approval workflow
  approvedAt: timestamp("approved_at"),
  approvedBy: integer("approved_by").references(() => users.id),
  rejectedAt: timestamp("rejected_at"),
  rejectedBy: integer("rejected_by").references(() => users.id),
  rejectionReason: text("rejection_reason"),
  
  // Client response
  acceptedAt: timestamp("accepted_at"),
  clientRejectedAt: timestamp("client_rejected_at"),
  clientFeedback: text("client_feedback"),
  
  // Expiration and validity
  validUntil: date("valid_until"),
  isExpired: boolean("is_expired").default(false),
  
  // Additional metadata
  notes: text("notes"),
  tags: jsonb("tags"), // Array of tags
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Component instances within generated proposals
export const proposalComponentInstances = pgTable("proposal_component_instances", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").references(() => proposals.id, { onDelete: 'cascade' }).notNull(),
  componentId: integer("component_id").references(() => proposalComponents.id).notNull(),
  
  // Instance-specific data
  renderedData: jsonb("rendered_data").notNull(), // Populated template with real data
  customizations: jsonb("customizations"), // User customizations for this instance
  
  // Ordering and display
  sortOrder: integer("sort_order").notNull(),
  isIncluded: boolean("is_included").default(true), // Whether to include in final document
  
  // Generation status
  isGenerated: boolean("is_generated").default(false),
  generatedAt: timestamp("generated_at"),
  generationErrors: jsonb("generation_errors"), // Any errors during generation
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Proposal activity log for tracking all interactions
export const proposalActivityLog = pgTable("proposal_activity_log", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").references(() => proposals.id, { onDelete: 'cascade' }).notNull(),
  
  // Activity details
  activityType: text("activity_type").notNull(), // created, updated, generated, sent, viewed, approved, rejected, accepted
  description: text("description").notNull(),
  
  // User and context
  userId: integer("user_id").references(() => users.id),
  userEmail: text("user_email"), // For external users (clients)
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  
  // Additional data
  metadata: jsonb("metadata"), // Additional context data
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Template versioning for tracking changes
export const proposalTemplateVersions = pgTable("proposal_template_versions", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => proposalTemplates.id, { onDelete: 'cascade' }).notNull(),
  
  // Version information
  versionNumber: text("version_number").notNull(),
  changeDescription: text("change_description"),
  
  // Versioned data
  templateData: jsonb("template_data").notNull(), // Complete template snapshot
  componentData: jsonb("component_data").notNull(), // All components snapshot
  
  // Version metadata
  isActive: boolean("is_active").default(false), // Only one active version per template
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// =================================
// PROPOSAL SYSTEM SCHEMA EXPORTS
// =================================

// Template schemas
export const insertProposalTemplateSchema = createInsertSchema(proposalTemplates).omit({
  id: true,
  usageCount: true,
  lastUsedAt: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  createdBy: z.number().optional().default(1) // Make optional for testing
});

export const updateProposalTemplateSchema = insertProposalTemplateSchema.partial();

// Component schemas
export const insertProposalComponentSchema = createInsertSchema(proposalComponents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateProposalComponentSchema = insertProposalComponentSchema.partial();

// Proposal schemas
export const insertProposalSchema = createInsertSchema(proposals).omit({
  id: true,
  proposalNumber: true,
  isGenerated: true,
  generatedAt: true,
  viewCount: true,
  lastViewedAt: true,
  isExpired: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  createdBy: z.number().optional().default(1) // Make optional for testing
});

export const updateProposalSchema = insertProposalSchema.partial();

// Component instance schemas
export const insertProposalComponentInstanceSchema = createInsertSchema(proposalComponentInstances).omit({
  id: true,
  isGenerated: true,
  generatedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const updateProposalComponentInstanceSchema = insertProposalComponentInstanceSchema.partial();

// Activity log schema
export const insertProposalActivityLogSchema = createInsertSchema(proposalActivityLog).omit({
  id: true,
  createdAt: true,
});

// Template version schema
export const insertProposalTemplateVersionSchema = createInsertSchema(proposalTemplateVersions).omit({
  id: true,
  createdAt: true,
});

// =================================
// PROPOSAL SYSTEM TYPE EXPORTS
// =================================

export type InsertProposalTemplate = z.infer<typeof insertProposalTemplateSchema>;
export type UpdateProposalTemplate = z.infer<typeof updateProposalTemplateSchema>;
export type ProposalTemplate = typeof proposalTemplates.$inferSelect;

export type InsertProposalComponent = z.infer<typeof insertProposalComponentSchema>;
export type UpdateProposalComponent = z.infer<typeof updateProposalComponentSchema>;
export type ProposalComponent = typeof proposalComponents.$inferSelect;

export type InsertProposal = z.infer<typeof insertProposalSchema>;
export type UpdateProposal = z.infer<typeof updateProposalSchema>;
export type Proposal = typeof proposals.$inferSelect;

export type InsertProposalComponentInstance = z.infer<typeof insertProposalComponentInstanceSchema>;
export type UpdateProposalComponentInstance = z.infer<typeof updateProposalComponentInstanceSchema>;
export type ProposalComponentInstance = typeof proposalComponentInstances.$inferSelect;

export type InsertProposalActivityLog = z.infer<typeof insertProposalActivityLogSchema>;
export type ProposalActivityLog = typeof proposalActivityLog.$inferSelect;

export type InsertProposalTemplateVersion = z.infer<typeof insertProposalTemplateVersionSchema>;
export type ProposalTemplateVersion = typeof proposalTemplateVersions.$inferSelect;

// =================================
// FOLLOWUP TASKS SYSTEM
// =================================

// Followup Tasks table for lead task management
export const followupTasks = pgTable("followup_tasks", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id, { onDelete: 'cascade' }).notNull(),
  
  // Task details
  title: text("title").notNull(),
  activityTypeId: integer("activity_type_id").references(() => activityTypes.id).notNull(),
  plannedDate: date("planned_date").notNull(),
  priority: text("priority").notNull().default("medium"), // low, medium, high
  notes: text("notes"),
  
  // Task status and management
  status: text("status").notNull().default("pending"), // pending, completed, cancelled, extended
  
  // Completion details
  completedAt: timestamp("completed_at"),
  completionComments: text("completion_comments"),
  
  // Cancellation details
  cancelledAt: timestamp("cancelled_at"),
  cancellationReason: text("cancellation_reason"),
  
  // Extension details
  originalPlannedDate: date("original_planned_date"), // Stores original date when extended
  extensionReason: text("extension_reason"),
  extendedAt: timestamp("extended_at"),
  
  // Audit fields
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Followup Tasks schemas
export const insertFollowupTaskSchema = createInsertSchema(followupTasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateFollowupTaskSchema = insertFollowupTaskSchema.partial();

// Complete task schema
export const completeFollowupTaskSchema = z.object({
  completionComments: z.string().optional(),
});

// Cancel task schema
export const cancelFollowupTaskSchema = z.object({
  cancellationReason: z.string().min(1, "Cancellation reason is required"),
});

// Extend task schema
export const extendFollowupTaskSchema = z.object({
  newPlannedDate: z.string().min(1, "New planned date is required"),
  extensionReason: z.string().min(1, "Extension reason is required"),
});

// Type exports for Followup Tasks
export type InsertFollowupTask = z.infer<typeof insertFollowupTaskSchema>;
export type UpdateFollowupTask = z.infer<typeof updateFollowupTaskSchema>;
export type FollowupTask = typeof followupTasks.$inferSelect;
export type CompleteFollowupTask = z.infer<typeof completeFollowupTaskSchema>;
export type CancelFollowupTask = z.infer<typeof cancelFollowupTaskSchema>;
export type ExtendFollowupTask = z.infer<typeof extendFollowupTaskSchema>;

// Reports system schemas
export const insertReportCategorySchema = createInsertSchema(reportCategories).omit({
  id: true,
  createdAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReportBookmarkSchema = createInsertSchema(reportBookmarks).omit({
  id: true,
  createdAt: true,
});

export const insertReportScheduleSchema = createInsertSchema(reportSchedules).omit({
  id: true,
  createdAt: true,
});

// Type exports for Reports
export type InsertReportCategory = z.infer<typeof insertReportCategorySchema>;
export type ReportCategory = typeof reportCategories.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reports.$inferSelect;
export type InsertReportBookmark = z.infer<typeof insertReportBookmarkSchema>;
export type ReportBookmark = typeof reportBookmarks.$inferSelect;
export type InsertReportSchedule = z.infer<typeof insertReportScheduleSchema>;
export type ReportSchedule = typeof reportSchedules.$inferSelect;

// Report permissions schemas
export const insertReportPermissionSchema = createInsertSchema(reportPermissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateReportPermissionSchema = insertReportPermissionSchema.partial();

// Type exports for Report Permissions
export type InsertReportPermission = z.infer<typeof insertReportPermissionSchema>;
export type UpdateReportPermission = z.infer<typeof updateReportPermissionSchema>;
export type ReportPermission = typeof reportPermissions.$inferSelect;

// GrowAI Configuration schemas
export const insertGrowaiConfigurationSchema = createInsertSchema(growaiConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateGrowaiConfigurationSchema = insertGrowaiConfigurationSchema.partial();

// GrowAI Prompt schemas
export const insertGrowaiPromptSchema = createInsertSchema(growaiPrompts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  usageCount: true,
  lastUsed: true,
});

export const updateGrowaiPromptSchema = insertGrowaiPromptSchema.partial();

// GrowAI Interaction schemas
export const insertGrowaiInteractionSchema = createInsertSchema(growaiInteractions).omit({
  id: true,
  createdAt: true,
});

// Type exports for GrowAI
export type InsertGrowaiConfiguration = z.infer<typeof insertGrowaiConfigurationSchema>;
export type UpdateGrowaiConfiguration = z.infer<typeof updateGrowaiConfigurationSchema>;
export type GrowaiConfiguration = typeof growaiConfigurations.$inferSelect;

export type InsertGrowaiPrompt = z.infer<typeof insertGrowaiPromptSchema>;
export type UpdateGrowaiPrompt = z.infer<typeof updateGrowaiPromptSchema>;
export type GrowaiPrompt = typeof growaiPrompts.$inferSelect;

export type InsertGrowaiInteraction = z.infer<typeof insertGrowaiInteractionSchema>;
export type GrowaiInteraction = typeof growaiInteractions.$inferSelect;

// =================================
// ENHANCED RBAC SYSTEM
// =================================

// System modules for permission management
export const systemModules = pgTable("system_modules", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // leads, accounts, quotes, reports, etc.
  displayName: text("display_name").notNull(), // "Lead Management", "Account Management", etc.
  description: text("description"),
  category: text("category").notNull(), // core, sales, management, administration
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Role definitions with enhanced hierarchy
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // admin, executive_member, sales_manager, sales_person
  displayName: text("display_name").notNull(), // "Administrator", "Executive Member", etc.
  description: text("description"),
  hierarchyLevel: integer("hierarchy_level").notNull(), // 1=admin, 2=executive, 3=manager, 4=sales_person
  isSystemRole: boolean("is_system_role").default(true), // Cannot be deleted
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Permission definitions for each role-module combination
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").references(() => roles.id, { onDelete: 'cascade' }).notNull(),
  moduleId: integer("module_id").references(() => systemModules.id, { onDelete: 'cascade' }).notNull(),
  
  // CRUD permissions
  canCreate: boolean("can_create").default(false),
  canRead: boolean("can_read").default(false),
  canUpdate: boolean("can_update").default(false),
  canDelete: boolean("can_delete").default(false),
  
  // Data scope permissions
  dataScope: text("data_scope").notNull().default("none"), // none, own, team, organization
  
  // Additional constraints
  conditions: jsonb("conditions"), // JSON object for additional permission conditions
  isActive: boolean("is_active").default(true),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Team assignments for hierarchical access control
export const userTeamAssignments = pgTable("user_team_assignments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  managerId: integer("manager_id").references(() => users.id, { onDelete: 'cascade' }),
  departmentId: integer("department_id").references(() => departments.id),
  
  // Assignment details
  assignedAt: timestamp("assigned_at").defaultNow(),
  isActive: boolean("is_active").default(true),
  
  // Hierarchy tracking
  reportingPath: jsonb("reporting_path"), // Array of user IDs in reporting hierarchy
  
  assignedBy: integer("assigned_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Data ownership tracking for access control
export const dataOwnership = pgTable("data_ownership", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(), // leads, accounts, quotes, etc.
  entityId: integer("entity_id").notNull(),
  ownerId: integer("owner_id").references(() => users.id).notNull(),
  
  // Assignment tracking
  assignedAt: timestamp("assigned_at").defaultNow(),
  assignedBy: integer("assigned_by").references(() => users.id),
  previousOwnerId: integer("previous_owner_id").references(() => users.id),
  
  // Transfer reason and notes
  transferReason: text("transfer_reason"),
  notes: text("notes"),
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Permission audit log for tracking changes
export const permissionAuditLog = pgTable("permission_audit_log", {
  id: serial("id").primaryKey(),
  
  // What changed
  actionType: text("action_type").notNull(), // permission_granted, permission_revoked, role_assigned, etc.
  entityType: text("entity_type").notNull(), // role, user, permission
  entityId: integer("entity_id").notNull(),
  
  // Change details
  fieldName: text("field_name"), // Which permission field changed
  oldValue: text("old_value"),
  newValue: text("new_value"),
  
  // Context
  affectedUserId: integer("affected_user_id").references(() => users.id),
  changedBy: integer("changed_by").references(() => users.id).notNull(),
  changeReason: text("change_reason"),
  
  // Metadata
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// =================================
// DISCOUNT MANAGEMENT SYSTEM
// =================================

// Discount permissions table - stores discount limits by role, user, and team
export const discountPermissions = pgTable("discount_permissions", {
  id: serial("id").primaryKey(),
  
  // Permission target (role, user, or team level)
  permissionType: text("permission_type").notNull(), // 'role', 'user', 'team'
  roleId: integer("role_id").references(() => roles.id),
  userId: integer("user_id").references(() => users.id),
  teamId: integer("team_id").references(() => departments.id),
  
  // Discount limits
  maxDiscountPercentage: numeric("max_discount_percentage", { precision: 5, scale: 2 }).notNull(),
  maxDiscountAmount: integer("max_discount_amount"), // In cents, optional absolute limit
  
  // Additional constraints
  requiresApprovalAbove: numeric("requires_approval_above", { precision: 5, scale: 2 }), // Auto-approval threshold
  currencyId: integer("currency_id").references(() => currencies.id),
  
  // Metadata
  description: text("description"),
  isActive: boolean("is_active").default(true),
  effectiveFrom: timestamp("effective_from").defaultNow(),
  effectiveUntil: timestamp("effective_until"),
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Approval matrix configuration - defines who approves what discount requests
export const discountApprovalMatrix = pgTable("discount_approval_matrix", {
  id: serial("id").primaryKey(),
  
  // Approval conditions
  name: text("name").notNull(), // e.g., "High Value Discounts", "Manager Approval"
  description: text("description"),
  
  // Trigger conditions
  minDiscountPercentage: numeric("min_discount_percentage", { precision: 5, scale: 2 }),
  maxDiscountPercentage: numeric("max_discount_percentage", { precision: 5, scale: 2 }),
  minOrderAmount: integer("min_order_amount"), // In cents
  maxOrderAmount: integer("max_order_amount"), // In cents
  currencyId: integer("currency_id").references(() => currencies.id),
  
  // Multi-level approval configuration
  numberOfLevels: integer("number_of_levels").default(1), // How many approval levels required
  requiresBusinessCase: boolean("requires_business_case").default(true),
  autoApprovalAllowed: boolean("auto_approval_allowed").default(false),
  
  // Legacy fields (kept for backward compatibility)
  requiredApproverRole: text("required_approver_role"), // 'sales_manager', 'admin', etc.
  requiredApproverUserId: integer("required_approver_user_id").references(() => users.id),
  escalationTimeHours: integer("escalation_time_hours").default(24),
  escalationApproverRole: text("escalation_approver_role"),
  escalationApproverUserId: integer("escalation_approver_user_id").references(() => users.id),
  
  // Ordering and status
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Multi-level approval configuration - defines approvers for each level
export const discountApprovalLevels = pgTable("discount_approval_levels", {
  id: serial("id").primaryKey(),
  
  // Matrix reference
  matrixId: integer("matrix_id").references(() => discountApprovalMatrix.id).notNull(),
  
  // Level configuration
  level: integer("level").notNull(), // 1, 2, 3, etc.
  approverType: text("approver_type").notNull(), // 'role', 'manager', 'user'
  approverRoleId: integer("approver_role_id").references(() => roles.id),
  approverUserId: integer("approver_user_id").references(() => users.id),
  timeoutHours: integer("timeout_hours").default(24), // Hours before escalation/timeout
  
  // Level settings
  isRequired: boolean("is_required").default(true),
  allowDelegation: boolean("allow_delegation").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Business case requests for discount approval
export const discountBusinessCases = pgTable("discount_business_cases", {
  id: serial("id").primaryKey(),
  
  // Quote reference
  quoteId: integer("quote_id").references(() => quotes.id),
  
  // Request details
  requestedDiscountPercentage: numeric("requested_discount_percentage", { precision: 5, scale: 2 }).notNull(),
  requestedDiscountAmount: integer("requested_discount_amount"), // In cents
  currentQuoteAmount: integer("current_quote_amount").notNull(), // In cents
  currencyId: integer("currency_id").references(() => currencies.id).notNull(),
  
  // Business justification
  businessJustification: text("business_justification").notNull(),
  competitorComparison: text("competitor_comparison"),
  customerRelationshipValue: text("customer_relationship_value"),
  strategicImportance: text("strategic_importance"), // 'high', 'medium', 'low'
  expectedCloseDate: date("expected_close_date"),
  
  // Supporting documentation
  attachments: jsonb("attachments"), // Array of file paths/URLs
  supportingData: jsonb("supporting_data"), // Additional structured data
  
  // Request status
  status: text("status").notNull().default("pending"), // 'pending', 'approved', 'rejected', 'expired'
  priority: text("priority").default("normal"), // 'urgent', 'high', 'normal', 'low'
  
  // Approval tracking
  approvalMatrixId: integer("approval_matrix_id").references(() => discountApprovalMatrix.id),
  currentApproverUserId: integer("current_approver_user_id").references(() => users.id),
  nextApproverUserId: integer("next_approver_user_id").references(() => users.id),
  
  // Timeline
  submittedAt: timestamp("submitted_at").defaultNow(),
  dueDate: timestamp("due_date"),
  approvedAt: timestamp("approved_at"),
  rejectedAt: timestamp("rejected_at"),
  expiredAt: timestamp("expired_at"),
  
  // Metadata
  requestedBy: integer("requested_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Individual approval records in the workflow
export const discountApprovals = pgTable("discount_approvals", {
  id: serial("id").primaryKey(),
  
  // Business case reference
  businessCaseId: integer("business_case_id").references(() => discountBusinessCases.id).notNull(),
  
  // Approver information
  approverUserId: integer("approver_user_id").references(() => users.id).notNull(),
  approverRole: text("approver_role").notNull(),
  approvalLevel: integer("approval_level").default(1), // For multi-level approvals
  
  // Decision
  decision: text("decision").notNull(), // 'approved', 'rejected', 'delegated'
  comments: text("comments"),
  conditionalApproval: text("conditional_approval"), // Any conditions for approval
  
  // Alternative proposal
  suggestedDiscountPercentage: numeric("suggested_discount_percentage", { precision: 5, scale: 2 }),
  suggestedDiscountAmount: integer("suggested_discount_amount"), // In cents
  
  // Delegation (if applicable)
  delegatedToUserId: integer("delegated_to_user_id").references(() => users.id),
  delegationReason: text("delegation_reason"),
  
  // Timeline
  decidedAt: timestamp("decided_at").defaultNow(),
  
  // Metadata
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Comprehensive audit log for discount usage
export const discountUsageLogs = pgTable("discount_usage_logs", {
  id: serial("id").primaryKey(),
  
  // Transaction reference
  quoteId: integer("quote_id").references(() => quotes.id),
  businessCaseId: integer("business_case_id").references(() => discountBusinessCases.id),
  
  // Discount details
  discountType: text("discount_type").notNull(), // 'standard', 'approved', 'auto_approved'
  discountPercentage: numeric("discount_percentage", { precision: 5, scale: 2 }).notNull(),
  discountAmount: integer("discount_amount").notNull(), // In cents
  originalAmount: integer("original_amount").notNull(), // In cents
  finalAmount: integer("final_amount").notNull(), // In cents
  currencyId: integer("currency_id").references(() => currencies.id).notNull(),
  
  // Authorization details
  authorizedBy: integer("authorized_by").references(() => users.id),
  authorizedRole: text("authorized_role"),
  authorizationMethod: text("authorization_method"), // 'permission', 'approval', 'override'
  
  // Business context
  customerId: integer("customer_id").references(() => accounts.id),
  leadId: integer("lead_id").references(() => leads.id),
  productCategory: text("product_category"),
  salesChannel: text("sales_channel"),
  
  // Compliance and audit
  complianceNotes: text("compliance_notes"),
  auditFlags: jsonb("audit_flags"), // Array of audit concerns
  riskLevel: text("risk_level").default("low"), // 'low', 'medium', 'high', 'critical'
  
  // Performance tracking
  discountEffectiveness: text("discount_effectiveness"), // To be updated later based on outcome
  customerRetention: boolean("customer_retention"),
  upsellOpportunities: jsonb("upsell_opportunities"),
  
  appliedBy: integer("applied_by").references(() => users.id).notNull(),
  appliedAt: timestamp("applied_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// =================================
// DISCOUNT MANAGEMENT SCHEMA EXPORTS
// =================================

export const insertDiscountPermissionSchema = createInsertSchema(discountPermissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDiscountPermissionSchema = insertDiscountPermissionSchema.partial();

export const insertDiscountApprovalMatrixSchema = createInsertSchema(discountApprovalMatrix).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDiscountApprovalMatrixSchema = insertDiscountApprovalMatrixSchema.partial();

export const insertDiscountApprovalLevelSchema = createInsertSchema(discountApprovalLevels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDiscountApprovalLevelSchema = insertDiscountApprovalLevelSchema.partial();

export const insertDiscountBusinessCaseSchema = createInsertSchema(discountBusinessCases).omit({
  id: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const updateDiscountBusinessCaseSchema = insertDiscountBusinessCaseSchema.partial();

export const insertDiscountApprovalSchema = createInsertSchema(discountApprovals).omit({
  id: true,
  decidedAt: true,
  createdAt: true,
});

export const insertDiscountUsageLogSchema = createInsertSchema(discountUsageLogs).omit({
  id: true,
  appliedAt: true,
  createdAt: true,
});

// =================================
// DISCOUNT MANAGEMENT TYPE EXPORTS  
// =================================

export type InsertDiscountPermission = z.infer<typeof insertDiscountPermissionSchema>;
export type UpdateDiscountPermission = z.infer<typeof updateDiscountPermissionSchema>;
export type DiscountPermission = typeof discountPermissions.$inferSelect;

export type InsertDiscountApprovalMatrix = z.infer<typeof insertDiscountApprovalMatrixSchema>;
export type UpdateDiscountApprovalMatrix = z.infer<typeof updateDiscountApprovalMatrixSchema>;
export type DiscountApprovalMatrix = typeof discountApprovalMatrix.$inferSelect;

export type InsertDiscountApprovalLevel = z.infer<typeof insertDiscountApprovalLevelSchema>;
export type UpdateDiscountApprovalLevel = z.infer<typeof updateDiscountApprovalLevelSchema>;
export type DiscountApprovalLevel = typeof discountApprovalLevels.$inferSelect;

export type InsertDiscountBusinessCase = z.infer<typeof insertDiscountBusinessCaseSchema>;
export type UpdateDiscountBusinessCase = z.infer<typeof updateDiscountBusinessCaseSchema>;
export type DiscountBusinessCase = typeof discountBusinessCases.$inferSelect;

export type InsertDiscountApproval = z.infer<typeof insertDiscountApprovalSchema>;
export type DiscountApproval = typeof discountApprovals.$inferSelect;

export type InsertDiscountUsageLog = z.infer<typeof insertDiscountUsageLogSchema>;
export type DiscountUsageLog = typeof discountUsageLogs.$inferSelect;

// Discount validation result interface
export interface DiscountValidationResult {
  isValid: boolean;
  maxAllowedPercentage: number;
  maxAllowedAmount?: number;
  requiresApproval: boolean;
  permissionSource: 'role' | 'user' | 'team' | 'none';
  message?: string;
  businessCaseRequired?: boolean;
}

// Discount permission context for validation
export interface DiscountPermissionContext {
  userId: number;
  userRole: string;
  teamId?: number;
  requestedDiscountPercentage: number;
  requestedDiscountAmount?: number;
  orderAmount: number;
  currencyId: number;
  quoteId?: number;
}

// =================================
// RBAC SCHEMA EXPORTS
// =================================

export const insertSystemModuleSchema = createInsertSchema(systemModules).omit({
  id: true,
  createdAt: true,
});

export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateRoleSchema = insertRoleSchema.partial();

export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateRolePermissionSchema = insertRolePermissionSchema.partial();

export const insertUserTeamAssignmentSchema = createInsertSchema(userTeamAssignments).omit({
  id: true,
  assignedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDataOwnershipSchema = createInsertSchema(dataOwnership).omit({
  id: true,
  assignedAt: true,
  createdAt: true,
});

export const insertPermissionAuditLogSchema = createInsertSchema(permissionAuditLog).omit({
  id: true,
  createdAt: true,
});

// =================================
// RBAC TYPE EXPORTS
// =================================

export type InsertSystemModule = z.infer<typeof insertSystemModuleSchema>;
export type SystemModule = typeof systemModules.$inferSelect;

export type InsertRole = z.infer<typeof insertRoleSchema>;
export type UpdateRole = z.infer<typeof updateRoleSchema>;
export type Role = typeof roles.$inferSelect;

export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type UpdateRolePermission = z.infer<typeof updateRolePermissionSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;

export type InsertUserTeamAssignment = z.infer<typeof insertUserTeamAssignmentSchema>;
export type UserTeamAssignment = typeof userTeamAssignments.$inferSelect;

export type InsertDataOwnership = z.infer<typeof insertDataOwnershipSchema>;
export type DataOwnership = typeof dataOwnership.$inferSelect;

export type InsertPermissionAuditLog = z.infer<typeof insertPermissionAuditLogSchema>;
export type PermissionAuditLog = typeof permissionAuditLog.$inferSelect;

// Permission check result interface
export interface PermissionCheckResult {
  hasPermission: boolean;
  dataScope: 'none' | 'own' | 'team' | 'organization';
  allowedEntityIds?: number[];
  reason?: string;
}

// Permission context for checking access
export interface PermissionContext {
  userId: number;
  userRole: string;
  moduleId: number;
  action: 'create' | 'read' | 'update' | 'delete';
  entityId?: number;
  entityType?: string;
}

// =================================
// GENERIC APPROVAL WORKFLOW SYSTEM
// =================================

// Approval types - defines what kinds of things can be approved
export const approvalTypes = pgTable("approval_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // "quote", "proposal", "discount", "contract"
  displayName: text("display_name").notNull(), // "Quote Approval", "Proposal Approval"
  description: text("description"),
  entityType: text("entity_type").notNull(), // "quote", "proposal", "discount"
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Generic approval rules - defines triggers for approvals
export const approvalRules = pgTable("approval_rules", {
  id: serial("id").primaryKey(),
  approvalTypeId: integer("approval_type_id").references(() => approvalTypes.id).notNull(),
  ruleName: text("rule_name").notNull(), // "High Value Quotes", "Large Proposals"
  description: text("description"),
  
  // Rule conditions (JSON to support complex conditions)
  conditions: jsonb("conditions").notNull(), // e.g., {"amount": {"operator": ">", "value": 10000}, "product_count": {"operator": ">=", "value": 5}}
  
  // Approval configuration
  requiresApproval: boolean("requires_approval").default(true),
  numberOfLevels: integer("number_of_levels").default(1),
  escalationTimeHours: integer("escalation_time_hours").default(24),
  
  // Metadata
  priority: integer("priority").default(1), // Higher priority rules are evaluated first
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Approval hierarchy levels - who approves at each level
export const approvalLevels = pgTable("approval_levels", {
  id: serial("id").primaryKey(),
  ruleId: integer("rule_id").references(() => approvalRules.id).notNull(),
  level: integer("level").notNull(), // 1, 2, 3, etc.
  
  // Approver configuration
  approverType: text("approver_type").notNull(), // 'role', 'user', 'manager', 'team'
  approverUserId: integer("approver_user_id").references(() => users.id),
  approverRoleId: integer("approver_role_id").references(() => roles.id),
  approverTeamId: integer("approver_team_id").references(() => teams.id),
  
  // Level configuration
  requiresAllApprovers: boolean("requires_all_approvers").default(false), // If multiple approvers, require all or just one
  escalationTimeHours: integer("escalation_time_hours").default(24),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Generic approval requests - tracks approval requests for any entity
export const approvalRequests = pgTable("approval_requests", {
  id: serial("id").primaryKey(),
  approvalTypeId: integer("approval_type_id").references(() => approvalTypes.id).notNull(),
  ruleId: integer("rule_id").references(() => approvalRules.id),
  
  // Entity being approved
  entityType: text("entity_type").notNull(), // "quote", "proposal", "discount", etc.
  entityId: integer("entity_id").notNull(), // ID of the entity
  
  // Request details
  requestTitle: text("request_title").notNull(),
  requestDescription: text("request_description"),
  requestData: jsonb("request_data"), // Additional data for the approval request
  businessJustification: text("business_justification"),
  
  // Request metadata
  requestedBy: integer("requested_by").references(() => users.id).notNull(),
  currentLevel: integer("current_level").default(1),
  totalLevels: integer("total_levels").default(1),
  
  // Status tracking
  status: text("status").notNull().default('pending'), // 'pending', 'approved', 'rejected', 'escalated', 'cancelled'
  finalDecision: text("final_decision"), // 'approved', 'rejected'
  finalDecisionBy: integer("final_decision_by").references(() => users.id),
  finalDecisionAt: timestamp("final_decision_at"),
  finalDecisionComments: text("final_decision_comments"),
  
  // Timestamps
  submittedAt: timestamp("submitted_at").defaultNow(),
  dueDate: timestamp("due_date"),
  escalatedAt: timestamp("escalated_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Individual approval responses - tracks each approver's decision
export const approvalResponses = pgTable("approval_responses", {
  id: serial("id").primaryKey(),
  requestId: integer("request_id").references(() => approvalRequests.id).notNull(),
  levelId: integer("level_id").references(() => approvalLevels.id).notNull(),
  
  // Approver details
  approverId: integer("approver_id").references(() => users.id).notNull(),
  approverLevel: integer("approver_level").notNull(),
  
  // Decision
  decision: text("decision"), // 'approved', 'rejected', 'pending'
  comments: text("comments"),
  conditionalApproval: text("conditional_approval"), // Any conditions for approval
  delegatedTo: integer("delegated_to").references(() => users.id), // If delegated
  
  // Timestamps
  decidedAt: timestamp("decided_at"),
  notifiedAt: timestamp("notified_at"),
  viewedAt: timestamp("viewed_at"),
  reminderSentAt: timestamp("reminder_sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Approval rule conditions - predefined condition templates
export const approvalConditionTypes = pgTable("approval_condition_types", {
  id: serial("id").primaryKey(),
  approvalTypeId: integer("approval_type_id").references(() => approvalTypes.id).notNull(),
  name: text("name").notNull(), // "total_amount", "product_count", "discount_percentage"
  displayName: text("display_name").notNull(), // "Total Amount", "Number of Products"
  dataType: text("data_type").notNull(), // "number", "text", "boolean", "date"
  operators: jsonb("operators").notNull(), // ["=", ">", "<", ">=", "<=", "in", "not_in"]
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// =================================
// GENERIC APPROVAL WORKFLOW SCHEMAS
// =================================

export const insertApprovalTypeSchema = createInsertSchema(approvalTypes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApprovalRuleSchema = createInsertSchema(approvalRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApprovalLevelSchema = createInsertSchema(approvalLevels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApprovalRequestSchema = createInsertSchema(approvalRequests).omit({
  id: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApprovalResponseSchema = createInsertSchema(approvalResponses).omit({
  id: true,
  createdAt: true,
});

export const insertApprovalConditionTypeSchema = createInsertSchema(approvalConditionTypes).omit({
  id: true,
  createdAt: true,
});

// =================================
// GENERIC APPROVAL WORKFLOW TYPES
// =================================

export type InsertApprovalType = z.infer<typeof insertApprovalTypeSchema>;
export type ApprovalType = typeof approvalTypes.$inferSelect;

export type InsertApprovalRule = z.infer<typeof insertApprovalRuleSchema>;
export type ApprovalRule = typeof approvalRules.$inferSelect;

export type InsertApprovalLevel = z.infer<typeof insertApprovalLevelSchema>;
export type ApprovalLevel = typeof approvalLevels.$inferSelect;

export type InsertApprovalRequest = z.infer<typeof insertApprovalRequestSchema>;
export type ApprovalRequest = typeof approvalRequests.$inferSelect;

export type InsertApprovalResponse = z.infer<typeof insertApprovalResponseSchema>;
export type ApprovalResponse = typeof approvalResponses.$inferSelect;

export type InsertApprovalConditionType = z.infer<typeof insertApprovalConditionTypeSchema>;
export type ApprovalConditionType = typeof approvalConditionTypes.$inferSelect;

// Approval workflow result interface
export interface ApprovalEvaluationResult {
  requiresApproval: boolean;
  matchedRules: ApprovalRule[];
  totalLevels: number;
  approvers: {
    level: number;
    approverType: string;
    approverIds: number[];
    requiresAll: boolean;
  }[];
  estimatedDuration: number; // in hours
}

// Notification and messaging system tables
export const systemNotifications = pgTable("system_notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(), // "announcement", "policy", "system", "urgent"
  priority: text("priority").notNull().default("medium"), // "low", "medium", "high", "critical"
  isGlobal: boolean("is_global").notNull().default(false),
  targetUserIds: text("target_user_ids").array(), // Array of user IDs
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  expiresAt: timestamp("expires_at"), // Optional expiration
  isActive: boolean("is_active").default(true),
});

// User notification acknowledgments
export const notificationRecipients = pgTable("notification_recipients", {
  id: serial("id").primaryKey(),
  notificationId: integer("notification_id").references(() => systemNotifications.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  readAt: timestamp("read_at"),
  acknowledgedAt: timestamp("acknowledged_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Internal messaging system
export const internalMessages = pgTable("internal_messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").references(() => users.id).notNull(),
  parentId: integer("parent_id").references(() => internalMessages.id), // For threading
  subject: text("subject"),
  content: text("content").notNull(),
  priority: text("priority").default("normal"), // "low", "normal", "high"
  messageType: text("message_type").notNull().default("direct"), // "direct", "group"
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Message recipients for one-to-many messaging
export const messageRecipients = pgTable("message_recipients", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").references(() => internalMessages.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  isRead: boolean("is_read").default(false),
  isDeleted: boolean("is_deleted").default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Message attachments
export const messageAttachments = pgTable("message_attachments", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").references(() => internalMessages.id).notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  filePath: text("file_path").notNull(), // Cloud storage path
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

// Schema exports for notification system
export const insertSystemNotificationSchema = createInsertSchema(systemNotifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true, // This is added by the backend
});

export const insertNotificationRecipientSchema = createInsertSchema(notificationRecipients).omit({
  id: true,
  createdAt: true,
});

export const insertInternalMessageSchema = createInsertSchema(internalMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMessageRecipientSchema = createInsertSchema(messageRecipients).omit({
  id: true,
  createdAt: true,
});

export const insertMessageAttachmentSchema = createInsertSchema(messageAttachments).omit({
  id: true,
  uploadedAt: true,
});

// Types for notification system
export type InsertSystemNotification = z.infer<typeof insertSystemNotificationSchema>;
export type SystemNotification = typeof systemNotifications.$inferSelect;

export type InsertNotificationRecipient = z.infer<typeof insertNotificationRecipientSchema>;
export type NotificationRecipient = typeof notificationRecipients.$inferSelect;

export type InsertInternalMessage = z.infer<typeof insertInternalMessageSchema>;
export type InternalMessage = typeof internalMessages.$inferSelect;

export type InsertMessageRecipient = z.infer<typeof insertMessageRecipientSchema>;
export type MessageRecipient = typeof messageRecipients.$inferSelect;

export type InsertMessageAttachment = z.infer<typeof insertMessageAttachmentSchema>;
export type MessageAttachment = typeof messageAttachments.$inferSelect;


