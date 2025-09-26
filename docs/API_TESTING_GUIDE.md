# LeadNexus Proposal System API Testing Guide

## 🚀 Quick Access Links

- **Swagger UI**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
- **API Test Page**: [http://localhost:5000/api-test](http://localhost:5000/api-test)
- **Raw OpenAPI Spec**: [http://localhost:5000/api-docs.json](http://localhost:5000/api-docs.json)

## 📋 Available Endpoints

### Proposal Templates
- `GET /api/proposals/templates` - List all templates
- `GET /api/proposals/templates/:id` - Get specific template
- `POST /api/proposals/templates` - Create new template
- `PUT /api/proposals/templates/:id` - Update template
- `DELETE /api/proposals/templates/:id` - Delete template

### Proposal Components
- `GET /api/proposals/templates/:id/components` - Get template components
- `POST /api/proposals/components` - Create new component
- `PUT /api/proposals/components/:id` - Update component
- `DELETE /api/proposals/components/:id` - Delete component

### Proposals
- `GET /api/proposals` - List all proposals
- `GET /api/proposals/statistics` - Get proposal statistics
- `GET /api/proposals/:id` - Get specific proposal
- `POST /api/proposals` - Create new proposal
- `PUT /api/proposals/:id` - Update proposal
- `DELETE /api/proposals/:id` - Delete proposal
- `GET /api/proposals/:id/activity` - Get proposal activity log

## 🧪 Test Data Examples

### Create Proposal Template
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{
    "name": "Technology Proposal Template",
    "templateType": "standard",
    "industry": "technology", 
    "description": "Standard template for technology proposals",
    "stylingConfig": {
      "primaryColor": "#2563eb",
      "secondaryColor": "#64748b",
      "fontFamily": "Inter",
      "fontSize": "14px"
    }
  }' \
  http://localhost:5000/api/proposals/templates
```

### Create Proposal Component
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{
    "templateId": 1,
    "componentType": "cover_page",
    "name": "Company Cover Page",
    "order": 1,
    "templateData": {
      "title": "Business Proposal",
      "content": "Welcome to our proposal for {{company_name}}",
      "mergeFields": ["{{company_name}}", "{{contact_name}}", "{{proposal_date}}"]
    },
    "isRequired": true
  }' \
  http://localhost:5000/api/proposals/components
```

### Create Proposal
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{
    "title": "Software Development Proposal",
    "leadId": 1,
    "templateId": 1,
    "metadata": {
      "customerName": "Acme Corporation",
      "customerEmail": "contact@acme.com",
      "totalValue": 25000,
      "currency": "USD"
    }
  }' \
  http://localhost:5000/api/proposals
```

## 📊 Testing Statistics
```bash
curl http://localhost:5000/api/proposals/statistics
```

## 🔍 Validation Rules

### Proposal Template Fields
- `name`: Required string
- `templateType`: Required enum (standard, technical, creative, financial)
- `industry`: Required string
- `description`: Optional string
- `stylingConfig`: Optional object with color and font settings

### Proposal Component Fields
- `templateId`: Required integer (must exist)
- `componentType`: Required enum (cover_page, cover_letter, executive_summary, product_specs, financial_quote, special_conditions, conclusion)
- `name`: Required string
- `order`: Required integer (display order)
- `templateData`: Required object with content and merge fields
- `isRequired`: Optional boolean (default: false)

### Proposal Fields
- `title`: Required string
- `leadId`: Required integer (must exist)
- `templateId`: Required integer (must exist)
- `quoteId`: Optional integer
- `metadata`: Optional object with customer information

## 🎯 Test Scenarios

### Scenario 1: Basic Template Creation
1. Create a template via POST
2. Verify it appears in GET /templates
3. Get the specific template by ID
4. Update the template styling
5. Check statistics reflect the new template

### Scenario 2: Complete Proposal Workflow
1. Create a proposal template
2. Add components to the template
3. Create a proposal using the template
4. Update proposal status
5. View activity log

### Scenario 3: Data Validation Testing
1. Try creating template with missing required fields
2. Try creating component with invalid componentType
3. Try creating proposal with non-existent leadId
4. Verify proper error responses

## 🔧 Development Notes

- All endpoints use JSON content type
- Authentication is currently optional for testing
- Database tables are created automatically
- Proposal numbers are auto-generated (P-YYYYMMDD-XXXX format)
- Activity logging is automatic for all operations

## 🚨 Known Issues

- Authentication middleware needs to be properly integrated
- Some validation errors may need refinement
- File upload/download endpoints are planned for Phase 2

## 📈 Success Metrics

The API should support:
- ✅ Template management (CRUD operations)
- ✅ Component management with proper ordering
- ✅ Proposal lifecycle tracking
- ✅ Statistics and reporting
- ✅ Activity logging
- ✅ Comprehensive validation
- ✅ Swagger documentation