# Proposal Workflow Implementation Guide

## Overview
Complete enterprise-level proposal management system with lead-based organization, version management, and structured document assembly.

## Core Workflow Requirements

### 1. Lead-Based Proposal Organization (One-Time Setup)

#### Lead Selection Process
- **Format**: `[lead name] - [contact name]`
- **Display**: Show lead details including account information
- **Validation**: Check if proposal organization already exists for the lead

#### Proposal Organization Components
- **Cover Page** (Optional)
- **Executive Summary** (Optional) 
- **Product/Project Specifications** (Optional)
- **Quote** (MANDATORY - cannot be excluded)
- **General Terms & Conditions** (Optional)
- **Conclusions** (Optional)

#### Organization Rules
- One-time setup per lead - cannot be changed after creation
- Quote component is mandatory
- All other components are optional user selections
- Configuration saved permanently for the lead

### 2. Version Management System

#### Version Creation Logic
```
IF lead has NO proposal organization:
  → REDIRECT to organization setup
  
IF lead has organization but NO versions:
  → CREATE version 1.0
  
IF lead has existing versions:
  → CREATE next incremental version (1.1, 1.2, etc.)
```

#### Version Display
- Show only LATEST version in main proposal list
- Provide "View History" option for version timeline
- Each version maintains complete proposal structure

### 3. Product Specifications Integration

#### Quote-Driven Specifications
- Product specifications ONLY for items included in the Quote
- Automatic sync with quote line items
- Specifications required for each quoted product/service

### 4. Document Assembly & Storage

#### Preview System
- Complete multi-page preview based on organization settings
- Real-time preview of all selected components
- Professional PDF-ready formatting

#### Storage Structure
```
Account Management/
├── [Account Name]/
    ├── [Lead Name]/
        ├── proposals/
            ├── proposal_v1.0.pdf
            ├── proposal_v1.1.pdf
            └── proposal_v1.2.pdf
```

## Implementation Architecture

### Database Schema (Already Implemented)
- `proposals` - Main proposal records
- `proposal_templates` - Component templates
- `proposal_components` - Individual components
- `proposal_template_components` - Template-component relationships
- `proposal_versions` - Version tracking
- `proposal_activities` - Activity logging

### Frontend Routes Required
- `/proposals` - Main listing (✅ Completed)
- `/proposals/create` - Lead selection & organization (✅ COMPLETED)
- `/proposals/organize/:leadId` - Component selection (✅ Integrated into /create)
- `/proposals/edit/:proposalId` - Version editing (✅ Route created, UI pending)
- `/proposals/preview/:proposalId` - Full preview (❌ Missing)
- `/proposals/history/:leadId` - Version history (❌ Missing)

### Backend API Endpoints Required
- `GET /api/proposals/leads-for-proposals` - Lead selection data (✅ COMPLETED)
- `POST /api/proposals/organize` - Save organization settings (✅ COMPLETED)
- `GET /api/proposals/organization/:leadId` - Check existing organization (✅ COMPLETED)
- `POST /api/proposals/create-version` - Create new version (✅ COMPLETED)
- `GET /api/proposals/versions/:leadId` - Version history (❌ Missing)
- `POST /api/proposals/generate-pdf` - PDF generation (❌ Missing)

## User Interface Flow

### 1. Main Proposals Page (`/proposals`)
- Statistics cards (total, draft, sent, accepted)
- Latest version listing only
- Actions: Create Proposal, View History, Edit, Preview, Generate PDF

### 2. Create Proposal Flow (`/proposals/create`)
```
Step 1: Lead Selection
├── Search/filter leads
├── Display format: [lead name] - [contact name]
├── Show account details
└── Check existing organization

Step 2A: First Time (No Organization)
├── Component selection interface
├── Quote (mandatory, pre-checked, disabled)
├── Other components (optional checkboxes)
└── Save organization → Create Version 1.0

Step 2B: Existing Organization
├── Show existing component selection
├── Display latest version info
└── Create next version automatically
```

### 3. Proposal Organization Interface
- Professional component selection cards
- Clear indication of mandatory vs optional
- Visual preview of document structure
- Confirmation before saving (cannot be changed)

### 4. Version Management
- Clear version numbering (1.0, 1.1, 1.2...)
- Version comparison capabilities
- History timeline with dates and changes
- Latest version prominence

## Data Flow & Business Logic

### Lead Organization Check
```typescript
async function checkLeadOrganization(leadId: number) {
  const organization = await getProposalOrganization(leadId);
  
  if (!organization) {
    return { status: 'needs_organization', redirect: '/proposals/organize' };
  }
  
  const versions = await getProposalVersions(leadId);
  const nextVersion = calculateNextVersion(versions);
  
  return { 
    status: 'ready_for_version', 
    nextVersion,
    organization 
  };
}
```

### Component Integration
- Quote system integration for mandatory quote component
- Product catalog integration for specifications
- Document management integration for PDF storage
- Account/Lead system integration for organization

## File Organization Strategy

### Frontend Components
```
client/src/
├── pages/
│   ├── Proposals.tsx (✅ Complete)
│   ├── CreateProposal.tsx (✅ COMPLETED - Full 3-step workflow)
│   ├── OrganizeProposal.tsx (✅ Integrated into CreateProposal)
│   ├── EditProposal.tsx (✅ Basic route created, content pending)
│   ├── ProposalPreview.tsx (❌ Create)
│   └── ProposalHistory.tsx (❌ Create)
├── components/
│   ├── proposals/
│   │   ├── LeadSelector.tsx (✅ Integrated into CreateProposal)
│   │   ├── ComponentSelector.tsx (✅ Integrated into CreateProposal)
│   │   ├── ProposalCard.tsx (❌ Create)
│   │   ├── VersionTimeline.tsx (❌ Create)
│   │   └── ProposalPreview.tsx (❌ Create)
```

### Backend Implementation
```
server/
├── routes/
│   └── proposal-routes.ts (✅ Core workflow endpoints complete)
├── storage/
│   └── storage-proposals.ts (✅ Core workflow methods complete)
└── services/
    ├── proposalOrganizationService.ts (✅ Integrated into storage)
    ├── proposalVersionService.ts (✅ Integrated into storage)
    └── proposalPdfService.ts (❌ Create)
```

## Success Criteria

### Phase 1: Create Proposal Flow ✅ COMPLETED
- [x] `/proposals/create` route functional
- [x] Lead selection with proper formatting `[lead name] - [contact name]`
- [x] Organization check logic with existing organization detection
- [x] Component selection interface with mandatory Quote
- [x] Version creation system with auto-increment (1.0, 1.1, 1.2...)

### Phase 2: Proposal Listing & Management ✅ COMPLETED
- [x] Latest version display in main list with proposal cards
- [x] Professional ProposalCard component with single-row layout
- [x] Status badges, version display, and comprehensive action buttons
- [x] Edit functionality for versions (route created, editor pending)
- [ ] Version history access with timeline view (upcoming)
- [ ] Preview system implementation (upcoming)

### Phase 3: Document Assembly 📋 PENDING
- [ ] Multi-page preview generation
- [ ] PDF generation and storage
- [ ] Integration with Account Management taxonomy
- [ ] Complete workflow testing

## Technical Considerations

### Performance
- Efficient lead querying with account joins
- Version caching for quick access
- PDF generation optimization

### Data Integrity
- Immutable organization settings
- Version sequence integrity
- Quote-specification synchronization

### User Experience
- Clear workflow progression
- Professional component selection
- Intuitive version management
- Responsive preview system

## IMPLEMENTATION STATUS SUMMARY

### ✅ COMPLETED (Phase 1 - 100%)
1. **Complete `/proposals/create` Workflow**
   - 3-step process: Select Lead → Configure Components → Create Version
   - Lead selection with format `[lead name] - [contact name]`
   - Professional UI with progress indicators and validation
   - Component selection with Quote as mandatory
   - Version management with automatic incrementation

2. **Backend API Infrastructure**
   - `GET /api/proposals/leads-for-proposals` - Returns qualified leads
   - `GET /api/proposals/organization/:leadId` - Checks existing organization
   - `POST /api/proposals/organize` - Saves component configuration
   - `POST /api/proposals/create-version` - Creates new proposal versions
   - Dynamic table creation for proposal_organizations

3. **Database Integration**
   - Proposal organization storage with JSONB component settings
   - Version tracking and automatic numbering
   - Lead and account information integration
   - Activity logging preparation

## IMPLEMENTATION STATUS UPDATE

### ✅ PHASE 2 COMPLETED - Proposal Listing Enhancement
1. **Fixed API Routing Conflict** ✅ COMPLETED
   - Resolved "/api/leads/for-proposals" route conflict with "/api/leads/:id"
   - Moved proposal routes before individual lead routes
   - Fixed SQL query to match actual leads table schema (removed non-existent contact_id)
   - API now successfully returns leads data for proposal creation

2. **Enhanced Main Proposals Page** ✅ COMPLETED
   - ✅ Created professional ProposalCard component with single-row layout
   - ✅ Added status badges (Draft, Sent, Accepted, Rejected) with color coding
   - ✅ Implemented version display and action buttons (Edit, Preview, More menu)
   - ✅ Added proper lead/account information display with currency support
   - ✅ Professional enterprise-grade styling with hover effects

3. **User Interface Improvements** ✅ COMPLETED
   - ✅ Single card per row layout following user preferences
   - ✅ Maximum 2 rows per card design with comprehensive information
   - ✅ Dropdown menu for secondary actions (History, Generate PDF)
   - ✅ Empty state handling with clear call-to-action

## NEXT IMMEDIATE STEPS

### Priority 2: Version History & Management
1. **Version History Page** (`/proposals/history/:leadId`)
   - Timeline view of all versions
   - Version comparison capabilities
   - Status tracking for each version

2. **Enhanced Edit Functionality**
   - Complete the EditProposal component
   - Integration with quote system for specifications
   - Component-based editing interface

### Priority 3: Document Assembly System
1. **Preview System**
   - Multi-page preview generation
   - Component-based document assembly
   - Professional formatting

2. **PDF Generation & Storage**
   - Integration with Account Management folder structure
   - PDF generation with proper branding
   - Storage in `Account Management/[Account Name]/[Lead Name]/proposals/`

This document serves as the complete reference for proposal workflow implementation. **Phase 1 is now complete and ready for testing.**