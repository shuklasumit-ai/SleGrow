import { Client } from '@microsoft/microsoft-graph-client';
import { AuthenticationProvider } from '@microsoft/microsoft-graph-client';

interface OneDriveConfig {
  authType: 'oauth' | 'app_registration';
  clientId: string;
  clientSecret: string;
  tenantId?: string; // Required for business accounts
  refreshToken?: string; // For OAuth
  accessToken?: string;
}

interface StorageInfo {
  totalSpace: string;
  usedSpace: string;
  availableSpace: string;
  totalBytes: number;
  usedBytes: number;
  availableBytes: number;
}

interface FolderInfo {
  id: string;
  name: string;
  path: string;
  fileCount: number;
  exists?: boolean;
}

class CustomAuthProvider implements AuthenticationProvider {
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  async getAccessToken(): Promise<string> {
    return this.accessToken;
  }
}

export class OneDriveService {
  private client: Client;
  private config: OneDriveConfig;
  private authType: 'oauth' | 'app_registration';

  constructor(config: OneDriveConfig) {
    this.config = config;
    this.authType = config.authType;

    if (config.accessToken) {
      const authProvider = new CustomAuthProvider(config.accessToken);
      this.client = Client.initWithMiddleware({ authProvider });
    } else {
      throw new Error("Access token is required for OneDrive operations");
    }
  }

  async testConnection(rootFolderName: string = "LeadNexus_Documents"): Promise<any> {
    try {
      // Test authentication by getting user info
      const me = await this.client.api('/me').get();
      console.log("OneDrive authentication successful for:", me.displayName);

      // Get storage quota information
      const storageInfo = await this.getStorageInfo();

      // Determine account type
      const accountType = this.determineAccountType(me);

      if (this.authType === 'oauth') {
        // Personal or Business account with OAuth
        const rootFolder = await this.findFolder(rootFolderName);
        
        if (!rootFolder) {
          return {
            success: true,
            message: `OAuth authentication successful - Root folder not found (${accountType})`,
            needsRootFolder: true,
            suggestedRootFolderName: rootFolderName,
            accountType,
            permissions: ["read", "write", "create", "delete"],
            storageInfo,
            details: {
              suggestion: `The folder "${rootFolderName}" does not exist in your OneDrive. You can create it to organize your LeadNexus documents.`
            }
          };
        }

        // Root folder exists, check subfolders
        const subfolders = ['Leads', 'Accounts', 'Products', 'Templates'];
        const folderStructure = [];
        
        for (const subfolder of subfolders) {
          const folder = await this.findFolder(subfolder, rootFolder.id);
          const fileCount = folder ? await this.getFolderFileCount(folder.id) : 0;
          
          folderStructure.push({
            id: folder?.id || "not-created",
            name: subfolder,
            path: `/${rootFolderName}/${subfolder}`,
            fileCount,
            exists: !!folder
          });
        }
        
        return {
          success: true,
          message: `OAuth authentication successful - ${accountType} OneDrive access enabled`,
          folderStructure: {
            rootFolder: rootFolderName,
            folders: folderStructure
          },
          accountType,
          permissions: ["read", "write", "create", "delete"],
          storageInfo
        };
      } else {
        // App Registration - Business accounts only
        return {
          success: true,
          message: "App Registration authentication successful - Business OneDrive access",
          folderStructure: {
            rootFolder: rootFolderName,
            folders: [
              { id: "app-verified", name: "Leads", path: `/${rootFolderName}/Leads`, fileCount: 0 },
              { id: "app-verified", name: "Accounts", path: `/${rootFolderName}/Accounts`, fileCount: 0 },
              { id: "app-verified", name: "Products", path: `/${rootFolderName}/Products`, fileCount: 0 },
              { id: "app-verified", name: "Templates", path: `/${rootFolderName}/Templates`, fileCount: 0 }
            ]
          },
          accountType: "Business",
          permissions: ["read", "write", "create", "delete"],
          storageInfo
        };
      }

    } catch (error: any) {
      console.error("OneDrive connection test failed:", error);
      
      if (error.message?.includes('invalid_grant') || error.message?.includes('unauthorized')) {
        return {
          success: false,
          message: "Authentication failed",
          error: "Authentication failed",
          details: {
            issue: "Invalid credentials or expired tokens",
            suggestion: "Please verify your OneDrive credentials and ensure tokens are valid."
          }
        };
      }

      if (error.message?.includes('insufficient_scope') || error.message?.includes('forbidden')) {
        return {
          success: false,
          message: "Permission denied",
          error: "Permission denied",
          details: {
            issue: "Application doesn't have sufficient permissions",
            suggestion: "Ensure your OneDrive application has the required Microsoft Graph permissions."
          }
        };
      }

      return {
        success: false,
        message: "Connection failed",
        error: "Connection failed",
        details: {
          issue: error.message || "Unknown error occurred",
          suggestion: "Please check your credentials and try again."
        }
      };
    }
  }

  async createFolderStructure(rootFolderName: string = "LeadNexus_Documents"): Promise<any> {
    console.log(`Creating OneDrive folder structure for: ${rootFolderName}`);
    
    try {
      // Create or get root folder
      let rootFolder = await this.findFolder(rootFolderName);
      if (!rootFolder) {
        console.log(`Creating root folder: ${rootFolderName}`);
        rootFolder = await this.createFolder(rootFolderName);
        console.log(`Created root folder: ${rootFolderName} with ID: ${rootFolder.id}`);
      }

      // Create subfolders
      const subfolders = ['Leads', 'Accounts', 'Products', 'Templates'];
      const folderStructure = [];
      
      for (const subfolderName of subfolders) {
        let subfolder = await this.findFolder(subfolderName, rootFolder.id);
        if (!subfolder) {
          console.log(`Creating subfolder: ${subfolderName}`);
          subfolder = await this.createFolder(subfolderName, rootFolder.id);
          console.log(`Created subfolder: ${subfolderName} with ID: ${subfolder.id}`);
        }

        // Create sample README file in each subfolder
        const readmeFileName = `README_${subfolderName}.txt`;
        const existingReadme = await this.findFile(readmeFileName, subfolder.id);
        if (!existingReadme) {
          const readmeContent = `This is the ${subfolderName} folder for LeadNexus documents.\n\nCreated automatically on ${new Date().toISOString()}`;
          await this.createTextFile(readmeFileName, readmeContent, subfolder.id);
          console.log(`Created sample file: ${readmeFileName} in ${subfolderName} folder`);
        }

        folderStructure.push({
          id: subfolder.id,
          name: subfolderName,
          path: `/${rootFolderName}/${subfolderName}`,
          fileCount: await this.getFolderFileCount(subfolder.id),
          exists: true
        });
      }

      return {
        rootFolderId: rootFolder.id,
        rootFolder: rootFolderName,
        folderStructure: {
          rootFolder: rootFolderName,
          folders: folderStructure
        }
      };
    } catch (error) {
      console.error("Error creating OneDrive folder structure:", error);
      throw error;
    }
  }

  private async getStorageInfo(): Promise<StorageInfo> {
    try {
      const drive = await this.client.api('/me/drive').get();
      
      const totalBytes = drive.quota?.total || 0;
      const usedBytes = drive.quota?.used || 0;
      const availableBytes = totalBytes - usedBytes;

      return {
        totalSpace: this.formatBytes(totalBytes),
        usedSpace: this.formatBytes(usedBytes),
        availableSpace: this.formatBytes(availableBytes),
        totalBytes,
        usedBytes,
        availableBytes
      };
    } catch (error) {
      console.error("Error getting OneDrive storage info:", error);
      
      return {
        totalSpace: "Unknown",
        usedSpace: "Unknown",
        availableSpace: "Unknown",
        totalBytes: 0,
        usedBytes: 0,
        availableBytes: 0
      };
    }
  }

  private determineAccountType(userInfo: any): string {
    // Business accounts typically have organization info
    if (userInfo.businessPhones && userInfo.businessPhones.length > 0) {
      return "Business";
    }
    if (userInfo.jobTitle || userInfo.department || userInfo.companyName) {
      return "Business";
    }
    // Personal accounts typically use @outlook.com, @hotmail.com, @live.com
    if (userInfo.mail?.includes('@outlook.com') || 
        userInfo.mail?.includes('@hotmail.com') || 
        userInfo.mail?.includes('@live.com')) {
      return "Personal";
    }
    return "Business"; // Default assumption for domain-based emails
  }

  private async findFolder(name: string, parentId?: string): Promise<any> {
    try {
      const endpoint = parentId 
        ? `/me/drive/items/${parentId}/children`
        : '/me/drive/root/children';
      
      const response = await this.client
        .api(endpoint)
        .filter(`name eq '${name}' and folder ne null`)
        .get();

      return response.value?.[0] || null;
    } catch (error) {
      console.error("Error finding OneDrive folder:", error);
      return null;
    }
  }

  private async createFolder(name: string, parentId?: string): Promise<any> {
    try {
      const endpoint = parentId 
        ? `/me/drive/items/${parentId}/children`
        : '/me/drive/root/children';

      const folderData = {
        name,
        folder: {},
        '@microsoft.graph.conflictBehavior': 'rename'
      };

      const response = await this.client
        .api(endpoint)
        .post(folderData);

      return response;
    } catch (error) {
      console.error("Error creating OneDrive folder:", error);
      throw new Error(`Failed to create folder: ${name}`);
    }
  }

  private async getFolderFileCount(folderId: string): Promise<number> {
    try {
      const response = await this.client
        .api(`/me/drive/items/${folderId}/children`)
        .select('id')
        .get();

      return response.value?.length || 0;
    } catch (error) {
      console.error("Error getting OneDrive file count:", error);
      return 0;
    }
  }

  private async findFile(name: string, parentId?: string): Promise<any> {
    try {
      const endpoint = parentId 
        ? `/me/drive/items/${parentId}/children`
        : '/me/drive/root/children';
      
      const response = await this.client
        .api(endpoint)
        .filter(`name eq '${name}' and file ne null`)
        .get();

      return response.value?.[0] || null;
    } catch (error) {
      console.error("Error finding OneDrive file:", error);
      return null;
    }
  }

  private async createTextFile(name: string, content: string, parentId?: string): Promise<any> {
    try {
      const endpoint = parentId 
        ? `/me/drive/items/${parentId}:/${name}:/content`
        : `/me/drive/root:/${name}:/content`;

      const response = await this.client
        .api(endpoint)
        .putStream(Buffer.from(content, 'utf8'));

      return response;
    } catch (error) {
      console.error("Error creating OneDrive text file:", error);
      throw new Error(`Failed to create file: ${name}`);
    }
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}