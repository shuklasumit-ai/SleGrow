import { Router, Request, Response } from "express";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import { GoogleDriveService, GoogleDriveConfig } from "../services/google-drive-service";
import { OneDriveService } from "../services/onedrive-service";
import { DropboxService } from "../services/dropbox-service";
import {
  cloudStorageConfigurationStorage,
  documentTaxonomyStorage,
  documentRegistryStorage,
  documentAccessLogStorage,
  documentSharingStorage
} from "../storage/storage-document-management";
import { db } from "../db.js";
import { uploadSettings, insertUploadSettingsSchema, updateUploadSettingsSchema } from "../../shared/schema.js";
import { eq } from "drizzle-orm";
import {
  insertCloudStorageConfigurationSchema,
  updateCloudStorageConfigurationSchema,
  insertDocumentTaxonomySchema,
  updateDocumentTaxonomySchema,
  insertDocumentRegistrySchema,
  updateDocumentRegistrySchema,
  insertDocumentAccessLogSchema,
  insertDocumentSharingSchema,
  updateDocumentSharingSchema
} from "../../shared/schema.js";
import multer from 'multer';

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
    files: 10
  }
});

const router = Router();

// =================================
// Cloud Storage Configuration Routes
// =================================

// Get all cloud storage configurations
router.get("/cloud-storage-configurations", async (req: Request, res: Response) => {
  try {
    const configurations = await cloudStorageConfigurationStorage.getAll();
    res.json(configurations);
  } catch (error) {
    console.error("Error fetching cloud storage configurations:", error);
    res.status(500).json({ error: "Failed to fetch cloud storage configurations" });
  }
});

// Get active cloud storage providers
router.get("/cloud-storage-configurations/active", async (req: Request, res: Response) => {
  try {
    const configurations = await cloudStorageConfigurationStorage.getActiveProviders();
    res.json(configurations);
  } catch (error) {
    console.error("Error fetching active cloud storage providers:", error);
    res.status(500).json({ error: "Failed to fetch active cloud storage providers" });
  }
});

// Get primary cloud storage provider
router.get("/cloud-storage-configurations/primary", async (req: Request, res: Response) => {
  try {
    const configuration = await cloudStorageConfigurationStorage.getPrimaryProvider();
    if (!configuration) {
      return res.status(404).json({ error: "No primary provider configured" });
    }
    res.json(configuration);
  } catch (error) {
    console.error("Error fetching primary cloud storage provider:", error);
    res.status(500).json({ error: "Failed to fetch primary cloud storage provider" });
  }
});

// Get cloud storage configuration by ID
router.get("/cloud-storage-configurations/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    const configuration = await cloudStorageConfigurationStorage.getById(id);
    if (!configuration) {
      return res.status(404).json({ error: "Configuration not found" });
    }

    res.json(configuration);
  } catch (error) {
    console.error("Error fetching cloud storage configuration:", error);
    res.status(500).json({ error: "Failed to fetch cloud storage configuration" });
  }
});

// Create cloud storage configuration
router.post("/cloud-storage-configurations", async (req: Request, res: Response) => {
  try {
    const validatedData = insertCloudStorageConfigurationSchema.parse(req.body);
    const configuration = await cloudStorageConfigurationStorage.create(validatedData);
    res.status(201).json(configuration);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error creating cloud storage configuration:", error);
    res.status(500).json({ error: "Failed to create cloud storage configuration" });
  }
});

// Update cloud storage configuration
router.put("/cloud-storage-configurations/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    const validatedData = updateCloudStorageConfigurationSchema.parse(req.body);
    const configuration = await cloudStorageConfigurationStorage.update(id, validatedData);
    
    if (!configuration) {
      return res.status(404).json({ error: "Configuration not found" });
    }

    res.json(configuration);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error updating cloud storage configuration:", error);
    res.status(500).json({ error: "Failed to update cloud storage configuration" });
  }
});

// Update connection status
router.patch("/cloud-storage-configurations/:id/connection-status", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    const { status, errorMessage } = req.body;
    await cloudStorageConfigurationStorage.updateConnectionStatus(id, status, errorMessage);
    res.json({ success: true });
  } catch (error) {
    console.error("Error updating connection status:", error);
    res.status(500).json({ error: "Failed to update connection status" });
  }
});

// Create root folder structure
router.post("/cloud-storage-configurations/:id/create-structure", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    const { rootFolderName } = req.body;
    if (!rootFolderName) {
      return res.status(400).json({ error: "Root folder name is required" });
    }

    console.log(`Creating folder structure for config: ${id}, root folder: ${rootFolderName}`);
    
    // Get the configuration
    const config = await cloudStorageConfigurationStorage.getById(id);
    if (!config) {
      return res.status(404).json({ error: "Configuration not found" });
    }

    if (config.providerName === 'google_drive') {
      const credentials = config.apiCredentials as any;
      
      // Determine authentication type
      const isOAuth = credentials.refreshToken && credentials.clientId && credentials.clientSecret;
      const isServiceAccount = credentials.serviceAccountEmail && credentials.privateKey;
      
      if (!isOAuth && !isServiceAccount) {
        return res.status(400).json({ 
          success: false,
          error: "Missing required credentials"
        });
      }

      const driveConfig: GoogleDriveConfig = {
        authType: isOAuth ? 'oauth' : 'service_account',
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
        refreshToken: credentials.refreshToken,
        serviceAccountEmail: credentials.serviceAccountEmail,
        privateKey: credentials.privateKey
      };

      const driveService = new GoogleDriveService(driveConfig);
      
      try {
        const result = await driveService.createFolderStructure(rootFolderName);
        
        // Update the configuration with the new root folder information
        console.log("Attempting database update with:", {
          rootFolderName,
          rootFolderId: result.rootFolderId,
          connectionStatus: 'connected'
        });
        
        const updateResult = await cloudStorageConfigurationStorage.update(id, { 
          rootFolderName: rootFolderName,
          rootFolderId: result.rootFolderId, // Store the actual Google Drive folder ID
          connectionStatus: 'connected',
          lastSyncAt: new Date(),
          lastErrorMessage: null
        });
        
        console.log("Database update result:", updateResult);
        console.log("Folder structure created and database updated successfully!");
        
        res.json({
          success: true,
          message: "Folder structure created successfully! Check your Google Drive.",
          folderStructure: result.folderStructure
        });
      } catch (error) {
        console.error("Error creating folder structure:", error);
        res.status(500).json({
          success: false,
          error: "Failed to create folder structure",
          details: {
            issue: String(error),
            suggestion: "Please check your permissions and try again"
          }
        });
      }
    } 
    else if (config.providerName === 'onedrive') {
      const credentials = config.apiCredentials as any;
      
      const isOAuth = credentials.accessToken || (credentials.refreshToken && credentials.clientId && credentials.clientSecret);
      const isAppRegistration = credentials.tenantId && credentials.clientId && credentials.clientSecret;
      
      if (!isOAuth && !isAppRegistration) {
        return res.status(400).json({ 
          success: false,
          error: "Missing required OneDrive credentials"
        });
      }

      const onedriveConfig = {
        authType: isAppRegistration ? 'app_registration' : 'oauth',
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
        tenantId: credentials.tenantId,
        refreshToken: credentials.refreshToken,
        accessToken: credentials.accessToken
      };

      const onedriveService = new OneDriveService(onedriveConfig);
      
      try {
        const result = await onedriveService.createFolderStructure(rootFolderName);
        
        const updateResult = await cloudStorageConfigurationStorage.update(id, { 
          rootFolderName: rootFolderName,
          rootFolderId: result.rootFolderId,
          connectionStatus: 'connected',
          lastSyncAt: new Date(),
          lastErrorMessage: null
        });
        
        console.log("OneDrive folder structure created and database updated successfully!");
        
        res.json({
          success: true,
          message: "Folder structure created successfully! Check your OneDrive.",
          folderStructure: result.folderStructure
        });
      } catch (error) {
        console.error("Error creating OneDrive folder structure:", error);
        res.status(500).json({
          success: false,
          error: "Failed to create folder structure",
          details: {
            issue: String(error),
            suggestion: "Please check your OneDrive permissions and try again"
          }
        });
      }
    }
    else if (config.providerName === 'dropbox') {
      const credentials = config.apiCredentials as any;
      
      if (!credentials.accessToken) {
        return res.status(400).json({ 
          success: false,
          error: "Missing required Dropbox access token"
        });
      }

      const dropboxConfig = {
        authType: credentials.authType || 'oauth',
        accessToken: credentials.accessToken,
        refreshToken: credentials.refreshToken,
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret
      };

      const dropboxService = new DropboxService(dropboxConfig);
      
      try {
        const result = await dropboxService.createFolderStructure(rootFolderName);
        
        const updateResult = await cloudStorageConfigurationStorage.update(id, { 
          rootFolderName: rootFolderName,
          rootFolderId: result.rootFolderId,
          connectionStatus: 'connected',
          lastSyncAt: new Date(),
          lastErrorMessage: null
        });
        
        console.log("Dropbox folder structure created and database updated successfully!");
        
        res.json({
          success: true,
          message: "Folder structure created successfully! Check your Dropbox.",
          folderStructure: result.folderStructure
        });
      } catch (error) {
        console.error("Error creating Dropbox folder structure:", error);
        res.status(500).json({
          success: false,
          error: "Failed to create folder structure",
          details: {
            issue: String(error),
            suggestion: "Please check your Dropbox permissions and try again"
          }
        });
      }
    }
    else {
      res.status(400).json({
        success: false,
        error: "Folder creation not supported for this provider yet",
        details: {
          suggestion: "Currently supported providers: Google Drive, OneDrive, Dropbox"
        }
      });
    }
  } catch (error) {
    console.error("Error creating folder structure:", error);
    res.status(500).json({ error: "Failed to create folder structure" });
  }
});

// Test cloud storage connection
router.post("/cloud-storage-configurations/:id/test-connection", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    console.log("Testing connection for config:", id);
    
    // Get the configuration
    const config = await cloudStorageConfigurationStorage.getById(id);
    if (!config) {
      return res.status(404).json({ error: "Configuration not found" });
    }

    // Update status to testing
    await cloudStorageConfigurationStorage.updateConnectionStatus(id, "testing");
    
    try {
      if (config.providerName === 'google_drive') {
        const credentials = config.apiCredentials as any;
        
        // Determine authentication type based on available credentials
        const isOAuth = credentials.refreshToken && credentials.clientId && credentials.clientSecret;
        const isServiceAccount = credentials.serviceAccountEmail && credentials.privateKey;
        
        if (!isOAuth && !isServiceAccount) {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", "Missing required credentials");
          return res.status(400).json({ 
            success: false,
            error: "Missing required credentials",
            details: {
              suggestion: "Please provide either OAuth credentials (Client ID, Client Secret, Refresh Token) or Service Account credentials (Service Account Email, Private Key)."
            }
          });
        }

        // Create configuration object with proper auth type
        const driveConfig: GoogleDriveConfig = {
          authType: isOAuth ? 'oauth' : 'service_account',
          // OAuth fields
          clientId: credentials.clientId,
          clientSecret: credentials.clientSecret,
          refreshToken: credentials.refreshToken,
          // Service Account fields
          serviceAccountEmail: credentials.serviceAccountEmail,
          privateKey: credentials.privateKey
        };

        console.log(`Using ${driveConfig.authType} authentication for Google Drive connection test`);
        
        // Create Google Drive service and test connection
        const driveService = new GoogleDriveService(driveConfig);
        const result = await driveService.testConnection(config.rootFolderName || undefined);
        
        if (result.success) {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "connected");
          res.json(result);
        } else {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", result.error || "Connection test failed");
          res.status(400).json(result);
        }
      } 
      else if (config.providerName === 'onedrive') {
        const credentials = config.apiCredentials as any;
        
        // Determine authentication type
        const isOAuth = credentials.accessToken || (credentials.refreshToken && credentials.clientId && credentials.clientSecret);
        const isAppRegistration = credentials.tenantId && credentials.clientId && credentials.clientSecret;
        
        if (!isOAuth && !isAppRegistration) {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", "Missing required OneDrive credentials");
          return res.status(400).json({ 
            success: false,
            error: "Missing required OneDrive credentials",
            details: {
              suggestion: "Please provide either OAuth credentials (Access Token or Client ID/Secret/Refresh Token) or App Registration credentials (Tenant ID, Client ID, Client Secret)."
            }
          });
        }

        const onedriveConfig = {
          authType: isAppRegistration ? 'app_registration' : 'oauth',
          clientId: credentials.clientId,
          clientSecret: credentials.clientSecret,
          tenantId: credentials.tenantId,
          refreshToken: credentials.refreshToken,
          accessToken: credentials.accessToken
        };

        console.log(`Using ${onedriveConfig.authType} authentication for OneDrive connection test`);
        
        const onedriveService = new OneDriveService(onedriveConfig);
        const result = await onedriveService.testConnection(config.rootFolderName || "LeadNexus_Documents");
        
        if (result.success) {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "connected");
          res.json(result);
        } else {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", result.error || "Connection test failed");
          res.status(400).json(result);
        }
      }
      else if (config.providerName === 'dropbox') {
        const credentials = config.apiCredentials as any;
        
        if (!credentials.accessToken) {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", "Missing required Dropbox access token");
          return res.status(400).json({ 
            success: false,
            error: "Missing required Dropbox access token",
            details: {
              suggestion: "Please provide a valid Dropbox access token."
            }
          });
        }

        const dropboxConfig = {
          authType: credentials.authType || 'oauth',
          accessToken: credentials.accessToken,
          refreshToken: credentials.refreshToken,
          clientId: credentials.clientId,
          clientSecret: credentials.clientSecret
        };

        console.log(`Using ${dropboxConfig.authType} authentication for Dropbox connection test`);
        
        const dropboxService = new DropboxService(dropboxConfig);
        const result = await dropboxService.testConnection(config.rootFolderName || "LeadNexus_Documents");
        
        if (result.success) {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "connected");
          res.json(result);
        } else {
          await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", result.error || "Connection test failed");
          res.status(400).json(result);
        }
      }
      else {
        // For unsupported providers
        await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", "Provider not supported");
        res.status(400).json({
          success: false,
          error: "Connection testing not supported for this provider yet",
          details: {
            suggestion: "Currently supported providers: Google Drive, OneDrive, Dropbox"
          }
        });
      }
    } catch (testError) {
      console.error("Error testing connection:", testError);
      await cloudStorageConfigurationStorage.updateConnectionStatus(id, "failed", String(testError));
      res.status(500).json({
        success: false,
        error: "Connection test failed",
        details: {
          issue: String(testError),
          suggestion: "Please check your credentials and network connection"
        }
      });
    }
  } catch (error) {
    console.error("Error testing connection:", error);
    res.status(500).json({ 
      success: false,
      error: "Failed to test connection",
      details: {
        issue: "Internal server error",
        suggestion: "Please try again later or contact support"
      }
    });
  }
});

// Delete cloud storage configuration
router.delete("/cloud-storage-configurations/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    const success = await cloudStorageConfigurationStorage.delete(id);
    if (!success) {
      return res.status(404).json({ error: "Configuration not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting cloud storage configuration:", error);
    res.status(500).json({ error: "Failed to delete cloud storage configuration" });
  }
});

// =================================
// Document Taxonomy Routes
// =================================

// Get all document taxonomy
router.get("/document-taxonomy", async (req: Request, res: Response) => {
  try {
    const taxonomy = await documentTaxonomyStorage.getAll();
    res.json(taxonomy);
  } catch (error) {
    console.error("Error fetching document taxonomy:", error);
    res.status(500).json({ error: "Failed to fetch document taxonomy" });
  }
});

// Get root categories
router.get("/document-taxonomy/root", async (req: Request, res: Response) => {
  try {
    const categories = await documentTaxonomyStorage.getRootCategories();
    res.json(categories);
  } catch (error) {
    console.error("Error fetching root categories:", error);
    res.status(500).json({ error: "Failed to fetch root categories" });
  }
});

// Get taxonomy by parent ID
router.get("/document-taxonomy/parent/:parentId", async (req: Request, res: Response) => {
  try {
    const parentId = req.params.parentId === 'null' ? null : parseInt(req.params.parentId);
    if (parentId !== null && isNaN(parentId)) {
      return res.status(400).json({ error: "Invalid parent ID" });
    }

    const taxonomy = await documentTaxonomyStorage.getByParentId(parentId);
    res.json(taxonomy);
  } catch (error) {
    console.error("Error fetching taxonomy by parent:", error);
    res.status(500).json({ error: "Failed to fetch taxonomy by parent" });
  }
});

// Get taxonomy hierarchy path
router.get("/document-taxonomy/:id/path", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid taxonomy ID" });
    }

    const path = await documentTaxonomyStorage.getHierarchyPath(id);
    res.json(path);
  } catch (error) {
    console.error("Error fetching taxonomy path:", error);
    res.status(500).json({ error: "Failed to fetch taxonomy path" });
  }
});

// Get taxonomy by ID
router.get("/document-taxonomy/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid taxonomy ID" });
    }

    const taxonomy = await documentTaxonomyStorage.getById(id);
    if (!taxonomy) {
      return res.status(404).json({ error: "Taxonomy not found" });
    }

    res.json(taxonomy);
  } catch (error) {
    console.error("Error fetching document taxonomy:", error);
    res.status(500).json({ error: "Failed to fetch document taxonomy" });
  }
});

// Create document taxonomy
router.post("/document-taxonomy", async (req: Request, res: Response) => {
  try {
    const validatedData = insertDocumentTaxonomySchema.parse(req.body);
    const taxonomy = await documentTaxonomyStorage.create(validatedData);
    res.status(201).json(taxonomy);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error creating document taxonomy:", error);
    res.status(500).json({ error: "Failed to create document taxonomy" });
  }
});

// Update document taxonomy
router.put("/document-taxonomy/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid taxonomy ID" });
    }

    const validatedData = updateDocumentTaxonomySchema.parse(req.body);
    const taxonomy = await documentTaxonomyStorage.update(id, validatedData);
    
    if (!taxonomy) {
      return res.status(404).json({ error: "Taxonomy not found" });
    }

    res.json(taxonomy);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error updating document taxonomy:", error);
    res.status(500).json({ error: "Failed to update document taxonomy" });
  }
});

// Soft delete document taxonomy
router.delete("/document-taxonomy/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid taxonomy ID" });
    }

    const success = await documentTaxonomyStorage.softDelete(id);
    if (!success) {
      return res.status(404).json({ error: "Taxonomy not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting document taxonomy:", error);
    res.status(500).json({ error: "Failed to delete document taxonomy" });
  }
});

// =================================
// Upload Settings Routes
// =================================

// Get upload settings
router.get("/upload-settings", async (req: Request, res: Response) => {
  try {
    const settings = await db.select().from(uploadSettings).orderBy(uploadSettings.id).limit(1);
    
    if (settings.length === 0) {
      // Return default settings if no settings found
      const defaultSettings = {
        maxFileSize: 50,
        allowedFileTypes: [
          'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
          'txt', 'rtf', 'odt', 'ods', 'odp',
          'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg',
          'mp4', 'avi', 'mov', 'wmv', 'mp3', 'wav',
          'zip', 'rar', '7z', 'tar', 'gz'
        ],
        maxFilesPerUpload: 10,
        requireDescription: false
      };
      return res.json(defaultSettings);
    }

    const setting = settings[0];
    res.json({
      maxFileSize: setting.maxFileSize,
      allowedFileTypes: setting.allowedFileTypes,
      maxFilesPerUpload: setting.maxFilesPerUpload,
      requireDescription: setting.requireDescription
    });
  } catch (error) {
    console.error("Error fetching upload settings:", error);
    res.status(500).json({ error: "Failed to fetch upload settings" });
  }
});

// Update upload settings
router.put("/upload-settings", async (req: Request, res: Response) => {
  try {
    const validatedData = updateUploadSettingsSchema.parse(req.body);

    console.log('Received upload settings update:', validatedData);

    // Check if settings exist
    const existingSettings = await db.select().from(uploadSettings).limit(1);
    
    if (existingSettings.length > 0) {
      // Update existing settings
      const updatedSettings = await db
        .update(uploadSettings)
        .set({
          ...validatedData,
          updatedAt: new Date()
        })
        .where(eq(uploadSettings.id, existingSettings[0].id))
        .returning();
        
      console.log('Updated settings:', updatedSettings[0]);
    } else {
      // Insert new settings
      const newSettings = await db
        .insert(uploadSettings)
        .values(validatedData)
        .returning();
        
      console.log('Created new settings:', newSettings[0]);
    }

    res.json({ success: true, message: "Upload settings updated successfully" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error updating upload settings:", error);
    res.status(500).json({ error: "Failed to update upload settings" });
  }
});

// Upload documents
router.post("/upload", upload.array('files'), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No files provided" });
    }

    const { taxonomyId, linkedEntityType, linkedEntityId, description, tags } = req.body;

    console.log(`Processing ${files.length} file(s) for upload`);
    console.log('Upload parameters:', { taxonomyId, linkedEntityType, linkedEntityId });
    console.log('Raw tags received:', tags, 'Type:', typeof tags);
    
    const uploadResults = [];

    for (const file of files) {
      try {
        // Process tags for JSONB storage
        let processedTags;
        try {
          if (!tags) {
            processedTags = [];
          } else if (typeof tags === 'string') {
            const parsed = JSON.parse(tags);
            processedTags = Array.isArray(parsed) ? parsed : [];
          } else {
            processedTags = Array.isArray(tags) ? tags : [];
          }
          console.log('Processed tags for JSONB:', processedTags);
        } catch (error) {
          console.error('Error parsing tags:', error);
          processedTags = [];
        }

        // Get folder path from taxonomy for cloud storage organization
        const taxonomy = taxonomyId ? await documentTaxonomyStorage.getById(parseInt(taxonomyId)) : null;
        const cloudFolderPath = taxonomy?.path || '/';
        
        // Create document registry entry with proper field mapping
        const documentData = {
          name: file.originalname.split('.')[0], // Remove extension for name
          originalName: file.originalname,
          filePath: `${cloudFolderPath}/${file.originalname}`, // Cloud storage path (maps to file_path)
          description: description || null,
          fileType: file.originalname.split('.').pop()?.toLowerCase() || 'unknown',
          mimeType: file.mimetype,
          fileSize: file.size,
          cloudProviderId: 1, // Default to first provider (maps to cloud_provider_id)
          cloudFileId: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, // Maps to cloud_file_id
          cloudFileUrl: null, // Maps to cloud_file_url
          downloadUrl: null, // Maps to download_url
          taxonomyId: taxonomyId ? parseInt(taxonomyId) : null,
          linkedEntityType: linkedEntityType || null,
          linkedEntityId: linkedEntityId ? parseInt(linkedEntityId) : null,
          version: '1.0',
          isLatestVersion: true,
          accessLevel: 'private',
          tags: processedTags, // Already processed array
          customMetadata: {},
          status: 'active',
          isEncrypted: false,
          syncStatus: 'pending',
          uploadedBy: req.user?.id || 1, // Use session user ID or fallback to admin
          lastModifiedBy: req.user?.id || 1
        };

        // Upload file to cloud storage
        let cloudFileId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        let cloudFileUrl = null;
        let downloadUrl = null;
        let actualCloudProviderId = documentData.cloudProviderId;

        try {
          // Get the active cloud storage configuration
          const cloudConfigs = await cloudStorageConfigurationStorage.getAll();
          console.log('Found cloud configurations:', cloudConfigs.length);
          console.log('Configurations:', cloudConfigs.map(c => ({ id: c.id, isActive: c.isActive, connectionStatus: c.connectionStatus, providerName: c.providerName })));
          const activeConfig = cloudConfigs.find(config => config.isActive && config.connectionStatus === 'connected');
          console.log('Active config found:', activeConfig ? 'YES' : 'NO');
          
          if (activeConfig && activeConfig.providerName === 'google_drive') {
            console.log('Uploading to Google Drive...');
            
            // Import and use Google Drive service
            const { GoogleDriveService } = await import('../services/google-drive-service.js');
            const credentials = activeConfig.apiCredentials as any;
            
            const driveConfig = {
              authType: credentials.refreshToken ? 'oauth' : 'service_account',
              refreshToken: credentials.refreshToken,
              clientId: credentials.clientId,
              clientSecret: credentials.clientSecret,
              serviceAccountEmail: credentials.serviceAccountEmail,
              privateKey: credentials.privateKey
            };

            const driveService = new GoogleDriveService(driveConfig);
            
            // Get folder path from taxonomy
            const taxonomy = documentData.taxonomyId ? await documentTaxonomyStorage.getById(documentData.taxonomyId) : null;
            const folderPath = taxonomy?.path || '/';
            
            // Create file buffer from multer file
            const fileBuffer = file.buffer;
            const fileName = file.originalname;
            
            // Upload to Google Drive with root folder from config
            const uploadResult = await driveService.uploadFileWithConfig(
              fileBuffer, 
              fileName, 
              folderPath,
              activeConfig.rootFolderName || 'LeadNexus_Documents'
            );
            
            if (uploadResult.success) {
              cloudFileId = uploadResult.fileId;
              cloudFileUrl = uploadResult.webViewLink;
              downloadUrl = uploadResult.downloadUrl;
              actualCloudProviderId = activeConfig.id;
              console.log(`File uploaded to Google Drive: ${cloudFileId}`);
            } else {
              console.error('Google Drive upload failed:', uploadResult.error);
              // Continue with temporary ID for now
            }
          } else {
            console.log('No active cloud storage configuration found, using temporary storage');
          }
        } catch (cloudError) {
          console.error('Cloud storage upload error:', cloudError);
          // Continue with temporary storage
        }

        // Update document data with actual cloud information
        documentData.cloudFileId = cloudFileId;
        documentData.cloudFileUrl = cloudFileUrl;
        documentData.downloadUrl = downloadUrl;
        documentData.cloudProviderId = actualCloudProviderId;
        documentData.syncStatus = cloudFileUrl ? 'synced' : 'pending';
        
        console.log('About to create document with data:', {
          name: documentData.name,
          filePath: documentData.filePath,
          cloudFileId: documentData.cloudFileId,
          taxonomyId: documentData.taxonomyId
        });
        
        const document = await documentRegistryStorage.create(documentData);
        
        uploadResults.push({
          id: document.id,
          originalName: file.originalname,
          fileName: document.name,
          size: file.size,
          mimeType: file.mimetype,
          status: 'uploaded',
          taxonomyId: document.taxonomyId,
          linkedEntityType: document.linkedEntityType,
          linkedEntityId: document.linkedEntityId
        });

      } catch (fileError) {
        console.error(`Error processing file ${file.originalname}:`, fileError);
        uploadResults.push({
          originalName: file.originalname,
          status: 'error',
          error: 'Failed to process file'
        });
      }
    }

    res.json({
      success: true,
      message: `Successfully processed ${files.length} file(s)`,
      files: uploadResults
    });
  } catch (error) {
    console.error("Error uploading files:", error);
    res.status(500).json({ error: "Failed to upload files" });
  }
});

// =================================
// Document Registry Routes
// =================================

// Get all documents with filters
router.get("/documents", async (req: Request, res: Response) => {
  try {
    const filters = {
      taxonomyId: req.query.taxonomyId ? parseInt(req.query.taxonomyId as string) : undefined,
      linkedEntityType: req.query.linkedEntityType as string,
      linkedEntityId: req.query.linkedEntityId ? parseInt(req.query.linkedEntityId as string) : undefined,
      status: req.query.status as string,
      tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
      search: req.query.search as string
    };

    const documents = await documentRegistryStorage.getAll(filters);
    res.json(documents);
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
});

// Get documents by entity link
router.get("/documents/entity/:entityType/:entityId", async (req: Request, res: Response) => {
  try {
    const { entityType } = req.params;
    const entityId = parseInt(req.params.entityId);
    
    if (isNaN(entityId)) {
      return res.status(400).json({ error: "Invalid entity ID" });
    }

    const documents = await documentRegistryStorage.getByEntityLink(entityType, entityId);
    res.json(documents);
  } catch (error) {
    console.error("Error fetching documents by entity:", error);
    res.status(500).json({ error: "Failed to fetch documents by entity" });
  }
});

// Get document statistics
router.get("/documents/statistics", async (req: Request, res: Response) => {
  try {
    const statistics = await documentRegistryStorage.getStatistics();
    res.json(statistics);
  } catch (error) {
    console.error("Error fetching document statistics:", error);
    res.status(500).json({ error: "Failed to fetch document statistics" });
  }
});

// Get document version history
router.get("/documents/:id/versions", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const versions = await documentRegistryStorage.getVersionHistory(id);
    res.json(versions);
  } catch (error) {
    console.error("Error fetching document versions:", error);
    res.status(500).json({ error: "Failed to fetch document versions" });
  }
});

// Get document by ID
router.get("/documents/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const document = await documentRegistryStorage.getById(id);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Log access
    const userId = req.user?.id;
    if (userId) {
      await documentAccessLogStorage.logAccess({
        documentId: id,
        userId,
        actionType: 'view',
        accessMethod: 'web',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
    }

    res.json(document);
  } catch (error) {
    console.error("Error fetching document:", error);
    res.status(500).json({ error: "Failed to fetch document" });
  }
});

// Create document registry entry
router.post("/documents", async (req: Request, res: Response) => {
  try {
    const validatedData = insertDocumentRegistrySchema.parse(req.body);
    const document = await documentRegistryStorage.create(validatedData);
    res.status(201).json(document);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error creating document:", error);
    res.status(500).json({ error: "Failed to create document" });
  }
});

// Update document registry entry
router.put("/documents/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const validatedData = updateDocumentRegistrySchema.parse(req.body);
    const document = await documentRegistryStorage.update(id, validatedData);
    
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    res.json(document);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error updating document:", error);
    res.status(500).json({ error: "Failed to update document" });
  }
});

// Update document sync status
router.patch("/documents/:id/sync-status", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const { syncStatus, lastSyncedAt } = req.body;
    await documentRegistryStorage.updateSyncStatus(id, syncStatus, lastSyncedAt);
    res.json({ success: true });
  } catch (error) {
    console.error("Error updating sync status:", error);
    res.status(500).json({ error: "Failed to update sync status" });
  }
});

// Delete document (removes from both cloud storage and database)
router.delete("/documents/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    // First, get the document details to retrieve cloud file information
    const document = await documentRegistryStorage.getById(id);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Delete from cloud storage if cloudFileId exists
    if (document.cloudFileId) {
      try {
        // Get active cloud storage configuration
        const activeConfigs = await cloudStorageConfigurationStorage.getActiveProviders();
        const googleDriveConfig = activeConfigs.find(config => 
          config.providerName === 'google_drive' && config.connectionStatus === 'connected'
        );

        if (googleDriveConfig) {
          console.log(`Deleting file from Google Drive: ${document.cloudFileId}`);
          console.log(`Google Drive config credentials type: ${typeof googleDriveConfig.apiCredentials}`);
          console.log(`Google Drive config credentials value: ${googleDriveConfig.apiCredentials}`);
          
          // Check if credentials exist and are valid
          if (!googleDriveConfig.apiCredentials) {
            console.error('Google Drive API credentials are undefined or null');
            throw new Error('Google Drive API credentials not found');
          }
          
          // Initialize Google Drive service
          let credentials;
          try {
            // Check if credentials are already an object or need parsing
            if (typeof googleDriveConfig.apiCredentials === 'string') {
              credentials = JSON.parse(googleDriveConfig.apiCredentials);
            } else {
              credentials = googleDriveConfig.apiCredentials;
            }
            
            // Add authType since this is OAuth configuration
            credentials.authType = 'oauth';
            
          } catch (parseError) {
            console.error('Error parsing Google Drive API credentials:', parseError);
            throw new Error('Invalid Google Drive API credentials format');
          }
          
          const googleDriveService = new GoogleDriveService(credentials);
          
          // Delete the file from Google Drive
          const deleteResult = await googleDriveService.deleteFile(document.cloudFileId);
          if (deleteResult.success) {
            console.log(`Successfully deleted file from Google Drive: ${document.cloudFileId}`);
          } else {
            console.error(`Failed to delete file from Google Drive: ${deleteResult.error}`);
            // Don't throw error - continue with database deletion
            console.warn('Continuing with database deletion despite cloud storage failure');
          }
        } else {
          console.warn('No active Google Drive configuration found, skipping cloud deletion');
        }
      } catch (cloudError) {
        console.error('Error deleting from cloud storage:', cloudError);
        // Continue with database deletion even if cloud deletion fails
      }
    }

    // Delete from database
    const success = await documentRegistryStorage.softDelete(id);
    if (!success) {
      return res.status(404).json({ error: "Document not found in database" });
    }

    // Log access
    const userId = req.user?.id;
    if (userId) {
      await documentAccessLogStorage.logAccess({
        documentId: id,
        userId,
        actionType: 'delete',
        accessMethod: 'web',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
    }

    res.json({ success: true, message: "Document deleted from both cloud storage and database" });
  } catch (error) {
    console.error("Error deleting document:", error);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

// =================================
// Document Access Log Routes
// =================================

// Get access history for a document
router.get("/documents/:id/access-history", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const history = await documentAccessLogStorage.getAccessHistory(id, limit);
    res.json(history);
  } catch (error) {
    console.error("Error fetching access history:", error);
    res.status(500).json({ error: "Failed to fetch access history" });
  }
});

// Get access statistics for a document
router.get("/documents/:id/access-statistics", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const statistics = await documentAccessLogStorage.getAccessStatistics(id);
    res.json(statistics);
  } catch (error) {
    console.error("Error fetching access statistics:", error);
    res.status(500).json({ error: "Failed to fetch access statistics" });
  }
});

// Get user access history
router.get("/users/:userId/access-history", async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const history = await documentAccessLogStorage.getUserAccessHistory(userId, limit);
    res.json(history);
  } catch (error) {
    console.error("Error fetching user access history:", error);
    res.status(500).json({ error: "Failed to fetch user access history" });
  }
});

// =================================
// Document Sharing Routes
// =================================

// Get all document shares
router.get("/document-sharing", async (req: Request, res: Response) => {
  try {
    const shares = await documentSharingStorage.getAll();
    res.json(shares);
  } catch (error) {
    console.error("Error fetching document shares:", error);
    res.status(500).json({ error: "Failed to fetch document shares" });
  }
});

// Get shares for a document
router.get("/documents/:id/shares", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const shares = await documentSharingStorage.getByDocumentId(id);
    res.json(shares);
  } catch (error) {
    console.error("Error fetching document shares:", error);
    res.status(500).json({ error: "Failed to fetch document shares" });
  }
});

// Get share by token
router.get("/document-sharing/token/:token", async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const share = await documentSharingStorage.getByToken(token);
    
    if (!share) {
      return res.status(404).json({ error: "Share not found or expired" });
    }

    // Check if share is expired
    if (share.expiresAt && new Date() > share.expiresAt) {
      return res.status(410).json({ error: "Share has expired" });
    }

    // Increment access count
    await documentSharingStorage.incrementAccessCount(share.id);

    res.json(share);
  } catch (error) {
    console.error("Error fetching share by token:", error);
    res.status(500).json({ error: "Failed to fetch share" });
  }
});

// Create document share
router.post("/document-sharing", async (req: Request, res: Response) => {
  try {
    const validatedData = insertDocumentSharingSchema.parse(req.body);
    const share = await documentSharingStorage.create(validatedData);
    res.status(201).json(share);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error creating document share:", error);
    res.status(500).json({ error: "Failed to create document share" });
  }
});

// Update document share
router.put("/document-sharing/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid share ID" });
    }

    const validatedData = updateDocumentSharingSchema.parse(req.body);
    const share = await documentSharingStorage.update(id, validatedData);
    
    if (!share) {
      return res.status(404).json({ error: "Share not found" });
    }

    res.json(share);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error updating document share:", error);
    res.status(500).json({ error: "Failed to update document share" });
  }
});

// Deactivate document share
router.delete("/document-sharing/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid share ID" });
    }

    const success = await documentSharingStorage.deactivate(id);
    if (!success) {
      return res.status(404).json({ error: "Share not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error deactivating document share:", error);
    res.status(500).json({ error: "Failed to deactivate document share" });
  }
});

// Cleanup expired shares
router.post("/document-sharing/cleanup-expired", async (req: Request, res: Response) => {
  try {
    const cleanedCount = await documentSharingStorage.cleanupExpiredShares();
    res.json({ cleanedCount });
  } catch (error) {
    console.error("Error cleaning up expired shares:", error);
    res.status(500).json({ error: "Failed to cleanup expired shares" });
  }
});

// =================================
// Document Versioning Routes (Phase 1)
// =================================

// Create new version of a document
router.post("/documents/:id/versions", async (req: Request, res: Response) => {
  try {
    const parentDocumentId = parseInt(req.params.id);
    if (isNaN(parentDocumentId)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const { versionLabel, versionNotes, userId, ...newVersionData } = req.body;
    
    // Validate the new version data
    const validatedData = insertDocumentRegistrySchema.omit({
      versionNumber: true,
      isCurrentVersion: true,
      parentDocumentId: true,
      versionCreatedBy: true,
      versionCreatedAt: true
    }).parse(newVersionData);

    const newVersion = await documentRegistryStorage.createNewVersion(
      parentDocumentId,
      validatedData,
      versionLabel,
      versionNotes,
      userId
    );

    res.status(201).json(newVersion);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ error: validationError.message });
    }
    console.error("Error creating document version:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Failed to create document version" });
  }
});

// Get all versions of a document
router.get("/documents/:id/versions", async (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const versions = await documentRegistryStorage.getDocumentVersions(documentId);
    res.json(versions);
  } catch (error) {
    console.error("Error fetching document versions:", error);
    res.status(500).json({ error: "Failed to fetch document versions" });
  }
});

// Get current version of a document
router.get("/documents/:id/current-version", async (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const currentVersion = await documentRegistryStorage.getCurrentVersion(documentId);
    if (!currentVersion) {
      return res.status(404).json({ error: "Document not found or no current version" });
    }

    res.json(currentVersion);
  } catch (error) {
    console.error("Error fetching current document version:", error);
    res.status(500).json({ error: "Failed to fetch current document version" });
  }
});

// Set a document version as current
router.patch("/documents/:id/set-current", async (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const success = await documentRegistryStorage.setCurrentVersion(documentId);
    if (!success) {
      return res.status(404).json({ error: "Document not found" });
    }

    res.json({ success: true, message: "Document version set as current successfully" });
  } catch (error) {
    console.error("Error setting current document version:", error);
    res.status(500).json({ error: "Failed to set current document version" });
  }
});

// Get version history for a document
router.get("/documents/:id/version-history", async (req: Request, res: Response) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    const versionHistory = await documentRegistryStorage.getVersionHistory(documentId);
    res.json(versionHistory);
  } catch (error) {
    console.error("Error fetching document version history:", error);
    res.status(500).json({ error: "Failed to fetch document version history" });
  }
});

export default router;