// Unified storage interface that combines all modular storage classes
import { AccountStorage } from './storage-accounts';
import { ContactStorage } from './storage-contacts';
import { OpportunityStorage } from './storage-opportunities';
import { ActivityStorage } from './storage-activities';
import { UserStorage } from './storage-users';
import { TeamStorage } from './storage-teams';
import { DepartmentStorage } from './storage-departments';
import { LeadStorage } from './storage-leads';
import { leadCustomValuesStorage } from './storage-lead-custom-values';
import { leadFormStorage } from './storage-lead-forms';
import { EmailStorage } from './storage-email';
import { ProductTypeStorage } from './storage-product-types';
import { ProductStorage } from './storage-products';
import { CurrencyStorage } from './storage-currencies';
import { ProductPriceStorage } from './storage-product-prices';
import { AccountTypesStorage } from './storage-account-types';
import { AccountStagesStorage } from './storage-account-stages';
import { IndustriesStorage } from './storage-industries';
import { ActivityTypeStorage } from './storage-activity-types';
import { ActivityTemplateStorage } from './storage-activity-templates';
import { LeadStageStorage } from './storage-lead-stages';
import { AccountOwnerStorage } from './storage-account-owners';
import { InboxStorage } from './storage-inbox';
import { LeadProgressionStorage } from './storage-lead-progression';
import { LeadAssignmentStorage } from './storage-lead-assignment';
import { ManualProgressionStorage } from './storage-manual-progression';
import { AuditStorage } from './storage-audit';
import { LeadCustomActivityStorage } from './storage-lead-custom-activities';
import { QuoteStorage } from './storage-quotes';
import { DocumentRegistryStorage, CloudStorageConfigurationStorage, DocumentTaxonomyStorage, DocumentAccessLogStorage, DocumentSharingStorage } from './storage-document-management';
import { 
  ProposalTemplateStorage, 
  ProposalComponentStorage, 
  ProposalStorage, 
  ProposalComponentInstanceStorage,
  ProposalActivityLogStorage,
  ProposalTemplateVersionStorage
} from './storage-proposals';
import { FollowupTaskStorage } from './storage-followup-tasks';
import { ReportStorage } from './storage-reports';
import { GrowaiConfigurationStorage, GrowaiPromptStorage, GrowaiInteractionStorage } from './storage-growai';
import { RBACStorage } from './storage-rbac';
import { ReportPermissionsStorage } from './storage-report-permissions';
import { DiscountManagementStorage } from './storage-discount-management';
import { DiscountApprovalStorage } from './storage-discount-approvals';
import { NotificationStorage } from './storage-notifications';
import { MessagingStorage } from './storage-messaging';

export class Storage {
  // Instantiate all storage modules
  public accounts = new AccountStorage();
  public contacts = new ContactStorage();
  public opportunities = new OpportunityStorage();
  public activities = new ActivityStorage();
  public users = new UserStorage();
  public teams = new TeamStorage();
  public departments = new DepartmentStorage();
  public leads = new LeadStorage();
  public email = new EmailStorage();
  public productTypes = new ProductTypeStorage();
  public products = new ProductStorage();
  public currencies = new CurrencyStorage();
  public productPrices = new ProductPriceStorage();
  public accountTypes = new AccountTypesStorage();
  public accountStages = new AccountStagesStorage();
  public industries = new IndustriesStorage();
  public activityTypes = new ActivityTypeStorage();
  public activityTemplates = new ActivityTemplateStorage();
  public leadStages = new LeadStageStorage();
  public inbox = new InboxStorage();
  public leadProgression = new LeadProgressionStorage();
  public leadAssignment = new LeadAssignmentStorage();
  public manualProgression = new ManualProgressionStorage();
  public accountOwners = new AccountOwnerStorage();
  public audit = new AuditStorage();
  public leadCustomActivities = new LeadCustomActivityStorage();
  public quotes = new QuoteStorage();
  
  // Document Management System Storage
  public documentRegistry = new DocumentRegistryStorage();
  public cloudStorageConfigurations = new CloudStorageConfigurationStorage();
  public documentTaxonomy = new DocumentTaxonomyStorage();
  public documentAccessLog = new DocumentAccessLogStorage();
  public documentSharing = new DocumentSharingStorage();
  
  // Proposal System Storage
  public proposalTemplates = new ProposalTemplateStorage();
  public proposalComponents = new ProposalComponentStorage();
  public proposals = new ProposalStorage();
  public proposalComponentInstances = new ProposalComponentInstanceStorage();
  public proposalActivityLog = new ProposalActivityLogStorage();
  public proposalTemplateVersions = new ProposalTemplateVersionStorage();
  
  // Followup Tasks Storage
  public followupTasks = new FollowupTaskStorage();
  
  // Reports Storage
  public reports = new ReportStorage();
  
  // GrowAI Storage
  public growaiConfigurations = new GrowaiConfigurationStorage();
  public growaiPrompts = new GrowaiPromptStorage();
  public growaiInteractions = new GrowaiInteractionStorage();

  // RBAC Storage
  public rbac = new RBACStorage();
  
  // Report Permissions Storage
  public reportPermissions = new ReportPermissionsStorage();
  
  // Discount Management Storage
  public discountManagement = new DiscountManagementStorage();
  public discountApprovals = new DiscountApprovalStorage();

  // Notification and Messaging Storage
  public notifications = new NotificationStorage();
  public messaging = new MessagingStorage();

  // Legacy method compatibility - delegate to appropriate modules
  // Account operations
  async getAccounts(searchTerm?: string) { return this.accounts.getAccounts(searchTerm); }
  async getAccount(id: number) { return this.accounts.getAccount(id); }
  async createAccount(data: any) { return this.accounts.createAccount(data); }
  async updateAccount(id: number, data: any) { return this.accounts.updateAccount(id, data); }
  async deleteAccount(id: number) { return this.accounts.deleteAccount(id); }
  async getAccountsByManager(managerId: number) { return this.accounts.getAccountsByManager(managerId); }
  async getCompleteAccountData(accountId: number) { return this.accounts.getCompleteAccountData(accountId); }

  // Contact operations
  async getContacts(searchTerm?: string) { return this.contacts.getContacts(searchTerm); }
  async getContact(id: number) { return this.contacts.getContact(id); }
  async getContactsByAccount(accountId: number) { return this.contacts.getContactsByAccount(accountId); }
  async createContact(data: any) { return this.contacts.createContact(data); }
  async updateContact(id: number, data: any) { return this.contacts.updateContact(id, data); }
  async deleteContact(id: number) { return this.contacts.deleteContact(id); }

  // Opportunity operations
  async getOpportunities() { return this.opportunities.getOpportunities(); }
  async getOpportunity(id: number) { return this.opportunities.getOpportunity(id); }
  async getOpportunitiesByAccount(accountId: number) { return this.opportunities.getOpportunitiesByAccount(accountId); }
  async createOpportunity(data: any) { return this.opportunities.createOpportunity(data); }
  async updateOpportunity(id: number, data: any) { return this.opportunities.updateOpportunity(id, data); }
  async deleteOpportunity(id: number) { return this.opportunities.deleteOpportunity(id); }

  // Activity operations
  async getAccountActivities() { return this.activities.getAccountActivities(); }
  async getAccountActivity(id: number) { return this.activities.getAccountActivity(id); }
  async getAccountActivitiesByAccount(accountId: number) { return this.activities.getAccountActivitiesByAccount(accountId); }
  async createAccountActivity(data: any) { return this.activities.createAccountActivity(data); }
  async updateAccountActivity(id: number, data: any) { return this.activities.updateAccountActivity(id, data); }
  async deleteAccountActivity(id: number) { return this.activities.deleteAccountActivity(id); }

  // User operations
  async getUsers() { return this.users.getUsers(); }
  async getUsersWithDetails() { return this.users.getUsersWithDetails(); }
  async getUser(id: number) { return this.users.getUser(id); }
  async getUserByEmail(email: string) { return this.users.getUserByEmail(email); }
  async getUserByUsername(username: string) { return this.users.getUserByUsername(username); }
  async createUser(data: any) { return this.users.createUser(data); }
  async updateUser(id: number, data: any) { return this.users.updateUser(id, data); }
  async deleteUser(id: number) { return this.users.deleteUser(id); }
  async verifyUserPassword(email: string, password: string) { return this.users.verifyUserPassword(email, password); }
  async getUserCount() { return this.users.getUserCount(); }
  async findUserByCredentials(identifier: string) { return this.users.findUserByCredentials(identifier); }
  async approveUser(userId: number, adminId: number) { return this.users.approveUser(userId, adminId); }
  async deactivateUser(userId: number) { return this.users.deactivateUser(userId); }
  async activateUser(userId: number) { return this.users.activateUser(userId); }
  async resetUserPassword(userId: number, newPassword: string) { return this.users.resetUserPassword(userId, newPassword); }
  async cleanupExpiredInvitations() { return this.users.cleanupExpiredInvitations(); }

  // User invitation operations
  async getInvitations() { return this.users.getInvitations(); }
  async getInvitation(id: number) { return this.users.getInvitation(id); }
  async getInvitationByToken(token: string) { return this.users.getInvitationByToken(token); }
  async inviteUser(data: any) { return this.users.inviteUser(data); }
  async updateInvitation(id: number, data: any) { return this.users.updateInvitation(id, data); }
  async acceptInvitation(token: string, userData: any) { return this.users.acceptInvitation(token, userData); }
  async getUserInvitations() { return this.users.getUserInvitations(); }
  async getUserInvitation(token: string) { return this.users.getUserInvitation(token); }

  // Missing invitation methods
  async resendInvitation(id: number, token: string, expiresAt: Date) { 
    return this.updateInvitation(id, { invitationToken: token, expiresAt });
  }
  async sendInvitationEmail(email: string, firstName: string, role: string, url: string) { 
    // Stub implementation - would integrate with email service
    return { success: true, messageId: 'stub' };
  }
  async cancelInvitation(id: number) { 
    return this.updateInvitation(id, { status: 'cancelled' });
  }

  // Missing domain methods
  async getDomainByName(name: string) { 
    return this.email.getDomains().then(domains => domains.find((d: any) => d.name === name));
  }
  async getEmailAccountsByProvider(providerId: number) { 
    return this.email.getEmailAccounts().then(accounts => accounts.filter((a: any) => a.providerId === providerId));
  }
  async getEmailAccountsByDomain(domainId: number) { 
    return this.email.getEmailAccounts().then(accounts => accounts.filter((a: any) => a.domainId === domainId));
  }
  async deleteEmailAccount(id: number) { 
    return this.email.deactivateEmailAccount(id);
  }
  async deleteEmailProvider(id: number) { 
    return this.email.deactivateEmailProvider(id);
  }

  // Missing team methods
  async isTeamOwner(teamId: number, userId: number) { 
    const team = await this.teams.getTeam(teamId);
    return team?.ownerId === userId;
  }
  async isTeamMember(teamId: number, userId: number) { 
    const memberships = await this.teams.getTeamMemberships(teamId);
    return memberships.some((m: any) => m.userId === userId && m.isActive);
  }
  async getTeamMembers(teamId: number) { 
    return this.teams.getTeamMembersWithUserData(teamId);
  }
  async logTeamMembership(data: any) { 
    // Stub for team membership logging
    return { success: true };
  }
  async getTeamMembershipLogs(teamId?: number) { 
    // Stub for team membership logs
    return [];
  }
  async getUserTeams(userId: number) { 
    const memberships = await this.teams.getTeamMemberships();
    return memberships.filter((m: any) => m.userId === userId);
  }

  // Team operations
  async getTeams() { return this.teams.getTeams(); }
  async getTeam(id: number) { return this.teams.getTeam(id); }
  async createTeam(data: any) { return this.teams.createTeam(data); }
  async updateTeam(id: number, data: any) { return this.teams.updateTeam(id, data); }
  async deleteTeam(id: number) { return this.teams.deleteTeam(id); }
  async getTeamStats() { return this.teams.getTeamStats(); }
  async getTeamMemberships(teamId?: number) { return this.teams.getTeamMemberships(teamId); }
  async addTeamMember(data: any) { return this.teams.addTeamMember(data); }
  async removeTeamMember(teamId: number, userId: number, removedBy: number) { return this.teams.removeTeamMember(teamId, userId, removedBy); }
  async updateTeamMemberRole(teamId: number, userId: number, newRole: string, updatedBy: number) { return this.teams.updateTeamMemberRole(teamId, userId, newRole, updatedBy); }
  async getTeamsWithMembers() { return this.teams.getTeamsWithMembers(); }

  // Department operations
  async getDepartments() { return this.departments.getDepartments(); }
  async getDepartment(id: number) { return this.departments.getDepartment(id); }
  async createDepartment(data: any) { return this.departments.createDepartment(data); }
  async updateDepartment(id: number, data: any) { return this.departments.updateDepartment(id, data); }
  async deleteDepartment(id: number) { return this.departments.deleteDepartment(id); }
  async getDepartmentsWithStats() { return this.departments.getDepartmentsWithStats(); }

  // Lead operations (only basic lead management, no forms)
  async getLeads() { return this.leads.getLeads(); }
  async getLeadsWithProgression() { return this.leads.getLeadsWithProgression(); }
  async getLead(id: number) { return this.leads.getLead(id); }
  async createLead(data: any) { return this.leads.createLead(data); }
  async updateLead(id: number, data: any) { return this.leads.updateLead(id, data); }
  async deleteLead(id: number) { return this.leads.deleteLead(id); }
  async getLeadsWithFormDetails() { return this.leads.getLeadsWithFormDetails(); }
  async getLeadsByAccount(accountId: number) { 
    const allLeads = await this.leads.getLeads();
    return allLeads.filter(lead => lead.companyId === accountId);
  }
  
  // Lead custom values operations
  async saveLeadCustomValues(leadId: number, customFieldsData: Record<string, any>) {
    return leadCustomValuesStorage.saveLeadCustomValues(leadId, customFieldsData);
  }
  async getLeadCustomValues(leadId: number) {
    return leadCustomValuesStorage.getLeadCustomValues(leadId);
  }
  async updateLeadCustomValues(leadId: number, customFieldsData: Record<string, any>) {
    return leadCustomValuesStorage.updateLeadCustomValues(leadId, customFieldsData);
  }
  async deleteLeadCustomValues(leadId: number) {
    return leadCustomValuesStorage.deleteLeadCustomValues(leadId);
  }
  
  // Lead Forms operations (using leadFormStorage)
  async getLeadForms() { return leadFormStorage.getLeadForms(); }
  async getLeadForm(id: number) { return leadFormStorage.getLeadForm(id); }
  async createLeadForm(data: any) { return leadFormStorage.createLeadForm(data); }
  async updateLeadForm(id: number, data: any) { return leadFormStorage.updateLeadForm(id, data); }
  async deleteLeadForm(id: number) { return leadFormStorage.deleteLeadForm(id); }
  async getLeadFormBySlug(slug: string) { return leadFormStorage.getLeadFormBySlug(slug); }
  async getLeadFormsByIndustry(industry: string) { return leadFormStorage.getLeadFormsByIndustry(industry); }
  async getFormSections(formId: number) { return leadFormStorage.getFormSections(formId); }
  async createFormSection(data: any) { return leadFormStorage.createFormSection(data); }
  async updateFormSection(id: number, data: any) { return leadFormStorage.updateFormSection(id, data); }
  async deleteFormSection(id: number) { return leadFormStorage.deleteFormSection(id); }
  async getFormFields(formId: number, sectionId?: number) { return leadFormStorage.getFormFields(formId, sectionId); }
  async createFormField(data: any) { return leadFormStorage.createFormField(data); }
  async updateFormField(id: number, data: any) { return leadFormStorage.updateFormField(id, data); }
  async deleteFormField(id: number) { return leadFormStorage.deleteFormField(id); }
  async getFormSubmissions(formId: number) { return leadFormStorage.getFormSubmissions(formId); }
  async createFormSubmission(data: any) { return leadFormStorage.createFormSubmission(data); }
  async getFormWithCompleteStructure(formId: number) { return leadFormStorage.getFormWithCompleteStructure(formId); }
  async getFormStatistics(formId: number) { return leadFormStorage.getFormStatistics(formId); }
  async getFormStructure(formId: number) { return leadFormStorage.getFormStructure(formId); }

  // Email operations
  async getDomains() { return this.email.getDomains(); }
  async getDomain(id: number) { return this.email.getDomain(id); }
  async createDomain(data: any) { return this.email.createDomain(data); }
  async updateDomain(id: number, data: any) { return this.email.updateDomain(id, data); }
  async deactivateDomain(id: number) { return this.email.deactivateDomain(id); }
  async getEmailProviders() { return this.email.getEmailProviders(); }
  async getEmailProvider(id: number) { return this.email.getEmailProvider(id); }
  async createEmailProvider(data: any) { return this.email.createEmailProvider(data); }
  async updateEmailProvider(id: number, data: any) { return this.email.updateEmailProvider(id, data); }
  async deactivateEmailProvider(id: number) { return this.email.deactivateEmailProvider(id); }
  async getEmailAccounts() { return this.email.getEmailAccounts(); }
  async getEmailAccount(id: number) { return this.email.getEmailAccount(id); }
  async getEmailAccountForSending(id: number) { return this.email.getEmailAccountForSending(id); }
  async createEmailAccount(data: any) { return this.email.createEmailAccount(data); }
  async updateEmailAccount(id: number, data: any) { return this.email.updateEmailAccount(id, data); }
  async deactivateEmailAccount(id: number) { return this.email.deactivateEmailAccount(id); }
  async getAuditLogs(limit?: number) { return this.email.getAuditLogs(limit); }
  async archiveOldAuditLogs(daysOld?: number) { return this.email.archiveOldAuditLogs(daysOld); }

  // Missing audit log methods
  async getAuditLogsByEntity(entityType: string, entityId: number) { 
    return this.email.getAuditLogs().then(logs => logs.filter((l: any) => l.entityType === entityType && l.entityId === entityId));
  }
  async getAuditLogsByUser(userId: number) { 
    return this.email.getAuditLogs().then(logs => logs.filter((l: any) => l.userId === userId));
  }
  async getArchivedAuditLogs() { 
    return [];
  }
  async archiveAuditLogs(daysOld?: number) { 
    return this.archiveOldAuditLogs(daysOld);
  }

  // Product Type operations
  async getProductTypes() { return this.productTypes.getProductTypes(); }
  async getProductType(id: number) { return this.productTypes.getProductType(id); }
  async getProductTypeByCode(code: string) { return this.productTypes.getProductTypeByCode(code); }
  async searchProductTypes(searchTerm: string) { return this.productTypes.searchProductTypes(searchTerm); }
  async createProductType(data: any) { return this.productTypes.createProductType(data); }
  async updateProductType(id: number, data: any) { return this.productTypes.updateProductType(id, data); }
  async deleteProductType(id: number) { return this.productTypes.deleteProductType(id); }
  async getProductTypeStats() { return this.productTypes.getProductTypeStats(); }

  // Currency operations
  async getCurrencies() { return this.currencies.getAllCurrencies(); }
  async getCurrency(id: number) { return this.currencies.getCurrencyById(id); }
  async getCurrencyByCode(code: string) { return this.currencies.getCurrencyByCode(code); }
  async getDefaultCurrency() { return this.currencies.getDefaultCurrency(); }
  async createCurrency(data: any) { return this.currencies.createCurrency(data); }
  async updateCurrency(id: number, data: any) { return this.currencies.updateCurrency(id, data); }
  async deleteCurrency(id: number) { return this.currencies.deleteCurrency(id); }
  async setDefaultCurrency(id: number) { return this.currencies.setDefaultCurrency(id); }
  async getCurrencyStats() { return this.currencies.getCurrencyStats(); }

  // Audit operations
  async createAuditLog(data: any) { return this.audit.createAuditLog(data); }

  // Quote operations
  async getQuotes() { return this.quotes.getQuotes(); }
  async getQuote(id: number) { return this.quotes.getQuote(id); }
  async getQuotesByLead(leadId: number) { return this.quotes.getQuotesByLead(leadId); }
  async createQuote(data: any) { return this.quotes.createQuote(data); }
  async updateQuote(id: number, data: any) { return this.quotes.updateQuote(id, data); }
  async deleteQuote(id: number) { return this.quotes.deleteQuote(id); }
  async duplicateQuote(id: number, createdBy: number) { return this.quotes.duplicateQuote(id, createdBy); }

  // Quote line items
  async getQuoteLineItems(quoteId: number) { return this.quotes.getQuoteLineItems(quoteId); }
  async addQuoteLineItem(data: any) { return this.quotes.addQuoteLineItem(data); }
  async updateQuoteLineItem(id: number, data: any) { return this.quotes.updateQuoteLineItem(id, data); }
  async deleteQuoteLineItem(id: number) { return this.quotes.deleteQuoteLineItem(id); }

  // Quote discounts, taxes, and fees
  async getQuoteDiscounts(quoteId: number) { return this.quotes.getQuoteDiscounts(quoteId); }
  async addQuoteDiscount(data: any) { return this.quotes.addQuoteDiscount(data); }
  async updateQuoteDiscount(id: number, data: any) { return this.quotes.updateQuoteDiscount(id, data); }
  async deleteQuoteDiscount(id: number) { return this.quotes.deleteQuoteDiscount(id); }

  async getQuoteTaxes(quoteId: number) { return this.quotes.getQuoteTaxes(quoteId); }
  async addQuoteTax(data: any) { return this.quotes.addQuoteTax(data); }
  async updateQuoteTax(id: number, data: any) { return this.quotes.updateQuoteTax(id, data); }
  async deleteQuoteTax(id: number) { return this.quotes.deleteQuoteTax(id); }

  async getQuoteFees(quoteId: number) { return this.quotes.getQuoteFees(quoteId); }
  async addQuoteFee(data: any) { return this.quotes.addQuoteFee(data); }
  async updateQuoteFee(id: number, data: any) { return this.quotes.updateQuoteFee(id, data); }
  async deleteQuoteFee(id: number) { return this.quotes.deleteQuoteFee(id); }

  // Quote status management
  async sendQuote(quoteId: number, sentBy: number) { return this.quotes.sendQuote(quoteId, sentBy); }
  async markQuoteViewed(quoteId: number, viewerEmail?: string, viewerIP?: string) { return this.quotes.markQuoteViewed(quoteId, viewerEmail, viewerIP); }
  async acceptQuote(quoteId: number, acceptedBy?: number, customerEmail?: string) { return this.quotes.acceptQuote(quoteId, acceptedBy, customerEmail); }
  async rejectQuote(quoteId: number, rejectedBy?: number, customerEmail?: string, reason?: string) { return this.quotes.rejectQuote(quoteId, rejectedBy, customerEmail, reason); }

  // Quote calculations and activity
  async recalculateQuoteTotals(quoteId: number) { return this.quotes.recalculateQuoteTotals(quoteId); }
  async logQuoteActivity(data: any) { return this.quotes.logQuoteActivity(data); }

  // Product operations
  async getProducts(filters?: any) { return this.products.getProducts(filters); }
  async getProductsWithAllPrices(filters?: any) { return this.products.getProductsWithAllPrices(filters); }
  async getProduct(id: number) { return this.products.getProduct(id); }
  async getProductBySKU(sku: string) { return this.products.getProductBySKU(sku); }
  async createProduct(data: any) { return this.products.createProduct(data); }
  async updateProduct(id: number, data: any) { return this.products.updateProduct(id, data); }
  async deleteProduct(id: number) { return this.products.deleteProduct(id); }
  async getProductStats() { return this.products.getProductStats(); }
  async searchProducts(searchTerm: string) { return this.products.searchProducts(searchTerm); }

  // Product Price operations
  async getProductPrices(productId: number) { return this.productPrices.getProductPrices(productId); }
  async getProductPrice(productId: number, currencyId: number) { return this.productPrices.getProductPrice(productId, currencyId); }
  async createProductPrice(data: any) { return this.productPrices.createProductPrice(data); }
  async updateProductPrice(id: number, data: any) { return this.productPrices.updateProductPrice(id, data); }
  async deleteProductPrice(id: number) { return this.productPrices.deleteProductPrice(id); }
  async upsertProductPrices(productId: number, prices: any[]) { return this.productPrices.upsertProductPrices(productId, prices); }
  async getProductPricesWithCurrency(productId: number) { return this.productPrices.getProductPricesWithCurrency(productId); }
  async getPriceList() { return this.productPrices.getPriceList(); }
  async getQuoteActivityLog(quoteId: number) { return this.quotes.getQuoteActivityLog(quoteId); }
  async getQuoteStatistics(leadId?: number) { return this.quotes.getQuoteStatistics(leadId); }

  // Quote templates
  async getQuoteTemplates() { return this.quotes.getQuoteTemplates(); }
  async getQuoteTemplate(id: number) { return this.quotes.getQuoteTemplate(id); }

  // Advanced Find operations
  async searchLeadsAdvanced(groups: any[]) { return this.leads.searchAdvanced(groups); }
  async searchContactsAdvanced(groups: any[]) { return this.contacts.searchAdvanced(groups); }
  async searchAccountsAdvanced(groups: any[]) { return this.accounts.searchAdvanced(groups); }
  async searchDocumentsAdvanced(groups: any[]) { return this.documentRegistry.searchAdvanced(groups); }

  // Get custom field definitions for advanced find
  async getCustomFieldDefinitions() { 
    // Import the custom fields storage if it exists
    try {
      const { CustomFieldsStorage } = await import('./storage-custom-fields');
      const customFields = new CustomFieldsStorage();
      return customFields.getFieldDefinitions();
    } catch (error) {
      console.error('Custom fields storage not found:', error);
      return [];
    }
  }
}

// Export a singleton instance
export const storage = new Storage();

// Export individual storage classes for direct access
export {
  AccountStorage,
  ContactStorage,
  OpportunityStorage,
  ActivityStorage,
  UserStorage,
  TeamStorage,
  DepartmentStorage,
  LeadStorage,
  EmailStorage,
  ProductTypeStorage,
  CurrencyStorage,
  AccountTypesStorage,
  AccountStagesStorage,
  IndustriesStorage
};

// Export base class for extending
export { BaseStorage } from './base';