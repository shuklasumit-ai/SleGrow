import { db } from '../db';
import { documentTaxonomy } from '../../shared/schema';

export async function createDefaultTaxonomy() {
  console.log('Creating default document taxonomy structure...');

  const taxonomyData = [
    // 1. Lead Management
    {
      name: 'Lead Management',
      description: 'Documents related to prospect and lead lifecycle management',
      path: '/Lead Management',
      level: 0,
      isSystemProtected: true,
      icon: 'target',
      color: 'blue',
      linkedEntityTypes: ['lead'],
      children: [
        { name: 'Proposals', description: 'Sales proposals, quotes, and pricing documents', icon: 'file-text', color: 'green' },
        { name: 'Presentations', description: 'Sales decks, product demos, capability presentations', icon: 'presentation', color: 'purple' },
        { name: 'Communications', description: 'Email threads, meeting notes, call summaries', icon: 'message-circle', color: 'yellow' },
        { name: 'Legal', description: 'NDAs, preliminary agreements, compliance documents', icon: 'scale', color: 'red' },
        { name: 'Technical', description: 'Technical specifications, requirements, proof-of-concepts', icon: 'settings', color: 'gray' },
        { name: 'Competitive', description: 'Competitive analysis, comparison documents', icon: 'bar-chart', color: 'orange' },
        { name: 'References', description: 'Case studies, testimonials, reference materials', icon: 'star', color: 'indigo' }
      ]
    },

    // 2. Account Management
    {
      name: 'Account Management',
      description: 'Documents for established customers and account relationship management',
      path: '/Account Management',
      level: 0,
      isSystemProtected: true,
      icon: 'building',
      color: 'green',
      linkedEntityTypes: ['account', 'contact'],
      children: [
        { name: 'Contracts', description: 'Master agreements, SOWs, amendments, renewals', icon: 'file-signature', color: 'red' },
        { name: 'Invoices', description: 'Billing documents, payment records, financial statements', icon: 'receipt', color: 'green' },
        { name: 'Support', description: 'Support tickets, issue resolutions, maintenance records', icon: 'life-buoy', color: 'blue' },
        { name: 'Compliance', description: 'Regulatory documents, certifications, audit materials', icon: 'shield-check', color: 'purple' },
        { name: 'Account Planning', description: 'Account strategies, expansion plans, relationship maps', icon: 'map', color: 'orange' },
        { name: 'Communications', description: 'Regular check-ins, QBRs, escalation documents', icon: 'message-circle', color: 'yellow' },
        { name: 'Onboarding', description: 'Implementation guides, training materials, setup docs', icon: 'rocket', color: 'indigo' }
      ]
    },

    // 3. Products
    {
      name: 'Products',
      description: 'Product and service-related documentation and collateral',
      path: '/Products',
      level: 0,
      isSystemProtected: true,
      icon: 'package',
      color: 'purple',
      linkedEntityTypes: ['product'],
      children: [
        { name: 'Documentation', description: 'User manuals, technical specs, installation guides', icon: 'book', color: 'blue' },
        { name: 'Marketing Materials', description: 'Brochures, datasheets, feature comparisons', icon: 'megaphone', color: 'pink' },
        { name: 'Training', description: 'Training materials, certification guides, best practices', icon: 'graduation-cap', color: 'green' },
        { name: 'Updates', description: 'Release notes, upgrade guides, change notifications', icon: 'refresh-cw', color: 'orange' },
        { name: 'Pricing', description: 'Price lists, discount structures, pricing strategies', icon: 'dollar-sign', color: 'green' },
        { name: 'Roadmap', description: 'Product roadmaps, feature requests, enhancement plans', icon: 'route', color: 'purple' },
        { name: 'Integrations', description: 'API docs, integration guides, third-party connectors', icon: 'link', color: 'gray' }
      ]
    },

    // 4. Templates
    {
      name: 'Templates',
      description: 'Standardized documents and templates for operational efficiency',
      path: '/Templates',
      level: 0,
      isSystemProtected: true,
      icon: 'layout-template',
      color: 'orange',
      linkedEntityTypes: [],
      children: [
        { name: 'Sales', description: 'Proposal templates, quote formats, presentation templates', icon: 'target', color: 'blue' },
        { name: 'Legal', description: 'Contract templates, agreement forms, standard clauses', icon: 'scale', color: 'red' },
        { name: 'Marketing', description: 'Email templates, campaign materials, brand assets', icon: 'megaphone', color: 'pink' },
        { name: 'Operations', description: 'Process documents, checklists, standard procedures', icon: 'cog', color: 'gray' },
        { name: 'Communication', description: 'Letter templates, email signatures, response templates', icon: 'mail', color: 'yellow' },
        { name: 'Reports', description: 'Report templates, dashboard layouts, KPI frameworks', icon: 'bar-chart-3', color: 'green' },
        { name: 'Onboarding', description: 'New client packages, setup checklists, welcome kits', icon: 'user-plus', color: 'indigo' }
      ]
    },

    // 5. Internal
    {
      name: 'Internal',
      description: 'Internal company documents and administrative materials',
      path: '/Internal',
      level: 0,
      isSystemProtected: true,
      icon: 'building-2',
      color: 'gray',
      linkedEntityTypes: [],
      children: [
        { name: 'Policies', description: 'Company policies, procedures, HR documents', icon: 'clipboard-list', color: 'red' },
        { name: 'Training', description: 'Internal training materials, onboarding guides', icon: 'graduation-cap', color: 'green' },
        { name: 'Legal', description: 'Corporate legal documents, compliance materials', icon: 'scale', color: 'red' },
        { name: 'Finance', description: 'Internal financial documents, budgets, forecasts', icon: 'calculator', color: 'green' },
        { name: 'HR', description: 'Employee documents, performance reviews, org charts', icon: 'users', color: 'blue' },
        { name: 'IT', description: 'System documentation, security policies, technical guides', icon: 'server', color: 'gray' },
        { name: 'Strategy', description: 'Business plans, strategic documents, market analysis', icon: 'trending-up', color: 'purple' }
      ]
    }
  ];

  try {
    // Insert parent categories first
    for (const category of taxonomyData) {
      const { children, ...parentData } = category;
      
      const [parentTaxonomy] = await db
        .insert(documentTaxonomy)
        .values({
          ...parentData,
          documentCount: 0,
          isActive: true,
          createdBy: 1, // Default to superadmin
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();

      console.log(`Created parent category: ${parentTaxonomy.name}`);

      // Insert child categories
      for (const child of children) {
        const childPath = `${parentData.path}/${child.name}`;
        
        const [childTaxonomy] = await db
          .insert(documentTaxonomy)
          .values({
            ...child,
            parentId: parentTaxonomy.id,
            path: childPath,
            level: 1,
            isSystemProtected: true,
            linkedEntityTypes: parentData.linkedEntityTypes,
            documentCount: 0,
            isActive: true,
            createdBy: 1, // Default to superadmin
            createdAt: new Date(),
            updatedAt: new Date()
          })
          .returning();

        console.log(`  Created subfolder: ${childTaxonomy.name} (${childPath})`);
      }
    }

    console.log('Default document taxonomy created successfully!');
    return true;
  } catch (error) {
    console.error('Error creating default taxonomy:', error);
    throw error;
  }
}