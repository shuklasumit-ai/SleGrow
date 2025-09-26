# Cloud Storage Folder Mapping System

## Overview

The LeadNexus CRM system implements a comprehensive cloud storage folder mapping system that automatically organizes documents in structured folders based on document taxonomy categories. This system provides clear visibility of where documents will be stored in cloud storage platforms (Google Drive, OneDrive, Dropbox).

## How Folder Mapping Works

### 1. Cloud Storage Root Folder Structure

When cloud storage is configured, the system creates a root folder structure:

```
/LeadNexus-CRM/
├── Leads/
├── Accounts/  
├── Products/
└── Templates/
```

### 2. Document Taxonomy Integration

Each document taxonomy category is mapped to a specific folder path in cloud storage:

- **Contracts** → `/LeadNexus-CRM/Accounts/Contracts`
- **Proposals** → `/LeadNexus-CRM/Leads/Proposals`
- **Quotes** → `/LeadNexus-CRM/Leads/Quotes`
- **Invoices** → `/LeadNexus-CRM/Accounts/Invoices`
- **Marketing Materials** → `/LeadNexus-CRM/Templates/Marketing`
- **Product Documentation** → `/LeadNexus-CRM/Products/Documentation`
- **Internal Documents** → `/LeadNexus-CRM/Templates/Internal`

### 3. Dynamic Path Calculation

The system calculates the full cloud storage path using:

1. **Root Folder Name**: From active cloud storage configuration (e.g., "LeadNexus-CRM")
2. **Taxonomy Path**: From document taxonomy hierarchy (e.g., "/Customer Documents/Contracts")
3. **Fallback Path**: For unmapped categories (e.g., "/General/CategoryName")

## Upload Dialog Visual Indicators

### Cloud Storage Path Display

When users select a document category in the upload dialog, they see:

- **Blue Information Box**: Shows exact cloud storage folder path
- **Visual Format**: `📁 /LeadNexus-CRM/Accounts/Contracts`
- **Descriptive Text**: "Documents will be organized in this cloud storage folder"

### Entity Linking Benefits

When documents are linked to CRM entities:

- **Green Information Box**: Shows entity linking is active
- **Access Information**: Documents accessible from linked entity records
- **Entity Details**: Shows specific linked entity name

## Configuration Management

### Cloud Storage Setup

1. **Provider Configuration**: Configure Google Drive, OneDrive, or Dropbox
2. **Root Folder Creation**: System creates organized folder structure
3. **Folder ID Mapping**: Database stores cloud folder IDs for taxonomy categories

### Document Taxonomy Setup

1. **Category Creation**: Admin creates document categories
2. **Path Assignment**: Each category gets assigned a folder path
3. **Cloud Mapping**: Categories mapped to specific cloud storage folders

## Benefits for Users

### Clear Upload Destination

- **Transparency**: Users know exactly where documents will be stored
- **Organization**: Consistent folder structure across all cloud providers
- **Accessibility**: Documents organized for easy retrieval

### CRM Integration

- **Entity Linking**: Documents connected to leads, accounts, opportunities
- **Quick Access**: Documents accessible directly from CRM records
- **Search Capability**: Tags and descriptions enable powerful search

### Administrative Control

- **Folder Structure**: Admins control document organization taxonomy
- **Access Management**: Role-based access to document categories
- **Storage Monitoring**: Track document counts and storage usage

## Technical Implementation

### Database Schema

```sql
-- Document Taxonomy with Cloud Mapping
CREATE TABLE document_taxonomy (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,  -- Hierarchical path like "/Customer Documents/Contracts"
  cloud_folder_id TEXT,  -- Provider's folder ID
  parent_id INTEGER REFERENCES document_taxonomy(id)
);

-- Cloud Storage Configuration
CREATE TABLE cloud_storage_configurations (
  id SERIAL PRIMARY KEY,
  provider_name TEXT NOT NULL,
  root_folder_name TEXT,  -- Root folder name in cloud storage
  root_folder_id TEXT,    -- Provider's root folder ID
  is_active BOOLEAN DEFAULT true
);
```

### API Endpoints

- `GET /api/document-management/document-taxonomy` - Get all categories with paths
- `GET /api/document-management/cloud-storage-configurations` - Get cloud config
- `POST /api/document-management/upload` - Upload with folder mapping

### Frontend Integration

The upload dialog dynamically calculates and displays the full cloud storage path by:

1. Fetching document taxonomies with paths
2. Getting active cloud storage configuration
3. Combining root folder + taxonomy path
4. Showing visual indicator to user

## Example User Experience

1. **User opens upload dialog**
2. **Selects "Contracts" category**
3. **Sees blue box**: "📁 /LeadNexus-CRM/Accounts/Contracts"
4. **Understands**: Documents will be organized in this cloud folder
5. **Links to Account entity**: Green box shows entity linking active
6. **Uploads files**: Documents stored in correct cloud folder with CRM metadata

This system ensures users always know where their documents are being stored while maintaining organized, searchable document management across cloud storage platforms.