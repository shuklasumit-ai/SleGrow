# Cloud Storage Testing Framework - Complete Guide

## Overview

The Cloud Storage Testing Framework provides comprehensive testing capabilities for all cloud storage providers (Google Drive, OneDrive, Dropbox, SharePoint, Box) without requiring actual cloud accounts. This enables thorough development and validation of the document management system.

## Testing Architecture

### Available Providers
- **Google Drive** (Personal & Business accounts)
- **OneDrive** (Personal & Business accounts) 
- **Dropbox** (Individual & Business accounts)
- **SharePoint** (Business only)
- **Box** (Business only)

### Test Scenarios
Each provider supports multiple test scenarios:
- `success` - Successful connection and folder creation
- `auth_failure` - Authentication/authorization failures
- `permission_error` - Insufficient permissions
- `quota_exceeded` - Storage quota limitations
- `network_error` - Network connectivity issues

## Step-by-Step Testing Instructions

### Method 1: Frontend Interface Testing (Recommended)

#### Step 1: Access Document Management
1. Navigate to `/document-management` in your browser
2. Click on the **"Cloud Storage"** tab
3. Click **"Add Cloud Storage Provider"** button

#### Step 2: Provider Selection & Testing
1. **Select Provider**: Choose from Google Drive, OneDrive, Dropbox, SharePoint, or Box
2. **Choose Account Type**: Select Business or Personal (where applicable)
3. **Configure Settings**: Enter any test credentials (they will be ignored in test mode)
4. **Test Connection**: Click "Test Connection" to simulate provider scenarios

#### Step 3: View Test Results
- Connection status will be displayed with detailed information
- Folder structure creation results
- Storage quota information
- Permission details

### Method 2: Direct API Testing (Advanced)

#### Available Testing Endpoints

##### 1. Test All Scenarios for a Provider
```bash
# Google Drive scenarios
GET http://localhost:5000/api/cloud-storage/test/google-drive

# OneDrive scenarios  
GET http://localhost:5000/api/cloud-storage/test/onedrive

# Dropbox scenarios
GET http://localhost:5000/api/cloud-storage/test/dropbox

# SharePoint scenarios
GET http://localhost:5000/api/cloud-storage/test/sharepoint

# Box scenarios
GET http://localhost:5000/api/cloud-storage/test/box
```

##### 2. Simulate Specific Scenario
```bash
POST http://localhost:5000/api/cloud-storage/test/simulate
Content-Type: application/json

{
  "provider": "google_drive",
  "accountType": "personal", 
  "scenario": "success",
  "responseDelay": 1000
}
```

##### 3. Generate Comprehensive Test Report
```bash
GET http://localhost:5000/api/cloud-storage/test/report
```

##### 4. Get Testing Documentation
```bash
GET http://localhost:5000/api/cloud-storage/test/docs
```

## Detailed Testing Scenarios

### Google Drive Testing

#### Personal Account Scenarios
- **OAuth Success**: Simulates successful personal Google Drive connection
- **Service Account**: Tests service account authentication
- **Permission Error**: Limited permissions scenario
- **Quota Exceeded**: Storage limit reached

#### Business Account Scenarios  
- **Workspace Success**: Google Workspace business account
- **Admin Restrictions**: Organization policy limitations
- **Compliance Mode**: Additional security requirements

### OneDrive Testing

#### Personal Account Scenarios
- **Personal Success**: Individual Microsoft account
- **Auth Failure**: Invalid credentials
- **Network Error**: Connection timeout

#### Business Account Scenarios
- **Business Success**: Microsoft 365 business account  
- **Tenant Restrictions**: Organizational limitations
- **Conditional Access**: Additional security policies

### Dropbox Testing

#### Individual Account Scenarios
- **Basic Success**: Personal Dropbox account
- **Storage Limit**: Free account limitations
- **API Rate Limit**: Request throttling

#### Business Account Scenarios
- **Team Success**: Dropbox Business account
- **Admin Control**: Team management restrictions
- **Advanced Security**: Enterprise security features

## Browser-Based Testing Instructions

### Using Browser Developer Tools

1. **Open Developer Tools** (F12)
2. **Go to Network Tab**
3. **Navigate to Document Management** (`/document-management`)
4. **Monitor API Calls** while testing providers

### Testing with Browser Console

```javascript
// Test Google Drive scenarios
fetch('/api/cloud-storage/test/google-drive')
  .then(response => response.json())
  .then(data => console.log('Google Drive Test Results:', data));

// Test specific scenario
fetch('/api/cloud-storage/test/simulate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    provider: 'onedrive',
    accountType: 'business',
    scenario: 'success'
  })
})
.then(response => response.json())
.then(data => console.log('OneDrive Simulation:', data));
```

## Expected Test Results

### Successful Connection Test
```json
{
  "success": true,
  "message": "Connection successful - Business OneDrive access enabled",
  "accountType": "Business", 
  "folderStructure": {
    "rootFolder": "LeadNexus_Documents",
    "folders": [
      {
        "id": "mock-leads-id",
        "name": "Leads", 
        "path": "/LeadNexus_Documents/Leads",
        "fileCount": 0,
        "exists": true
      }
    ]
  },
  "permissions": ["read", "write", "create", "delete"],
  "storageInfo": {
    "totalSpace": "1 TB",
    "usedSpace": "245 GB", 
    "availableSpace": "779 GB"
  }
}
```

### Error Scenario Test
```json
{
  "success": false,
  "error": "Authentication failed",
  "message": "Invalid client credentials provided",
  "details": {
    "errorCode": "invalid_client",
    "suggestion": "Verify your Client ID and Client Secret"
  }
}
```

## Testing Best Practices

### 1. Systematic Testing
- Test each provider individually
- Try all account types for each provider
- Test both success and failure scenarios

### 2. Performance Testing
- Use `responseDelay` parameter to simulate network latency
- Test with delays of 0ms, 500ms, 1000ms, 3000ms

### 3. Error Handling Validation
- Verify error messages are user-friendly
- Check that failures don't crash the application
- Ensure proper error logging

### 4. UI/UX Testing
- Test loading states during connection testing
- Verify success/error badges display correctly
- Check that forms handle validation properly

## Troubleshooting

### Common Issues

#### 1. Testing Endpoints Not Responding
**Solution**: Ensure the server is running and routes are properly configured
```bash
# Check if server is running
curl http://localhost:5000/api/cloud-storage/test/docs
```

#### 2. Frontend Not Showing Test Results
**Solution**: Check browser console for JavaScript errors and network requests

#### 3. Database Connection Issues
**Solution**: Verify PostgreSQL database is running and accessible

### Debug Mode

Enable detailed logging by setting environment variable:
```bash
DEBUG_CLOUD_STORAGE=true npm run dev
```

## Advanced Testing Features

### 1. Batch Testing
Test multiple providers simultaneously:
```bash
GET http://localhost:5000/api/cloud-storage/test/report
```

### 2. Custom Scenarios
Create custom test scenarios by modifying the testing framework:
- Edit `server/services/cloud-storage-testing.ts`
- Add new scenarios to provider test methods
- Restart server to apply changes

### 3. Integration Testing
Test end-to-end document upload workflows:
1. Configure a provider via UI
2. Test connection
3. Attempt document upload simulation
4. Verify folder structure creation

## Security Considerations

### Test Data Safety
- All test credentials are ignored in testing mode
- No real API calls are made to cloud providers
- Mock responses simulate real provider behavior
- Database stores test configurations safely

### Production Transition
When switching from testing to production:
1. Remove testing endpoints from production builds
2. Configure real API credentials
3. Test with actual cloud provider accounts
4. Implement proper error handling for real scenarios

## Conclusion

This testing framework provides comprehensive validation of cloud storage functionality without requiring actual cloud accounts. Use it to:
- Validate UI/UX flows
- Test error handling
- Develop provider integration logic  
- Ensure system reliability
- Prepare for production deployment

For additional help, check the inline documentation in the testing service files or contact the development team.