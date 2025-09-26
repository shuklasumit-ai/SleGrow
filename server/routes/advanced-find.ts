import { Router } from "express";
import { storage } from "../storage/index.js";

const router = Router();

// Field definitions for each entity type
const ENTITY_FIELD_DEFINITIONS = {
  leads: [
    // Core lead fields
    { name: 'leadId', label: 'Lead ID', dataType: 'text', operators: ['text'] },
    { name: 'leadName', label: 'Lead Name', dataType: 'text', operators: ['text'] },
    { name: 'name', label: 'Contact Name', dataType: 'text', operators: ['text'] },
    { name: 'company', label: 'Company', dataType: 'text', operators: ['text'] },
    { name: 'position', label: 'Position', dataType: 'text', operators: ['text'] },
    { name: 'email', label: 'Email', dataType: 'text', operators: ['text'] },
    { name: 'phone', label: 'Phone', dataType: 'text', operators: ['text'] },
    { name: 'value', label: 'Deal Value', dataType: 'number', operators: ['number'] },
    { name: 'source', label: 'Lead Source', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'manual', label: 'Manual Entry' },
      { value: 'website', label: 'Website Form' },
      { value: 'referral', label: 'Referral' },
      { value: 'cold_call', label: 'Cold Call' },
      { value: 'email_campaign', label: 'Email Campaign' },
      { value: 'social_media', label: 'Social Media' },
      { value: 'trade_show', label: 'Trade Show' },
      { value: 'advertisement', label: 'Advertisement' }
    ]},
    { name: 'status', label: 'Status', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'new', label: 'New' },
      { value: 'contacted', label: 'Contacted' },
      { value: 'qualified', label: 'Qualified' },
      { value: 'proposal_sent', label: 'Proposal Sent' },
      { value: 'negotiation', label: 'Negotiation' },
      { value: 'won', label: 'Won' },
      { value: 'lost', label: 'Lost' }
    ]},
    { name: 'expectedClosureDate', label: 'Expected Closure Date', dataType: 'date', operators: ['date'] },
    { name: 'closureStatus', label: 'Closure Status', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'won', label: 'Won' },
      { value: 'lost', label: 'Lost' }
    ]},
    { name: 'lastContact', label: 'Last Contact Date', dataType: 'date', operators: ['date'] },
    { name: 'nextFollowUp', label: 'Next Follow Up', dataType: 'date', operators: ['date'] },
    { name: 'createdAt', label: 'Created Date', dataType: 'date', operators: ['date'] },
    { name: 'progressionStarted', label: 'Progression Started', dataType: 'boolean', operators: ['boolean'] }
  ],
  
  contacts: [
    { name: 'firstName', label: 'First Name', dataType: 'text', operators: ['text'] },
    { name: 'lastName', label: 'Last Name', dataType: 'text', operators: ['text'] },
    { name: 'title', label: 'Job Title', dataType: 'text', operators: ['text'] },
    { name: 'department', label: 'Department', dataType: 'text', operators: ['text'] },
    { name: 'email', label: 'Email', dataType: 'text', operators: ['text'] },
    { name: 'phone', label: 'Phone', dataType: 'text', operators: ['text'] },
    { name: 'contactType', label: 'Contact Type', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'business', label: 'Business' },
      { value: 'personal', label: 'Personal' }
    ]},
    { name: 'contactSource', label: 'Contact Source', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'manual', label: 'Manual Entry' },
      { value: 'import', label: 'Import' },
      { value: 'lead_conversion', label: 'Lead Conversion' },
      { value: 'referral', label: 'Referral' }
    ]},
    { name: 'isPrimary', label: 'Is Primary Contact', dataType: 'boolean', operators: ['boolean'] },
    { name: 'isDecisionMaker', label: 'Is Decision Maker', dataType: 'boolean', operators: ['boolean'] },
    { name: 'preferredContactMethod', label: 'Preferred Contact Method', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'email', label: 'Email' },
      { value: 'phone', label: 'Phone' },
      { value: 'text', label: 'Text Message' }
    ]},
    { name: 'isActive', label: 'Is Active', dataType: 'boolean', operators: ['boolean'] },
    { name: 'createdAt', label: 'Created Date', dataType: 'date', operators: ['date'] }
  ],

  accounts: [
    { name: 'accountName', label: 'Account Name', dataType: 'text', operators: ['text'] },
    { name: 'accountType', label: 'Account Type', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'prospect', label: 'Prospect' },
      { value: 'customer', label: 'Customer' },
      { value: 'partner', label: 'Partner' },
      { value: 'competitor', label: 'Competitor' }
    ]},
    { name: 'industry', label: 'Industry', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'Technology', label: 'Technology' },
      { value: 'Healthcare', label: 'Healthcare' },
      { value: 'Manufacturing', label: 'Manufacturing' },
      { value: 'Finance', label: 'Finance' },
      { value: 'Education', label: 'Education' },
      { value: 'Retail', label: 'Retail' },
      { value: 'Consulting', label: 'Consulting' },
      { value: 'Real Estate', label: 'Real Estate' },
      { value: 'Other', label: 'Other' }
    ]},
    { name: 'companySize', label: 'Company Size', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: '1-10', label: '1-10 employees' },
      { value: '11-50', label: '11-50 employees' },
      { value: '51-200', label: '51-200 employees' },
      { value: '201-500', label: '201-500 employees' },
      { value: '501-1000', label: '501-1000 employees' },
      { value: '1000+', label: '1000+ employees' }
    ]},
    { name: 'annualRevenue', label: 'Annual Revenue', dataType: 'number', operators: ['number'] },
    { name: 'website', label: 'Website', dataType: 'text', operators: ['text'] },
    { name: 'country', label: 'Country', dataType: 'text', operators: ['text'] },
    { name: 'region', label: 'Region', dataType: 'text', operators: ['text'] },
    { name: 'city', label: 'City', dataType: 'text', operators: ['text'] },
    { name: 'zipCode', label: 'Zip Code', dataType: 'text', operators: ['text'] },
    { name: 'accountTier', label: 'Account Tier', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'A', label: 'Tier A - Strategic' },
      { value: 'B', label: 'Tier B - Important' },
      { value: 'C', label: 'Tier C - Standard' }
    ]},
    { name: 'customerSegment', label: 'Customer Segment', dataType: 'text', operators: ['text'] },
    { name: 'territory', label: 'Territory', dataType: 'text', operators: ['text'] },
    { name: 'salesRegion', label: 'Sales Region', dataType: 'text', operators: ['text'] },
    { name: 'engagementScore', label: 'Engagement Score', dataType: 'number', operators: ['number'] },
    { name: 'lastContactedDate', label: 'Last Contacted Date', dataType: 'date', operators: ['date'] },
    { name: 'accountStage', label: 'Account Stage', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'prospecting', label: 'Prospecting' },
      { value: 'qualification', label: 'Qualification' },
      { value: 'proposal', label: 'Proposal' },
      { value: 'negotiation', label: 'Negotiation' },
      { value: 'closed_won', label: 'Closed Won' },
      { value: 'closed_lost', label: 'Closed Lost' }
    ]},
    { name: 'numberOfContacts', label: 'Number of Contacts', dataType: 'number', operators: ['number'] },
    { name: 'numberOfOpenOpportunities', label: 'Open Opportunities', dataType: 'number', operators: ['number'] },
    { name: 'numberOfClosedWonDeals', label: 'Closed Won Deals', dataType: 'number', operators: ['number'] },
    { name: 'totalLifetimeValue', label: 'Total Lifetime Value', dataType: 'number', operators: ['number'] },
    { name: 'paymentTerms', label: 'Payment Terms', dataType: 'text', operators: ['text'] },
    { name: 'isActive', label: 'Is Active', dataType: 'boolean', operators: ['boolean'] },
    { name: 'createdAt', label: 'Created Date', dataType: 'date', operators: ['date'] }
  ],

  documents: [
    { name: 'name', label: 'Document Name', dataType: 'text', operators: ['text'] },
    { name: 'description', label: 'Description', dataType: 'text', operators: ['text'] },
    { name: 'fileType', label: 'File Type', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'pdf', label: 'PDF' },
      { value: 'doc', label: 'Word Document' },
      { value: 'docx', label: 'Word Document (DOCX)' },
      { value: 'xls', label: 'Excel Spreadsheet' },
      { value: 'xlsx', label: 'Excel Spreadsheet (XLSX)' },
      { value: 'ppt', label: 'PowerPoint' },
      { value: 'pptx', label: 'PowerPoint (PPTX)' },
      { value: 'jpg', label: 'JPEG Image' },
      { value: 'jpeg', label: 'JPEG Image' },
      { value: 'png', label: 'PNG Image' },
      { value: 'txt', label: 'Text File' }
    ]},
    { name: 'fileSize', label: 'File Size (bytes)', dataType: 'number', operators: ['number'] },
    { name: 'category', label: 'Category', dataType: 'dropdown', operators: ['dropdown'], options: [
      { value: 'contracts', label: 'Contracts' },
      { value: 'proposals', label: 'Proposals' },
      { value: 'presentations', label: 'Presentations' },
      { value: 'marketing', label: 'Marketing Materials' },
      { value: 'financial', label: 'Financial Documents' },
      { value: 'legal', label: 'Legal Documents' },
      { value: 'other', label: 'Other' }
    ]},
    { name: 'tags', label: 'Tags', dataType: 'text', operators: ['text'] },
    { name: 'isPublic', label: 'Is Public', dataType: 'boolean', operators: ['boolean'] },
    { name: 'createdAt', label: 'Created Date', dataType: 'date', operators: ['date'] },
    { name: 'updatedAt', label: 'Updated Date', dataType: 'date', operators: ['date'] }
  ]
};

/**
 * GET /api/advanced-find/fields/:entityType
 * Get available fields for advanced find based on entity type
 */
router.get('/fields/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    
    if (!['leads', 'contacts', 'accounts', 'documents'].includes(entityType)) {
      return res.status(400).json({ error: 'Invalid entity type' });
    }

    let fields = [...ENTITY_FIELD_DEFINITIONS[entityType]];

    // Add custom fields for leads and contacts
    if (entityType === 'leads' || entityType === 'contacts') {
      try {
        const customFields = await storage.getCustomFieldDefinitions();
        
        // Filter custom fields that are searchable and active
        const searchableCustomFields = customFields
          .filter(field => field.isSearchable && field.isActive)
          .map(field => ({
            name: `custom_${field.name}`,
            label: `${field.label} (Custom)`,
            dataType: mapCustomFieldType(field.fieldType),
            operators: [mapCustomFieldType(field.fieldType)],
            isCustom: true,
            options: field.validationRules?.options?.map(opt => ({ value: opt, label: opt }))
          }));

        fields = [...fields, ...searchableCustomFields];
      } catch (error) {
        console.error('Error fetching custom fields:', error);
        // Continue without custom fields if there's an error
      }
    }

    res.json(fields);
  } catch (error) {
    console.error('Error fetching field definitions:', error);
    res.status(500).json({ error: 'Failed to fetch field definitions' });
  }
});

/**
 * POST /api/advanced-find/search
 * Execute advanced find search with complex conditions
 */
router.post('/search', async (req, res) => {
  try {
    const { entityType, groups } = req.body;
    
    if (!['leads', 'contacts', 'accounts', 'documents'].includes(entityType)) {
      return res.status(400).json({ error: 'Invalid entity type' });
    }

    if (!groups || !Array.isArray(groups) || groups.length === 0) {
      return res.status(400).json({ error: 'Invalid search groups' });
    }

    // Build SQL query based on conditions
    let results = [];

    // This is a simplified implementation - in a real system, you'd build complex SQL queries
    switch (entityType) {
      case 'leads':
        results = await storage.searchLeadsAdvanced(groups);
        break;
      case 'contacts':
        results = await storage.searchContactsAdvanced(groups);
        break;
      case 'accounts':
        results = await storage.searchAccountsAdvanced(groups);
        break;
      case 'documents':
        results = await storage.searchDocumentsAdvanced(groups);
        break;
    }

    res.json({
      entityType,
      totalResults: results.length,
      results: results,
      query: { entityType, groups }
    });
  } catch (error) {
    console.error('Error executing advanced search:', error);
    res.status(500).json({ error: 'Failed to execute search' });
  }
});

// Helper function to map custom field types to our data types
function mapCustomFieldType(customFieldType: string): 'text' | 'number' | 'date' | 'boolean' | 'dropdown' {
  switch (customFieldType) {
    case 'number':
    case 'currency':
      return 'number';
    case 'date':
    case 'datetime':
      return 'date';
    case 'boolean':
    case 'checkbox':
      return 'boolean';
    case 'dropdown':
    case 'multiselect':
    case 'radio':
      return 'dropdown';
    case 'text':
    case 'textarea':
    case 'email':
    case 'phone':
    case 'url':
    default:
      return 'text';
  }
}

export { router as advancedFindRoutes };