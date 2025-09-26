/**
 * Dynamic Options API Routes
 * Provides dynamic option values for select/multiselect fields based on different data sources
 */

import express from 'express';
import { db } from '../db';
import { 
  users, 
  departments, 
  activityTypes, 
  leadStages,
  emailTemplates,
  activityTemplates,
  globalLists,
  globalListItems,
  products,
  productTypes,
  currencies,
  accounts,
  contacts,
  industries
} from '../../shared/schema';
import { eq, and, desc } from 'drizzle-orm';

const router = express.Router();

interface DynamicOptionRequest {
  type: 'manual' | 'master_data' | 'templates' | 'global_lists';
  config?: {
    entity?: string;
    templateType?: string;
    listId?: number;
    displayField?: string;
    valueField?: string;
    filters?: Record<string, any>;
  };
}

interface OptionItem {
  value: string | number;
  label: string;
  metadata?: Record<string, any>;
}

// GET /api/dynamic-options - Fetch options based on data source configuration
router.post('/api/dynamic-options', async (req, res) => {
  try {
    const { type, config } = req.body as DynamicOptionRequest;
    
    let options: OptionItem[] = [];
    
    switch (type) {
      case 'master_data':
        options = await getMasterDataOptions(config?.entity || '', config);
        break;
        
      case 'templates':
        options = await getTemplateOptions(config?.templateType || '', config);
        break;
        
      case 'global_lists':
        options = await getGlobalListOptions(config?.listId || 0, config);
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid data source type' });
    }
    
    res.json({ options });
    
  } catch (error) {
    console.error('Error fetching dynamic options:', error);
    res.status(500).json({ error: 'Failed to fetch options' });
  }
});

// GET /api/dynamic-options/master-data-entities - Get available master data entities
router.get('/api/dynamic-options/master-data-entities', async (req, res) => {
  try {
    const entities = [
      { value: 'departments', label: 'Departments' },
      { value: 'users', label: 'Users' },
      { value: 'activity_types', label: 'Activity Types' },
      { value: 'lead_stages', label: 'Lead Stages' },
      { value: 'lead_sources', label: 'Lead Sources' }
    ];
    
    res.json({ entities });
  } catch (error) {
    console.error('Error fetching master data entities:', error);
    res.status(500).json({ error: 'Failed to fetch entities' });
  }
});

// GET /api/dynamic-options/template-types - Get available template types
router.get('/api/dynamic-options/template-types', async (req, res) => {
  try {
    const templateTypes = [
      { value: 'email_templates', label: 'Email Templates' },
      { value: 'activity_templates', label: 'Activity Templates' }
    ];
    
    res.json({ templateTypes });
  } catch (error) {
    console.error('Error fetching template types:', error);
    res.status(500).json({ error: 'Failed to fetch template types' });
  }
});

// Helper function to fetch master data options
async function getMasterDataOptions(entity: string, config?: any): Promise<OptionItem[]> {
  const displayField = config?.displayField || 'name';
  const valueField = config?.valueField || 'id';
  
  switch (entity) {
    case 'departments':
      const departments_data = await db.select().from(departments).where(eq(departments.isActive, true));
      return departments_data.map(item => ({
        value: item[valueField] || item.id,
        label: item[displayField] || item.name,
        metadata: { id: item.id, description: item.description }
      }));
      
    case 'users':
      const users_data = await db.select({
        id: users.id,
        name: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: users.role
      }).from(users).where(eq(users.status, 'active'));
      
      return users_data.map(item => ({
        value: item[valueField] || item.id,
        label: displayField === 'email' ? item.email : 
               displayField === 'role' ? item.role :
               `${item.name || ''} ${item.lastName || ''}`.trim() || item.email,
        metadata: { id: item.id, email: item.email, role: item.role }
      }));
      
    case 'activity_types':
      const activity_types_data = await db.select().from(activityTypes).where(eq(activityTypes.isActive, true));
      return activity_types_data.map(item => ({
        value: item[valueField] || item.id,
        label: item[displayField] || item.name,
        metadata: { id: item.id, code: item.code, icon: item.icon }
      }));
      
    case 'lead_stages':
      const lead_stages_data = await db.select().from(leadStages).where(eq(leadStages.isActive, true));
      return lead_stages_data.map(item => ({
        value: item[valueField] || item.id,
        label: item[displayField] || item.name,
        metadata: { id: item.id, color: item.color, sortOrder: item.sortOrder }
      }));
      
    case 'lead_sources':
      const lead_sources_data = await db.select().from(leadSources).where(eq(leadSources.isActive, true));
      return lead_sources_data.map(item => ({
        value: item[valueField] || item.id,
        label: item[displayField] || item.name,
        metadata: { id: item.id }
      }));
      
    default:
      return [];
  }
}

// Helper function to fetch template options
async function getTemplateOptions(templateType: string, config?: any): Promise<OptionItem[]> {
  const displayField = config?.displayField || 'name';
  const valueField = config?.valueField || 'id';
  
  switch (templateType) {
    case 'email_templates':
      const email_templates_data = await db.select().from(emailTemplates).where(
        and(eq(emailTemplates.isActive, true), eq(emailTemplates.isPublic, true))
      ).orderBy(desc(emailTemplates.createdAt));
      
      return email_templates_data.map(item => ({
        value: item[valueField] || item.id,
        label: item[displayField] || item.name,
        metadata: { id: item.id, subject: item.subject, categoryId: item.categoryId }
      }));
      
    case 'activity_templates':
      const activity_templates_data = await db.select().from(activityTemplates).where(
        eq(activityTemplates.isActive, true)
      ).orderBy(desc(activityTemplates.createdAt));
      
      return activity_templates_data.map(item => ({
        value: item[valueField] || item.id,
        label: item[displayField] || item.name,
        metadata: { id: item.id, description: item.description, activityTypeId: item.activityTypeId }
      }));
      
    default:
      return [];
  }
}

// Helper function to fetch global list options
async function getGlobalListOptions(listId: number, config?: any): Promise<OptionItem[]> {
  if (!listId) return [];
  
  const displayField = config?.displayField || 'value';
  const valueField = config?.valueField || 'value';
  
  const list_items = await db.select().from(globalListItems).where(
    and(eq(globalListItems.listId, listId), eq(globalListItems.isActive, true))
  ).orderBy(globalListItems.sortOrder, globalListItems.value);
  
  return list_items.map(item => ({
    value: item[valueField] || item.value,
    label: item[displayField] || item.value,
    metadata: { 
      id: item.id, 
      description: item.description,
      sortOrder: item.sortOrder,
      color: item.color
    }
  }));
}

export default router;