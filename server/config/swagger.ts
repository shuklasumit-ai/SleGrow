import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'LeadNexus Proposal System API',
      version: '1.0.0',
      description: 'API documentation for the LeadNexus Proposal System - Phase 1 Foundation',
      contact: {
        name: 'LeadNexus CRM',
        email: 'support@leadnexus.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development server'
      }
    ],
    components: {
      schemas: {
        ProposalTemplate: {
          type: 'object',
          required: ['name', 'templateType', 'industry'],
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'Standard Business Proposal' },
            description: { type: 'string', example: 'A comprehensive business proposal template' },
            templateType: { 
              type: 'string', 
              enum: ['standard', 'technical', 'creative', 'financial'],
              example: 'standard'
            },
            industry: { type: 'string', example: 'technology' },
            stylingConfig: {
              type: 'object',
              properties: {
                primaryColor: { type: 'string', example: '#2563eb' },
                secondaryColor: { type: 'string', example: '#64748b' },
                fontFamily: { type: 'string', example: 'Inter' },
                fontSize: { type: 'string', example: '14px' },
                logoPosition: { type: 'string', example: 'top-left' }
              }
            },
            isActive: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        ProposalComponent: {
          type: 'object',
          required: ['templateId', 'componentType', 'order'],
          properties: {
            id: { type: 'integer', example: 1 },
            templateId: { type: 'integer', example: 1 },
            componentType: {
              type: 'string',
              enum: ['cover_page', 'cover_letter', 'executive_summary', 'product_specs', 'financial_quote', 'special_conditions', 'conclusion'],
              example: 'cover_page'
            },
            name: { type: 'string', example: 'Company Cover Page' },
            order: { type: 'integer', example: 1 },
            templateData: {
              type: 'object',
              properties: {
                title: { type: 'string', example: 'Business Proposal' },
                content: { type: 'string', example: 'Template content with merge fields' },
                mergeFields: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['{{company_name}}', '{{contact_name}}', '{{proposal_date}}']
                }
              }
            },
            isRequired: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        Proposal: {
          type: 'object',
          required: ['leadId', 'templateId', 'title'],
          properties: {
            id: { type: 'integer', example: 1 },
            proposalNumber: { type: 'string', example: 'P-20250201-0001' },
            title: { type: 'string', example: 'Software Development Proposal' },
            leadId: { type: 'integer', example: 5 },
            quoteId: { type: 'integer', example: 3 },
            templateId: { type: 'integer', example: 1 },
            status: {
              type: 'string',
              enum: ['draft', 'in_review', 'sent', 'viewed', 'accepted', 'rejected', 'expired'],
              example: 'draft'
            },
            generatedAt: { type: 'string', format: 'date-time' },
            sentAt: { type: 'string', format: 'date-time' },
            viewedAt: { type: 'string', format: 'date-time' },
            respondedAt: { type: 'string', format: 'date-time' },
            expiresAt: { type: 'string', format: 'date-time' },
            pdfPath: { type: 'string', example: '/documents/proposals/P-20250201-0001.pdf' },
            wordPath: { type: 'string', example: '/documents/proposals/P-20250201-0001.docx' },
            metadata: {
              type: 'object',
              properties: {
                customerName: { type: 'string', example: 'Acme Corporation' },
                customerEmail: { type: 'string', example: 'contact@acme.com' },
                totalValue: { type: 'number', example: 25000.00 },
                currency: { type: 'string', example: 'USD' }
              }
            },
            createdBy: { type: 'integer', example: 1 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        ProposalStatistics: {
          type: 'object',
          properties: {
            total: { type: 'integer', example: 25 },
            draft: { type: 'integer', example: 8 },
            in_review: { type: 'integer', example: 3 },
            sent: { type: 'integer', example: 10 },
            viewed: { type: 'integer', example: 7 },
            accepted: { type: 'integer', example: 4 },
            rejected: { type: 'integer', example: 2 },
            expired: { type: 'integer', example: 1 }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Resource not found' },
            details: { type: 'string', example: 'The requested proposal template does not exist' }
          }
        }
      },
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [
      {
        BearerAuth: []
      }
    ]
  },
  apis: ['./server/routes/proposal-routes.ts']
};

const specs = swaggerJSDoc(options);

export const setupSwagger = (app: Express) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'LeadNexus Proposal API',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
      showExtensions: true,
      showCommonExtensions: true
    }
  }));
  
  // Serve the raw OpenAPI spec as JSON
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
};

export default specs;