# LeadNexus CRM System

## Overview
LeadNexus is a comprehensive Customer Relationship Management (CRM) system for sales teams, streamlining workflows and enhancing productivity. It offers lead management, quote generation, product catalog management, analytics, and communication tracking. A key feature is robust document management, including cloud storage integration with Google Drive OAuth.

## User Preferences
Preferred communication style: Simple, everyday language.
UI/UX Preferences:
- All Create functionalities should be page-based rather than modal-based
- Pages need to be left-aligned layout design
- Avoid double work by implementing page-based creation flows from the start
- ALL displays must use single card per row layout with maximum 2 rows per card (no grid layouts)

CRITICAL CURRENCY RULE:
- Currency shall NEVER be hardcoded under any circumstance
- Always use the currency associated with the account with fallback as system default currency
- NO hardcoded $ symbols or USD assumptions anywhere in the application
- This applies to ALL revenue, budget, pricing, and financial displays

CURRENCY SANCTITY ENFORCEMENT:
- Rule: Show PROPER currency symbols when currency data available, plain numbers when not
- NO hardcoded $ symbols anywhere - system now respects business rule completely

STANDARDIZED DELETE DIALOG REQUIREMENT:
- NO browser confirm() alerts anywhere in the system
- ALL delete operations must use custom ConfirmationDialog components
- Required elements: destructive variant, red styling, warning icon, detailed consequences list
- Standard prompt template: "The [FEATURE_NAME] delete functionality uses browser alerts instead of custom delete dialogs. Please replace the browser confirm() with a custom ConfirmationDialog component that shows: 1. Destructive variant with red styling and warning icon, 2. Clear title: 'Delete [ITEM_TYPE]?', 3. Detailed description listing what will be permanently removed, 4. Cancel/Delete buttons with proper loading states, 5. Professional dialog consistent with the rest of the system"

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, Vite build tool.
- **UI Framework**: Radix UI components with shadcn/ui design system, Tailwind CSS for styling.
- **State Management**: Redux Toolkit.
- **Routing**: React Router.
- **Data Fetching**: TanStack Query (React Query).
- **Form Handling**: React Hook Form with Zod validation.
- **UI/UX Decisions**: Enterprise-grade professional UI with consistent headers, gradient backgrounds, card-based layouts, professional typography (12pt normal, 14pt headings), and a color-coded design system. Emphasis on clear visual hierarchy, proper loading/empty states, and professional action buttons.
- **Master Data Layout Standard**: Consistent layout for master data components: header (title, description, add button), 3-column statistics cards (Total, Active, Inactive), and a management section with search/sort and a table.

### Backend Architecture
- **Runtime**: Node.js with TypeScript (Express.js), TSX for development.
- **Database ORM**: Drizzle ORM with PostgreSQL dialect (Neon Database).
- **Session Management**: PostgreSQL-based session storage.
- **Authentication**: JWT-based.
- **Core Features**: Lead management (progression, assignment, closure), quote generation (advanced pricing, tiered pricing), product catalog, analytics, communication tracking (email inbox, activity logging), account management, dynamic form builder, comprehensive document management (Google Drive integration, taxonomy, uploads, previews).
- **Key Architectural Decisions**:
    - **Display Layout**: Single card per row layout for all displays, max two rows per card; no grid layouts.
    - **Creation/Editing Workflow**: All "Create" and "Edit" functionalities are page-based, not modal-based, ensuring left-aligned layouts.
    - **Currency Handling**: Strict adherence to dynamic currency display based on account settings; no hardcoded symbols.
    - **Confirmation Dialogs**: Custom `ConfirmationDialog` component for all delete operations, replacing native browser `confirm()`.
    - **Activity Templates System**: Core component with structured actions and points, integrating with lead progression.
    - **Lead Progression System**: Supports both Configured Flow (guided) and Manual Flow (point-based).
    - **Google Drive Integration**: Two-step upload process, proper folder structuring, metadata storage with Google Drive file IDs, OAuth for personal access.
    - **Global Search**: Autocomplete search across Accounts, Contacts, and Leads with grouped results.
    - **Custom Fields System**: Dynamic custom fields with hybrid storage for optimal search, supporting various field types and groups.
    - **Email System**: Production-grade email sending/receiving with IMAP sync, duplicate prevention, and CRM contact integration.
    - **Hard Delete Functionality**: Comprehensive cascading delete system for leads with warnings.
    - **Proposal System**: Enterprise-level quote management with Cover Page, Cover Letter, Product/Service Specifications, Financial Quote integration, Special Conditions, Conclusion Page. Features dynamic templates with grid-based design, multi-format documents (PDF/Word), and sequential assembly. Supports multi-page templates with shared header/footer.
    - **Reports Center System**: Complete reporting infrastructure with 10 categorized report types, vertical tab navigation, new window report viewing, customizable tabular displays, and Excel/CSV export capabilities with organizational branding.
    - **GrowAI System**: AI-powered CRM enhancement with multi-LLM provider support (OpenAI, Anthropic Claude, Google Gemini, Perplexity). Features LLM configuration management, comprehensive prompt library, interactive chat for AI-assisted lead analysis, prompt template management, and detailed interaction history. Manual input is preferred over automated systems due to past reliability issues.
    - **Unified Activity Dialog System**: Single centralized dialog component (`UnifiedActivityDialog.tsx`) for ALL activity operations. Critical Email Activity workflow: automatically finds and loads default Email template when Email Activity is selected, template structure becomes the activity form, Action Points management after completion. Replaces all legacy activity dialogs with one unified interface supporting 8 activity types: EMAIL, CALL, MEETING, TASK, FOLLOW_UP, NOTE, DEMO, PROPOSAL. **RESOLVED (Aug 13, 2025)**: Fixed text disappearing issue in Phone Call/Meeting activities caused by improper field property mapping in TemplateRenderer - enhanced field object construction ensures proper type casting and default values for consistent rendering across all activity types.
    - **Dynamic Dashboard System**: **IN PROGRESS (Aug 18, 2025)**: Transforming hardcoded dashboard into widget-based, database-driven system. Current dashboard has 4 StatCards, tabbed charts (Revenue/Leads/Conversion), LeadsPipeline, and Recent Activities - all with static data. Requirements: Convert each section to independent widgets, implement user dashboard preferences, real-time analytics calculations, and personalized widget visibility controls. Widget types: RevenueStatsWidget, LeadsStatsWidget, QuotesStatsWidget, ConversionStatsWidget, plus chart widgets for Revenue, Leads, Conversion, LeadSources, Pipeline, and Activities. Database schema includes dashboardWidgets, userDashboardPreferences, and dashboardAnalytics tables.
    - **Enhanced RBAC System**: **COMPLETED (Aug 18, 2025)**: Implemented comprehensive Role-Based Access Control with granular permissions. Features: 4-tier role hierarchy (Admin > Executive Member > Sales Manager > Sales Person), module-based permission matrix with CRUD controls, data scope management (organization/team/personal), team assignment tracking, data ownership management, permission audit logging. Database includes systemModules, roles, rolePermissions, userTeamAssignments, dataOwnership, and permissionAuditLog tables. API endpoints at /api/rbac/* provide full CRUD operations for role management. Admin interface allows configuring each permission per role per module. Perfect alignment achieved: 40 total modules covering all navigation items including submenu parents and Lead Settings sections (Lead Phase Settings, Lead Progression Setup, Lead Assignment Rules).

### Data Layer
- **Schema Definition**: Centralized in `/shared/schema.ts` using Drizzle ORM.
- **Type Safety**: Automatic TypeScript types from database schema.
- **Validation**: Zod schemas for runtime validation.

### Authentication System
- **JWT Tokens**: Stored in localStorage with automatic expiration checking.
- **Protected Routes**: Route-level authentication guards.
- **Password Reset**: OTP-based flow.
- **Session Management**: Redux-managed authentication state.

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18, React Router, React Query
- **UI Library**: Radix UI primitives with shadcn/ui components
- **Styling**: Tailwind CSS
- **State Management**: Redux Toolkit
- **Database**: Drizzle ORM with Neon Database adapter

### Utility Libraries
- **Validation**: Zod
- **Date Handling**: date-fns
- **Class Management**: clsx and tailwind-merge
- **Icons**: Lucide React
- **Email Sending**: Nodemailer
- **Email IMAP Sync**: node-imap

### Cloud Services
- **Google Drive API**: For document storage and management.
- **Neon Database**: Serverless PostgreSQL.