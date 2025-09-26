import { db } from '../db';
import { proposals } from '@shared/schema';
import { desc } from 'drizzle-orm';

/**
 * Generate a unique proposal number in format P-YYYYMMDD-XXXX
 */
export async function generateProposalNumber(): Promise<string> {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const datePrefix = `P-${year}${month}${day}`;

  // Find the latest proposal number for today
  const latestProposal = await db
    .select({ proposalNumber: proposals.proposalNumber })
    .from(proposals)
    .where(proposals.proposalNumber.like(`${datePrefix}%`))
    .orderBy(desc(proposals.proposalNumber))
    .limit(1);

  let sequence = 1;
  if (latestProposal.length > 0) {
    const lastNumber = latestProposal[0].proposalNumber;
    const lastSequence = parseInt(lastNumber.split('-')[2] || '0');
    sequence = lastSequence + 1;
  }

  return `${datePrefix}-${String(sequence).padStart(4, '0')}`;
}

/**
 * Get default component types for proposal templates
 */
export const getDefaultComponentTypes = () => [
  {
    type: 'cover_page',
    name: 'Cover Page',
    description: 'Title page with company branding and proposal details',
    sortOrder: 1,
    isRequired: true
  },
  {
    type: 'cover_letter',
    name: 'Cover Letter & Executive Summary',
    description: 'Introduction and executive summary',
    sortOrder: 2,
    isRequired: true
  },
  {
    type: 'specifications',
    name: 'Product/Service Specifications',
    description: 'Detailed specifications and features',
    sortOrder: 3,
    isRequired: true
  },
  {
    type: 'financial_quote',
    name: 'Financial Quote',
    description: 'Pricing, terms, and financial details',
    sortOrder: 4,
    isRequired: true
  },
  {
    type: 'special_conditions',
    name: 'Special Conditions',
    description: 'Terms, conditions, and legal requirements',
    sortOrder: 5,
    isRequired: false
  },
  {
    type: 'conclusion',
    name: 'Conclusion',
    description: 'Next steps and closing information',
    sortOrder: 6,
    isRequired: true
  }
];

/**
 * Validate component dependencies and ordering
 */
export function validateComponentOrdering(components: any[]): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check if financial_quote exists
  const hasFinancialQuote = components.some(c => c.componentType === 'financial_quote');
  if (!hasFinancialQuote) {
    errors.push('Financial Quote component is required for all proposals');
  }

  // Check sort order consistency
  const sortOrders = components.map(c => c.sortOrder).sort((a, b) => a - b);
  for (let i = 0; i < sortOrders.length - 1; i++) {
    if (sortOrders[i] === sortOrders[i + 1]) {
      errors.push('Components cannot have duplicate sort orders');
      break;
    }
  }

  // Validate component types
  const validTypes = ['cover_page', 'cover_letter', 'specifications', 'financial_quote', 'special_conditions', 'conclusion'];
  const invalidTypes = components.filter(c => !validTypes.includes(c.componentType));
  if (invalidTypes.length > 0) {
    errors.push(`Invalid component types: ${invalidTypes.map(c => c.componentType).join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Get merge fields available for different component types
 */
export function getAvailableMergeFields(componentType: string): string[] {
  const commonFields = [
    '{{company_name}}',
    '{{company_address}}',
    '{{company_phone}}',
    '{{company_email}}',
    '{{proposal_number}}',
    '{{proposal_date}}',
    '{{proposal_title}}',
    '{{valid_until}}'
  ];

  const clientFields = [
    '{{client_name}}',
    '{{client_company}}',
    '{{client_email}}',
    '{{client_phone}}',
    '{{client_address}}',
    '{{contact_name}}',
    '{{contact_title}}'
  ];

  const leadFields = [
    '{{lead_name}}',
    '{{lead_email}}',
    '{{lead_phone}}',
    '{{lead_company}}',
    '{{lead_industry}}',
    '{{lead_source}}'
  ];

  switch (componentType) {
    case 'cover_page':
      return [...commonFields, ...clientFields, ...leadFields];
    
    case 'cover_letter':
      return [...commonFields, ...clientFields, ...leadFields];
    
    case 'specifications':
      return [...commonFields, '{{product_names}}', '{{product_descriptions}}', '{{product_specifications}}'];
    
    case 'financial_quote':
      return [
        ...commonFields,
        '{{quote_subtotal}}',
        '{{quote_tax}}',
        '{{quote_total}}',
        '{{currency}}',
        '{{payment_terms}}',
        '{{line_items}}',
        '{{discount_amount}}'
      ];
    
    case 'special_conditions':
      return [...commonFields, '{{delivery_terms}}', '{{warranty_period}}', '{{support_terms}}'];
    
    case 'conclusion':
      return [...commonFields, ...clientFields, '{{next_steps}}', '{{project_timeline}}'];
    
    default:
      return commonFields;
  }
}

/**
 * Generate default template data for component types
 */
export function getDefaultTemplateData(componentType: string): any {
  switch (componentType) {
    case 'cover_page':
      return {
        html: `
          <div class="cover-page">
            <div class="header">
              <img src="{{company_logo}}" alt="{{company_name}}" class="logo" />
              <div class="company-info">
                <h1>{{company_name}}</h1>
                <p>{{company_address}}</p>
                <p>{{company_phone}} | {{company_email}}</p>
              </div>
            </div>
            <div class="proposal-title">
              <h1>{{proposal_title}}</h1>
              <h2>Proposal #{{proposal_number}}</h2>
              <p class="date">{{proposal_date}}</p>
            </div>
            <div class="client-info">
              <h3>Prepared for:</h3>
              <p><strong>{{client_name}}</strong></p>
              <p>{{client_company}}</p>
              <p>{{client_address}}</p>
              <p>{{client_email}} | {{client_phone}}</p>
            </div>
          </div>
        `,
        styles: {
          '.cover-page': { padding: '2rem', textAlign: 'center' },
          '.header': { display: 'flex', justifyContent: 'space-between', marginBottom: '3rem' },
          '.logo': { maxHeight: '100px' },
          '.proposal-title': { margin: '4rem 0' },
          '.client-info': { textAlign: 'left', margin: '3rem 0' }
        }
      };

    case 'cover_letter':
      return {
        html: `
          <div class="cover-letter">
            <div class="date">{{proposal_date}}</div>
            <div class="recipient">
              <p>{{contact_name}}</p>
              <p>{{client_company}}</p>
              <p>{{client_address}}</p>
            </div>
            <div class="salutation">
              <p>Dear {{contact_name}},</p>
            </div>
            <div class="body">
              <p>Thank you for considering {{company_name}} for your upcoming project. We are pleased to present this comprehensive proposal for {{proposal_title}}.</p>
              
              <h3>Executive Summary</h3>
              <p>This proposal outlines our understanding of your requirements, our recommended solution, and the associated investment. We believe our approach will deliver exceptional value and exceed your expectations.</p>
              
              <p>We look forward to discussing this proposal with you and answering any questions you may have.</p>
            </div>
            <div class="closing">
              <p>Sincerely,</p>
              <p><strong>{{company_name}}</strong></p>
            </div>
          </div>
        `,
        styles: {
          '.cover-letter': { padding: '2rem', lineHeight: '1.6' },
          '.date': { textAlign: 'right', marginBottom: '2rem' },
          '.recipient': { marginBottom: '2rem' },
          '.body': { margin: '2rem 0' },
          '.closing': { marginTop: '3rem' }
        }
      };

    case 'financial_quote':
      return {
        html: `
          <div class="financial-quote">
            <h2>Investment Summary</h2>
            <div class="quote-details">
              {{line_items}}
            </div>
            <div class="totals">
              <div class="subtotal">
                <span>Subtotal:</span>
                <span>{{quote_subtotal}}</span>
              </div>
              <div class="tax">
                <span>Tax:</span>
                <span>{{quote_tax}}</span>
              </div>
              <div class="total">
                <span><strong>Total:</strong></span>
                <span><strong>{{quote_total}}</strong></span>
              </div>
            </div>
            <div class="terms">
              <h3>Payment Terms</h3>
              <p>{{payment_terms}}</p>
              <p>This proposal is valid until {{valid_until}}.</p>
            </div>
          </div>
        `,
        styles: {
          '.financial-quote': { padding: '2rem' },
          '.totals': { borderTop: '1px solid #ccc', paddingTop: '1rem', marginTop: '2rem' },
          '.total': { fontSize: '1.2em', borderTop: '2px solid #333', paddingTop: '0.5rem', marginTop: '0.5rem' },
          '.terms': { marginTop: '2rem', padding: '1rem', backgroundColor: '#f9f9f9' }
        }
      };

    default:
      return {
        html: `<div class="component"><h2>{{component_name}}</h2><p>Custom content goes here...</p></div>`,
        styles: {
          '.component': { padding: '2rem' }
        }
      };
  }
}