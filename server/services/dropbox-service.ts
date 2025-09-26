import fetch from 'node-fetch';

interface DropboxConfig {
  authType: 'oauth' | 'app_folder'; // app_folder for business, oauth for personal/business
  accessToken: string;
  refreshToken?: string;
  clientId?: string;
  clientSecret?: string;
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

export class DropboxService {
  private config: DropboxConfig;
  private authType: 'oauth' | 'app_folder';
  private baseUrl = 'https://api.dropboxapi.com/2';
  private contentUrl = 'https://content.dropboxapi.com/2';

  constructor(config: DropboxConfig) {
    this.config = config;
    this.authType = config.authType;
  }

  async testConnection(rootFolderName: string = "LeadNexus_Documents"): Promise<any> {
    try {
      // Test authentication by getting account info
      const accountInfo = await this.getAccountInfo();
      console.log("Dropbox authentication successful for:", accountInfo.name.display_name);

      // Get storage quota information
      const storageInfo = await this.getStorageInfo();

      // Determine account type
      const accountType = this.determineAccountType(accountInfo);

      if (this.authType === 'oauth') {
        // Check if root folder exists
        const rootFolder = await this.findFolder(`/${rootFolderName}`);
        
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
              suggestion: `The folder "${rootFolderName}" does not exist in your Dropbox. You can create it to organize your LeadNexus documents.`
            }
          };
        }

        // Root folder exists, check subfolders
        const subfolders = ['Leads', 'Accounts', 'Products', 'Templates'];
        const folderStructure = [];
        
        for (const subfolder of subfolders) {
          const folder = await this.findFolder(`/${rootFolderName}/${subfolder}`);
          const fileCount = folder ? await this.getFolderFileCount(`/${rootFolderName}/${subfolder}`) : 0;
          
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
          message: `OAuth authentication successful - ${accountType} Dropbox access enabled`,
          folderStructure: {
            rootFolder: rootFolderName,
            folders: folderStructure
          },
          accountType,
          permissions: ["read", "write", "create", "delete"],
          storageInfo
        };
      } else {
        // App Folder - Limited access to app-specific folder
        return {
          success: true,
          message: `App Folder authentication successful - ${accountType} Dropbox access (App Folder)`,
          folderStructure: {
            rootFolder: rootFolderName,
            folders: [
              { id: "app-verified", name: "Leads", path: `/${rootFolderName}/Leads`, fileCount: 0 },
              { id: "app-verified", name: "Accounts", path: `/${rootFolderName}/Accounts`, fileCount: 0 },
              { id: "app-verified", name: "Products", path: `/${rootFolderName}/Products`, fileCount: 0 },
              { id: "app-verified", name: "Templates", path: `/${rootFolderName}/Templates`, fileCount: 0 }
            ]
          },
          accountType,
          permissions: ["read", "write", "create", "delete"],
          storageInfo,
          limitation: {
            type: "app_folder",
            message: "Access limited to application folder only",
            solution: "Upgrade to full Dropbox access for complete folder management"
          }
        };
      }

    } catch (error: any) {
      console.error("Dropbox connection test failed:", error);
      
      if (error.message?.includes('invalid_access_token') || error.message?.includes('unauthorized')) {
        return {
          success: false,
          message: "Authentication failed",
          error: "Authentication failed",
          details: {
            issue: "Invalid or expired access token",
            suggestion: "Please verify your Dropbox access token and ensure it's valid."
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
            suggestion: "Ensure your Dropbox application has the required scopes."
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
    console.log(`Creating Dropbox folder structure for: ${rootFolderName}`);
    
    try {
      // Create or get root folder
      const rootPath = `/${rootFolderName}`;
      let rootFolder = await this.findFolder(rootPath);
      if (!rootFolder) {
        console.log(`Creating root folder: ${rootFolderName}`);
        rootFolder = await this.createFolder(rootPath);
        console.log(`Created root folder: ${rootFolderName} with path: ${rootPath}`);
      }

      // Create subfolders
      const subfolders = ['Leads', 'Accounts', 'Products', 'Templates'];
      const folderStructure = [];
      
      for (const subfolderName of subfolders) {
        const subfolderPath = `${rootPath}/${subfolderName}`;
        let subfolder = await this.findFolder(subfolderPath);
        if (!subfolder) {
          console.log(`Creating subfolder: ${subfolderName}`);
          subfolder = await this.createFolder(subfolderPath);
          console.log(`Created subfolder: ${subfolderName} with path: ${subfolderPath}`);
        }

        // Create sample README file in each subfolder
        const readmeFileName = `README_${subfolderName}.txt`;
        const readmeFilePath = `${subfolderPath}/${readmeFileName}`;
        const existingReadme = await this.findFile(readmeFilePath);
        if (!existingReadme) {
          const readmeContent = `This is the ${subfolderName} folder for LeadNexus documents.\n\nCreated automatically on ${new Date().toISOString()}`;
          await this.createTextFile(readmeFilePath, readmeContent);
          console.log(`Created sample file: ${readmeFileName} in ${subfolderName} folder`);
        }

        folderStructure.push({
          id: subfolder.path_lower || subfolderPath,
          name: subfolderName,
          path: subfolderPath,
          fileCount: await this.getFolderFileCount(subfolderPath),
          exists: true
        });
      }

      return {
        rootFolderId: rootFolder.path_lower || rootPath,
        rootFolder: rootFolderName,
        folderStructure: {
          rootFolder: rootFolderName,
          folders: folderStructure
        }
      };
    } catch (error) {
      console.error("Error creating Dropbox folder structure:", error);
      throw error;
    }
  }

  private async getAccountInfo(): Promise<any> {
    const response = await fetch(`${this.baseUrl}/users/get_current_account`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Dropbox API error: ${error.error_summary}`);
    }

    return await response.json();
  }

  private async getStorageInfo(): Promise<StorageInfo> {
    try {
      const response = await fetch(`${this.baseUrl}/users/get_space_usage`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to get storage info');
      }

      const data = await response.json();
      const usedBytes = data.used;
      const totalBytes = data.allocation?.allocated || 0;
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
      console.error("Error getting Dropbox storage info:", error);
      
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

  private determineAccountType(accountInfo: any): string {
    // Business accounts have team information
    if (accountInfo.team) {
      return "Business";
    }
    // Check account type from profile
    if (accountInfo.account_type && accountInfo.account_type['.tag'] === 'business') {
      return "Business";
    }
    return "Personal";
  }

  private async findFolder(path: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/files/get_metadata`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: path
        })
      });

      if (!response.ok) {
        return null; // Folder doesn't exist
      }

      const data = await response.json();
      return data['.tag'] === 'folder' ? data : null;
    } catch (error) {
      console.error("Error finding Dropbox folder:", error);
      return null;
    }
  }

  private async createFolder(path: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/files/create_folder_v2`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: path,
          autorename: true
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Failed to create folder: ${error.error_summary}`);
      }

      const data = await response.json();
      return data.metadata;
    } catch (error) {
      console.error("Error creating Dropbox folder:", error);
      throw new Error(`Failed to create folder: ${path}`);
    }
  }

  private async getFolderFileCount(path: string): Promise<number> {
    try {
      const response = await fetch(`${this.baseUrl}/files/list_folder`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: path
        })
      });

      if (!response.ok) {
        return 0;
      }

      const data = await response.json();
      return data.entries?.length || 0;
    } catch (error) {
      console.error("Error getting Dropbox file count:", error);
      return 0;
    }
  }

  private async findFile(path: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/files/get_metadata`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: path
        })
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      return data['.tag'] === 'file' ? data : null;
    } catch (error) {
      console.error("Error finding Dropbox file:", error);
      return null;
    }
  }

  private async createTextFile(path: string, content: string): Promise<any> {
    try {
      const response = await fetch(`${this.contentUrl}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/octet-stream',
          'Dropbox-API-Arg': JSON.stringify({
            path: path,
            mode: 'add',
            autorename: true
          })
        },
        body: Buffer.from(content, 'utf8')
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Failed to create file: ${error.error_summary}`);
      }

      return await response.json();
    } catch (error) {
      console.error("Error creating Dropbox text file:", error);
      throw new Error(`Failed to create file: ${path}`);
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