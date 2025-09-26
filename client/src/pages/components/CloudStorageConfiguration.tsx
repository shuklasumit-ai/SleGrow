import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Cloud, 
  Plus, 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
  Star,
  StarOff,
  BookOpen,
  Key,
  FileText,
  ChevronRight,
  Copy,
  Check,
  HelpCircle,
  Upload,
  Edit,
  Info
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// Cloud provider options
const CLOUD_PROVIDERS = [
  {
    value: "google_drive",
    label: "Google Drive",
    description: "Store documents in Google Drive with full read/write access via OAuth authentication",
    icon: "🔍",
    color: "blue",
    authTypes: [
      {
        type: "oauth",
        name: "OAuth Authentication (Recommended)",
        description: "Connect your personal or business Google Drive with full access. Works with any Google account.",
        recommended: true,
        capabilities: ["read", "write", "delete", "create_folders"],
        limitations: [],
        setupComplexity: "Easy"
      },
      {
        type: "service_account", 
        name: "Service Account (Advanced)",
        description: "Use Google Service Account for server-to-server access. Requires Google Workspace and shared drives.",
        recommended: false,
        capabilities: ["read", "write_shared_drives"],
        limitations: ["Cannot access personal drives", "Requires Google Workspace", "Needs shared drive setup"],
        setupComplexity: "Complex"
      }
    ],
    setupGuide: {
      title: "Google Drive Integration Setup",
      overview: "Choose your authentication method based on your needs. OAuth is recommended for most users.",
      authTypeSelection: {
        oauth: {
          title: "OAuth Authentication Setup (Recommended)",
          description: "Perfect for personal Google accounts and small teams. Provides full access to your Google Drive.",
          requirements: [
            "Google account (personal or business)",
            "Google Cloud Console access (free)",
            "5 minutes setup time"
          ],
          steps: [
            {
              title: "1. Create Google Cloud Project",
              description: "Set up a new project in Google Cloud Console",
              details: [
                "Visit Google Cloud Console: https://console.cloud.google.com",
                "Click 'Select a project' dropdown → 'New Project'",
                "Project name: 'LeadNexus Document Management'",
                "Leave organization as default, click 'Create'",
                "Wait for project creation (30 seconds)"
              ],
              helpLink: "https://console.cloud.google.com/projectcreate",
              icon: "🏗️"
            },
            {
              title: "2. Enable Google Drive API",
              description: "Activate the Drive API for your project",
              details: [
                "In your new project, go to 'APIs & Services' → 'Library'",
                "Search for 'Google Drive API'",
                "Click on 'Google Drive API' → Click 'Enable'",
                "Wait for activation (this is instant)"
              ],
              helpLink: "https://console.cloud.google.com/apis/library/drive.googleapis.com",
              icon: "🔌"
            },
            {
              title: "3. Configure OAuth Consent Screen",
              description: "Set up how users will see the authorization request",
              details: [
                "Go to 'APIs & Services' → 'OAuth consent screen'",
                "Choose 'External' (unless you have Google Workspace)",
                "App name: 'LeadNexus Document Management'",
                "User support email: your email address",
                "Developer contact: your email address",
                "Click 'Save and Continue' → 'Save and Continue' → 'Save and Continue'"
              ],
              helpLink: "https://console.cloud.google.com/apis/credentials/consent",
              icon: "🔐"
            },
            {
              title: "4. Create OAuth 2.0 Credentials",
              description: "Generate the credentials needed for authentication",
              details: [
                "Go to 'APIs & Services' → 'Credentials'",
                "Click '+ Create Credentials' → 'OAuth 2.0 Client IDs'",
                "Application type: 'Web application'",
                "Name: 'LeadNexus Web Client'",
                "Authorized redirect URIs: Add this exact URL → YOUR_REPLIT_URL/auth/google/callback",
                "Click 'Create' and copy the Client ID and Client Secret"
              ],
              helpLink: "https://console.cloud.google.com/apis/credentials",
              icon: "🔑"
            }
          ],
          credentials: [
            {
              field: "clientId",
              label: "OAuth Client ID",
              description: "The Client ID from your OAuth 2.0 credentials",
              location: "Google Cloud Console → APIs & Services → Credentials",
              example: "1234567890-abcdefghijklmnop.apps.googleusercontent.com",
              required: true
            },
            {
              field: "clientSecret",
              label: "OAuth Client Secret",
              description: "The Client Secret from your OAuth 2.0 credentials",
              location: "Same location as Client ID",
              example: "GOCSPX-AbCdEfGhIjKlMnOpQrStUvWxYz12",
              required: true
            },
            {
              field: "redirectUri",
              label: "Redirect URI",
              description: "The authorized redirect URI for OAuth flow",
              location: "Must match what you entered in Google Cloud Console",
              example: "https://your-leadnexus-url.com/auth/google/callback",
              required: true
            }
          ]
        },
        service_account: {
          title: "Service Account Setup (Advanced Users)",
          description: "For advanced users with Google Workspace accounts who need server-to-server access.",
          requirements: [
            "Google Workspace account (not personal Gmail)",
            "Admin access to create shared drives",
            "Technical knowledge of service accounts"
          ],
          steps: [
            {
              title: "1. Create Google Cloud Project", 
              description: "Same as OAuth setup",
              details: [
                "Visit Google Cloud Console and create a new project",
                "Enable Google Drive API",
                "This step is identical to OAuth setup"
              ],
              icon: "🏗️"
            },
            {
              title: "2. Create Service Account",
              description: "Generate server-to-server credentials",
              details: [
                "Go to 'APIs & Services' → 'Credentials'",
                "Click '+ Create Credentials' → 'Service Account'",
                "Name: 'leadnexus-document-service'",
                "Click 'Create and Continue' → Skip optional steps → 'Done'"
              ],
              icon: "🤖"
            },
            {
              title: "3. Generate Service Account Key",
              description: "Download the JSON credentials",
              details: [
                "Click on your service account email",
                "Go to 'Keys' tab → 'Add Key' → 'Create New Key'",
                "Select 'JSON' → Click 'Create'",
                "Save the JSON file - you'll extract values from it"
              ],
              icon: "🔑"
            },
            {
              title: "4. Create Google Shared Drive",
              description: "Service accounts need shared drives to create files",
              details: [
                "In Google Drive, click 'New' → 'Shared drive'",
                "Name: 'LeadNexus Documents'",
                "Add the service account email as a 'Content Manager'",
                "This is REQUIRED - service accounts cannot use personal drives"
              ],
              icon: "📁"
            }
          ],
          credentials: [
            {
              field: "serviceAccountEmail",
              label: "Service Account Email",
              description: "Found in JSON file as 'client_email'",
              location: "Inside downloaded JSON credentials file",
              example: "leadnexus-docs@project-123456.iam.gserviceaccount.com",
              required: true
            },
            {
              field: "privateKey",
              label: "Private Key",
              description: "Found in JSON file as 'private_key' (include full key with headers)",
              location: "Inside downloaded JSON credentials file",
              example: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG...",
              required: true
            },
            {
              field: "clientId",
              label: "Client ID",
              description: "Found in JSON file as 'client_id'",
              location: "Inside downloaded JSON credentials file", 
              example: "1234567890123456789",
              required: true
            }
          ]
        }
      }
    }
  },
  {
    value: "onedrive",
    label: "Microsoft OneDrive",
    description: "Store documents in OneDrive (Business or Personal) with Microsoft Graph API",
    icon: "☁️",
    color: "blue",
    accountTypes: [
      {
        type: "business",
        name: "OneDrive for Business",
        description: "For Microsoft 365 Business accounts with organizational management",
        recommended: true,
        capabilities: ["enterprise_features", "admin_control", "compliance"],
        limitations: ["Requires Microsoft 365 subscription"],
        setupComplexity: "Medium"
      },
      {
        type: "personal",
        name: "OneDrive Personal",
        description: "For personal Microsoft accounts with individual storage",
        recommended: false,
        capabilities: ["personal_storage", "basic_sharing"],
        limitations: ["Limited enterprise features", "No admin controls"],
        setupComplexity: "Easy"
      }
    ],
    setupGuide: {
      title: "Microsoft OneDrive API Setup",
      overview: "Connect your OneDrive for Business account to store and manage documents with Microsoft Graph API.",
      requirements: [
        "Microsoft 365 Business account with admin access",
        "Azure Active Directory permissions",
        "OneDrive for Business with sufficient storage"
      ],
      steps: [
        {
          title: "Access Azure Portal",
          description: "Sign in to Azure Active Directory admin center",
          details: [
            "Go to Azure Portal (portal.azure.com)",
            "Sign in with your Microsoft 365 admin account",
            "Navigate to 'Azure Active Directory'",
            "Go to 'App registrations' in the left menu"
          ],
          helpLink: "https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/RegisteredApps"
        },
        {
          title: "Register New Application",
          description: "Create a new app registration for LeadNexus",
          details: [
            "Click '+ New registration'",
            "Name: 'LeadNexus Document Management'",
            "Supported account types: 'Accounts in this organizational directory only'",
            "Redirect URI: Leave blank for now",
            "Click 'Register'"
          ]
        },
        {
          title: "Configure API Permissions",
          description: "Grant necessary permissions for file access",
          details: [
            "In your app, go to 'API permissions'",
            "Click '+ Add a permission' → 'Microsoft Graph'",
            "Select 'Application permissions'",
            "Add these permissions: Files.ReadWrite.All, Sites.ReadWrite.All",
            "Click 'Grant admin consent' (admin required)"
          ]
        },
        {
          title: "Create Client Secret",
          description: "Generate a secret for authentication",
          details: [
            "Go to 'Certificates & secrets'",
            "Click '+ New client secret'",
            "Description: 'LeadNexus API Access'",
            "Expires: '24 months' (recommended)",
            "Click 'Add' and copy the secret value immediately"
          ]
        },
        {
          title: "Get Tenant Information",
          description: "Collect your organization's tenant details",
          details: [
            "Go to 'Overview' tab",
            "Copy the 'Directory (tenant) ID'",
            "Copy the 'Application (client) ID'",
            "These will be needed for the configuration"
          ]
        }
      ],
      credentials: [
        {
          field: "clientId",
          label: "Application (Client) ID",
          description: "Found in the Azure app registration Overview page",
          location: "Azure Portal → App registrations → Your app → Overview",
          example: "12345678-1234-1234-1234-123456789012"
        },
        {
          field: "clientSecret",
          label: "Client Secret",
          description: "The secret value you copied when creating the client secret",
          location: "Azure Portal → App registrations → Your app → Certificates & secrets",
          example: "8Q~abcdefghijklmnopqrstuvwxyz1234567890"
        },
        {
          field: "tenantId",
          label: "Directory (Tenant) ID",
          description: "Your organization's unique identifier in Azure AD",
          location: "Azure Portal → App registrations → Your app → Overview",
          example: "87654321-4321-4321-4321-210987654321"
        }
      ]
    }
  },
  {
    value: "sharepoint",
    label: "SharePoint Online",
    description: "Store documents in SharePoint document libraries with full control",
    icon: "📋",
    color: "blue",
    setupGuide: {
      title: "SharePoint Online API Setup",
      overview: "Connect your SharePoint Online site to store documents in organized document libraries.",
      requirements: [
        "SharePoint Online with admin access",
        "Microsoft 365 Business subscription",
        "Azure Active Directory app registration permissions"
      ],
      steps: [
        {
          title: "Access SharePoint Admin Center",
          description: "Navigate to SharePoint administration",
          details: [
            "Go to Microsoft 365 admin center (admin.microsoft.com)",
            "Click 'Admin centers' → 'SharePoint'",
            "Or directly visit admin.microsoft.com/sharepoint",
            "Navigate to 'More features' → 'Apps'"
          ],
          helpLink: "https://admin.microsoft.com/sharepoint"
        },
        {
          title: "Register App in Azure AD",
          description: "Create application registration (same as OneDrive setup)",
          details: [
            "Follow the same Azure AD app registration steps as OneDrive",
            "Use name: 'LeadNexus SharePoint Integration'",
            "Add permissions: Sites.FullControl.All, Files.ReadWrite.All",
            "Grant admin consent for the permissions"
          ]
        },
        {
          title: "Configure App Permissions",
          description: "Set up SharePoint-specific permissions",
          details: [
            "In SharePoint Admin Center, go to 'More features'",
            "Under 'Apps', click 'Open'",
            "Click 'App Catalog' to access your app catalog site",
            "Note your SharePoint site URL for configuration"
          ]
        },
        {
          title: "Get Site Collection URL",
          description: "Identify your SharePoint site URL",
          details: [
            "Go to your main SharePoint site",
            "Copy the site URL (e.g., https://yourcompany.sharepoint.com/sites/documents)",
            "This will be used to specify where documents are stored",
            "You can create a dedicated site for LeadNexus if needed"
          ]
        }
      ],
      credentials: [
        {
          field: "clientId",
          label: "Application (Client) ID",
          description: "Same as OneDrive setup - from Azure app registration",
          location: "Azure Portal → App registrations → Your app → Overview",
          example: "12345678-1234-1234-1234-123456789012"
        },
        {
          field: "clientSecret",
          label: "Client Secret",
          description: "Same as OneDrive setup - the secret value you copied",
          location: "Azure Portal → App registrations → Your app → Certificates & secrets",
          example: "8Q~abcdefghijklmnopqrstuvwxyz1234567890"
        },
        {
          field: "tenantId",
          label: "Directory (Tenant) ID",
          description: "Your organization's tenant ID from Azure AD",
          location: "Azure Portal → App registrations → Your app → Overview",
          example: "87654321-4321-4321-4321-210987654321"
        },
        {
          field: "siteUrl",
          label: "SharePoint Site URL",
          description: "The full URL of your SharePoint site where documents will be stored",
          location: "Your SharePoint site address bar",
          example: "https://yourcompany.sharepoint.com/sites/documents"
        }
      ]
    }
  },
  {
    value: "dropbox",
    label: "Dropbox",
    description: "Store documents in Dropbox (Business or Individual) with API integration",
    icon: "📦",
    color: "blue",
    accountTypes: [
      {
        type: "business",
        name: "Dropbox Business",
        description: "For Dropbox Business accounts with team management and advanced features",
        recommended: true,
        capabilities: ["team_management", "admin_control", "advanced_security"],
        limitations: ["Requires Dropbox Business subscription"],
        setupComplexity: "Medium"
      },
      {
        type: "individual",
        name: "Dropbox Individual",
        description: "For personal Dropbox accounts with individual file storage",
        recommended: false,
        capabilities: ["personal_storage", "basic_sharing"],
        limitations: ["Limited team features", "Storage limitations"],
        setupComplexity: "Easy"
      }
    ],
    setupGuide: {
      title: "Dropbox Business API Setup",
      overview: "Connect your Dropbox Business account to store and sync documents with API access.",
      requirements: [
        "Dropbox Business account with admin privileges",
        "Ability to create and manage Dropbox apps",
        "Sufficient storage space in Dropbox Business"
      ],
      steps: [
        {
          title: "Access Dropbox App Console",
          description: "Navigate to Dropbox developer console",
          details: [
            "Go to Dropbox App Console (dropbox.com/developers/apps)",
            "Sign in with your Dropbox Business admin account",
            "Click 'Create app' button",
            "You'll need admin permissions to create business apps"
          ],
          helpLink: "https://www.dropbox.com/developers/apps"
        },
        {
          title: "Create Dropbox App",
          description: "Set up a new application for LeadNexus",
          details: [
            "Choose 'Scoped access' (recommended)",
            "Choose 'Full Dropbox' access",
            "App name: 'LeadNexus Document Management'",
            "Click 'Create app'"
          ]
        },
        {
          title: "Configure App Permissions",
          description: "Set the required permissions for file management",
          details: [
            "In your app settings, go to 'Permissions' tab",
            "Enable these permissions:",
            "• files.content.write (create/edit files)",
            "• files.content.read (read files)",
            "• sharing.read (access sharing info)",
            "Submit for approval if required by your organization"
          ]
        },
        {
          title: "Generate Access Token",
          description: "Create an access token for API authentication",
          details: [
            "Go to 'Settings' tab in your app",
            "Under 'OAuth 2', find 'Generated access token'",
            "Click 'Generate' to create an access token",
            "Copy and securely store this token - it won't be shown again"
          ]
        },
        {
          title: "Configure App Settings",
          description: "Set up additional app configuration",
          details: [
            "Note your App key and App secret from the Settings tab",
            "These will be used for API authentication",
            "Optionally, set up a redirect URI if needed for future OAuth flows"
          ]
        }
      ],
      credentials: [
        {
          field: "clientId",
          label: "App Key",
          description: "Found in your Dropbox app settings",
          location: "Dropbox App Console → Your app → Settings",
          example: "abcdefghijklmnop"
        },
        {
          field: "clientSecret",
          label: "App Secret",
          description: "Found in your Dropbox app settings",
          location: "Dropbox App Console → Your app → Settings",
          example: "1234567890abcdef1234567890abcdef"
        },
        {
          field: "accessToken",
          label: "Access Token",
          description: "The generated access token for API access",
          location: "Dropbox App Console → Your app → Settings → OAuth 2",
          example: "sl.A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8S9T0"
        }
      ]
    }
  },
  {
    value: "box",
    label: "Box",
    description: "Store documents in Box enterprise account with advanced security",
    icon: "📁",
    color: "blue",
    setupGuide: {
      title: "Box Enterprise API Setup",
      overview: "Connect your Box enterprise account to store documents with enterprise-grade security and compliance.",
      requirements: [
        "Box Business or Enterprise account",
        "Admin or Co-Admin permissions in Box",
        "Ability to create and approve custom applications"
      ],
      steps: [
        {
          title: "Access Box Developer Console",
          description: "Navigate to Box developer portal",
          details: [
            "Go to Box Developer Console (app.box.com/developers/console)",
            "Sign in with your Box admin account",
            "Click 'Create New App'",
            "Choose 'Custom App' for enterprise integration"
          ],
          helpLink: "https://app.box.com/developers/console"
        },
        {
          title: "Create Custom Application",
          description: "Set up a new Box application",
          details: [
            "App Name: 'LeadNexus Document Management'",
            "Purpose: 'Store and manage CRM documents'",
            "Authentication Method: 'OAuth 2.0 with JWT'",
            "Click 'Create App'"
          ]
        },
        {
          title: "Configure App Settings",
          description: "Set up authentication and permissions",
          details: [
            "In 'Configuration' tab, note your Client ID and Client Secret",
            "Under 'App Access Level', select 'App + Enterprise Access'",
            "Under 'Application Scopes', enable:",
            "• Read and write all folders and files",
            "• Manage users, groups, and content",
            "Save changes"
          ]
        },
        {
          title: "Generate Key Pair",
          description: "Create JWT authentication keys",
          details: [
            "In 'Configuration' → 'Add and Manage Public Keys'",
            "Click 'Generate a Public/Private Keypair'",
            "Download the JSON config file immediately",
            "This file contains your private key and other credentials"
          ]
        },
        {
          title: "Submit for Admin Approval",
          description: "Get your app approved by Box admin",
          details: [
            "Click 'Submit for Approval' in your app",
            "Box admin will receive an email notification",
            "Admin needs to approve the app in Box Admin Console",
            "Wait for approval before proceeding with configuration"
          ]
        }
      ],
      credentials: [
        {
          field: "clientId",
          label: "Client ID",
          description: "Found in your Box app configuration",
          location: "Box Developer Console → Your app → Configuration",
          example: "abcdefghijklmnop1234567890"
        },
        {
          field: "clientSecret",
          label: "Client Secret",
          description: "Found in your Box app configuration",
          location: "Box Developer Console → Your app → Configuration",
          example: "1234567890abcdef1234567890abcdef12345678"
        },
        {
          field: "enterpriseId",
          label: "Enterprise ID",
          description: "Found in the downloaded JSON config file",
          location: "Downloaded JSON config file → 'enterpriseID'",
          example: "1234567890"
        },
        {
          field: "privateKey",
          label: "Private Key",
          description: "Found in the downloaded JSON config file as 'privateKey'",
          location: "Downloaded JSON config file → 'privateKey'",
          example: "-----BEGIN ENCRYPTED PRIVATE KEY-----\nMIIFHDBOBgkqhkiG9w0BAQwBADCCA..."
        }
      ]
    }
  }
];

// Form schema for cloud storage configuration
const cloudStorageSchema = z.object({
  providerName: z.string().min(1, "Provider is required"),
  providerDisplayName: z.string().min(1, "Display name is required"),
  authType: z.string().optional(),
  accountType: z.string().optional(),
  isActive: z.boolean().default(true),
  isPrimary: z.boolean().default(false),
  rootFolderName: z.string().min(1, "Folder name is required").default("LeadNexus_Documents"),
  apiCredentials: z.object({
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
    apiKey: z.string().optional(),
    refreshToken: z.string().optional(),
    tenantId: z.string().optional(),
    serviceAccountEmail: z.string().optional(),
    privateKey: z.string().optional(),
  }),
  configuredBy: z.number()
});

type CloudStorageFormData = z.infer<typeof cloudStorageSchema>;

interface CloudStorageConfigurationProps {}

export function CloudStorageConfiguration({}: CloudStorageConfigurationProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [selectedAuthType, setSelectedAuthType] = useState<string>("");
  const [selectedAccountType, setSelectedAccountType] = useState<string>("");
  const [configurations, setConfigurations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [testingConnection, setTestingConnection] = useState<number | null>(null);
  const [configMethod, setConfigMethod] = useState<'upload' | 'manual'>('upload');
  const [fileUploadStatus, setFileUploadStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);
  const [connectionResult, setConnectionResult] = useState<any>(null);
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);
  const [showRootFolderPrompt, setShowRootFolderPrompt] = useState(false);
  const [rootFolderInput, setRootFolderInput] = useState("");
  const [currentConfigId, setCurrentConfigId] = useState<number | null>(null);
  const [newRootFolderName, setNewRootFolderName] = useState("");
  const [isCreatingStructure, setIsCreatingStructure] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState<any>(null);
  const [oauthUrl, setOauthUrl] = useState<string | null>(null);
  const [oauthTokens, setOauthTokens] = useState<any>(null);

  const form = useForm<CloudStorageFormData>({
    resolver: zodResolver(cloudStorageSchema),
    defaultValues: {
      providerName: "",
      providerDisplayName: "",
      authType: "",
      isActive: true,
      isPrimary: false,
      rootFolderName: "LeadNexus_Documents",
      apiCredentials: {
        redirectUri: `${window.location.origin}/auth/google/callback`
      },
      configuredBy: 1 // TODO: Get from auth context
    }
  });

  // Handle OAuth flow for Google Drive
  const handleOAuthFlow = async () => {
    try {
      const clientId = form.getValues('apiCredentials.clientId');
      const clientSecret = form.getValues('apiCredentials.clientSecret');
      const redirectUri = form.getValues('apiCredentials.redirectUri');

      if (!clientId || !clientSecret || !redirectUri) {
        alert('Please enter your OAuth credentials first');
        return;
      }

      const response = await fetch(`/api/auth/google?clientId=${encodeURIComponent(clientId)}&clientSecret=${encodeURIComponent(clientSecret)}&redirectUri=${encodeURIComponent(redirectUri)}`);
      const data = await response.json();

      if (data.success) {
        setOauthUrl(data.authUrl);
        // Open OAuth URL in new window
        window.open(data.authUrl, 'oauth-window', 'width=500,height=600');
      } else {
        alert('Failed to generate OAuth URL');
      }
    } catch (error) {
      console.error('OAuth flow error:', error);
      alert('Failed to start OAuth flow');
    }
  };

  // Exchange authorization code for tokens
  const handleOAuthCallback = async (authCode: string) => {
    try {
      const response = await fetch('/api/auth/google/exchange', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          code: authCode,
          clientId: form.getValues('apiCredentials.clientId'),
          clientSecret: form.getValues('apiCredentials.clientSecret'),
          redirectUri: form.getValues('apiCredentials.redirectUri')
        })
      });

      const data = await response.json();
      if (data.success) {
        setOauthTokens(data.tokens);
        // Update form with tokens
        form.setValue('apiCredentials.accessToken', data.tokens.accessToken);
        form.setValue('apiCredentials.refreshToken', data.tokens.refreshToken);
        form.setValue('apiCredentials.userEmail', data.tokens.userEmail);
        alert('OAuth authentication successful!');
      } else {
        alert('Failed to exchange authorization code');
      }
    } catch (error) {
      console.error('Token exchange error:', error);
      alert('Failed to complete OAuth authentication');
    }
  };

  // Load existing configurations on component mount
  useEffect(() => {
    const loadConfigurations = async () => {
      try {
        const response = await fetch('/api/document-management/cloud-storage-configurations');
        if (response.ok) {
          const data = await response.json();
          setConfigurations(data);
        }
      } catch (error) {
        console.error("Error loading configurations:", error);
      }
    };

    loadConfigurations();
  }, []);

  // Handle JSON file upload for Google Drive
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/json') {
      setFileUploadStatus({
        type: 'error',
        message: 'Please upload a valid JSON file'
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonData = JSON.parse(e.target?.result as string);
        
        // Validate Google Drive service account JSON structure
        if (jsonData.type === 'service_account' && jsonData.client_email && jsonData.private_key && jsonData.client_id) {
          // Update form with extracted values
          form.setValue('apiCredentials.clientId', jsonData.client_id);
          form.setValue('apiCredentials.serviceAccountEmail', jsonData.client_email);
          form.setValue('apiCredentials.privateKey', jsonData.private_key);
          
          setFileUploadStatus({
            type: 'success',
            message: `Successfully extracted credentials from ${file.name}`
          });
        } else {
          setFileUploadStatus({
            type: 'error',
            message: 'Invalid Google Drive service account JSON file. Please ensure it contains client_id, client_email, and private_key fields.'
          });
        }
      } catch (error) {
        setFileUploadStatus({
          type: 'error',
          message: 'Failed to parse JSON file. Please check the file format.'
        });
      }
    };
    reader.readAsText(file);
  };

  // Handle connection testing
  const handleTestConnection = async (configId: number) => {
    try {
      setTestingConnection(configId);
      
      const response = await fetch(`/api/document-management/cloud-storage-configurations/${configId}/test-connection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const result = await response.json();
      setConnectionResult(result);
      setCurrentConfigId(configId);
      setSelectedConfig(configurations.find(c => c.id === configId));
      
      // Initialize folder name from result or default
      if (result.suggestedRootFolderName) {
        setNewRootFolderName(result.suggestedRootFolderName);
      } else {
        setNewRootFolderName("LeadNexus_Documents");
      }
      
      // If root folder is required, show the prompt instead of error dialog
      if (result.details?.requiresRootFolder) {
        setShowRootFolderPrompt(true);
        setRootFolderInput("LeadNexus_Documents");
      } else {
        setShowConnectionDialog(true);
      }
      
      // Update configurations list
      const configsResponse = await fetch('/api/document-management/cloud-storage-configurations');
      if (configsResponse.ok) {
        const data = await configsResponse.json();
        setConfigurations(data);
      }
    } catch (error) {
      console.error("Error testing connection:", error);
      setConnectionResult({
        success: false,
        error: "Failed to test connection",
        details: { 
          issue: "Network error",
          suggestion: "Please check your internet connection and try again" 
        }
      });
      setShowConnectionDialog(true);
    } finally {
      setTestingConnection(null);
    }
  };

  // Handle folder structure creation
  const handleCreateFolderStructure = async (configId: number) => {
    try {
      setIsCreatingStructure(true);
      
      const response = await fetch(`/api/document-management/cloud-storage-configurations/${configId}/create-structure`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          rootFolderName: newRootFolderName.trim()
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        // Show success and update connection result
        setConnectionResult({
          success: true,
          message: "Folder structure created successfully! Check your Google Drive.",
          folderStructure: result.folderStructure,
          permissions: ["read", "write", "create", "delete"],
          storageInfo: connectionResult?.storageInfo // Keep existing storage info
        });
        
        // Update configurations list
        const configsResponse = await fetch('/api/document-management/cloud-storage-configurations');
        if (configsResponse.ok) {
          const data = await configsResponse.json();
          setConfigurations(data);
        }
      } else {
        setConnectionResult({
          success: false,
          error: result.error || "Failed to create folder structure",
          details: result.details
        });
      }
      
      setShowConnectionDialog(true);
    } catch (error) {
      console.error("Error creating folder structure:", error);
      setConnectionResult({
        success: false,
        error: "Failed to create folder structure",
        details: {
          issue: "Network error",
          suggestion: "Please check your connection and try again"
        }
      });
      setShowConnectionDialog(true);
    } finally {
      setIsCreatingStructure(false);
    }
  };

  const getProviderInfo = (providerName: string) => {
    return CLOUD_PROVIDERS.find(p => p.value === providerName);
  };

  // Get provider display name with fallback to default
  const getProviderDisplayName = (config: any) => {
    if (config.providerDisplayName) {
      return config.providerDisplayName;
    }
    const providerInfo = getProviderInfo(config.providerName);
    return providerInfo?.label || config.providerName || 'Unknown Provider';
  };

  // Render authentication type specific guide
  const renderAuthTypeGuide = (authGuide: any) => {
    return (
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">{authGuide.icon || '🔧'}</span>
            <h4 className="text-lg font-semibold">{authGuide.title}</h4>
          </div>
          <p className="text-muted-foreground">{authGuide.description}</p>
          
          <Alert className="border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>Requirements:</strong>
              <ul className="mt-2 space-y-1">
                {authGuide.requirements.map((req: string, idx: number) => (
                  <li key={idx} className="flex items-start space-x-2">
                    <span className="text-blue-600 mt-1">•</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        </div>

        {/* Setup Steps */}
        <div className="space-y-4">
          <h5 className="font-semibold">Setup Steps</h5>
          <div className="space-y-4">
            {authGuide.steps.map((step: any, idx: number) => (
              <Card key={idx} className="border-l-4 border-l-blue-500">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{step.icon}</span>
                        <h6 className="font-semibold">{step.title}</h6>
                      </div>
                      {step.helpLink && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={step.helpLink} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Open Link
                          </a>
                        </Button>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                    <ul className="space-y-1 ml-4">
                      {step.details.map((detail: string, detailIdx: number) => (
                        <li key={detailIdx} className="text-sm flex items-start space-x-2">
                          <span className="text-gray-400 mt-1">•</span>
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Credentials Section */}
        {authGuide.credentials && (
          <div className="space-y-4">
            <h5 className="font-semibold">Required Credentials</h5>
            <div className="grid gap-4">
              {authGuide.credentials.map((cred: any, idx: number) => (
                <Card key={idx} className="bg-gray-50">
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h6 className="font-medium">{cred.label}</h6>
                        {cred.required && (
                          <Badge variant="secondary" className="text-xs">Required</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{cred.description}</p>
                      <div className="text-xs text-gray-500">
                        <strong>Location:</strong> {cred.location}
                      </div>
                      <div className="text-xs bg-white p-2 rounded border font-mono">
                        <strong>Example:</strong> {cred.example}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSetupGuide = (providerName: string) => {
    const provider = getProviderInfo(providerName);
    if (!provider?.setupGuide) return null;

    const guide = provider.setupGuide;

    // For Google Drive, check if we have auth types
    if (providerName === 'google_drive' && provider.authTypes) {
      return (
        <div className="space-y-8">
          {/* Overview */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <h3 className="text-xl font-bold">{guide.title}</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed">{guide.overview}</p>
          </div>

          {/* Authentication Type Selection */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Choose Authentication Method</h4>
            <div className="grid gap-4">
              {provider.authTypes.map((authType, idx) => (
                <Card key={idx} className={`cursor-pointer transition-colors ${
                  selectedAuthType === authType.type 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'hover:border-gray-300'
                }`}
                onClick={() => {
                  setSelectedAuthType(authType.type);
                  form.setValue('authType', authType.type);
                }}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <h5 className="font-semibold">{authType.name}</h5>
                          {authType.recommended && (
                            <Badge variant="default" className="bg-green-100 text-green-800">
                              Recommended
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{authType.description}</p>
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                          <span>Setup: {authType.setupComplexity}</span>
                          <span>Capabilities: {authType.capabilities.join(', ')}</span>
                        </div>
                        {authType.limitations && authType.limitations.length > 0 && (
                          <div className="text-xs text-orange-600">
                            Limitations: {authType.limitations.join(', ')}
                          </div>
                        )}
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        selectedAuthType === authType.type 
                          ? 'border-blue-500 bg-blue-500' 
                          : 'border-gray-300'
                      }`} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Show specific setup guide based on selected auth type */}
          {selectedAuthType && guide.authTypeSelection && guide.authTypeSelection[selectedAuthType] && (
            <div className="space-y-6">
              <hr className="border-gray-200" />
              {renderAuthTypeGuide(guide.authTypeSelection[selectedAuthType])}
            </div>
          )}
        </div>
      );
    }

    // Check if provider supports account types (OneDrive/Dropbox)
    if (provider?.accountTypes && provider.accountTypes.length > 0) {
      return (
        <div className="space-y-6">
          {/* Account Type Selection for OneDrive/Dropbox */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Settings className="h-5 w-5 text-blue-600" />
              <h3 className="text-xl font-bold">Choose Account Type</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Select the type of {provider.label} account you want to connect. Business accounts offer more features but require organizational setup.
            </p>
            
            <div className="grid gap-4">
              {provider.accountTypes.map((accountType: any) => (
                <Card 
                  key={accountType.type}
                  className={`cursor-pointer transition-all border-2 ${
                    selectedAccountType === accountType.type 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'hover:border-gray-300'
                  }`}
                  onClick={() => {
                    setSelectedAccountType(accountType.type);
                    form.setValue('accountType', accountType.type);
                  }}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <h5 className="font-semibold">{accountType.name}</h5>
                          {accountType.recommended && (
                            <Badge variant="default" className="bg-green-100 text-green-800">
                              Recommended
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{accountType.description}</p>
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                          <span>Setup: {accountType.setupComplexity}</span>
                          <span>Capabilities: {accountType.capabilities.join(', ')}</span>
                        </div>
                        {accountType.limitations && accountType.limitations.length > 0 && (
                          <div className="text-xs text-orange-600">
                            Limitations: {accountType.limitations.join(', ')}
                          </div>
                        )}
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        selectedAccountType === accountType.type 
                          ? 'border-blue-500 bg-blue-500' 
                          : 'border-gray-300'
                      }`} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Show setup guide after account type selection */}
          {selectedAccountType && (
            <div className="space-y-6">
              <hr className="border-gray-200" />
              {renderSetupGuide(provider.setupGuide)}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {/* Overview */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-blue-600" />
            <h3 className="text-xl font-bold">{guide.title}</h3>
          </div>
          <p className="text-muted-foreground leading-relaxed">{guide.overview}</p>
          
          <Alert className="border-amber-200 bg-amber-50">
            <HelpCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              <strong>Requirements:</strong>
              <ul className="mt-2 space-y-1">
                {guide.requirements.map((req, idx) => (
                  <li key={idx} className="flex items-start space-x-2">
                    <span className="text-amber-600 mt-1">•</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        </div>

        {/* Step-by-Step Guide */}
        <div className="space-y-6">
          <h4 className="text-lg font-semibold flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Step-by-Step Setup</span>
          </h4>
          
          {guide.steps.map((step, idx) => (
            <Card key={idx} className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-3">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold text-sm">{idx + 1}</span>
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{step.title}</CardTitle>
                    <CardDescription className="text-base">{step.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2">
                  {step.details.map((detail, detailIdx) => (
                    <li key={detailIdx} className="flex items-start space-x-3">
                      <ChevronRight className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{detail}</span>
                    </li>
                  ))}
                </ul>
                {step.helpLink && (
                  <div className="mt-4 pt-3 border-t">
                    <Button variant="outline" size="sm" asChild>
                      <a href={step.helpLink} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Open in New Tab
                      </a>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Credentials Reference */}
        <div className="space-y-6">
          <h4 className="text-lg font-semibold flex items-center space-x-2">
            <Key className="h-5 w-5" />
            <span>Where to Find Your Credentials</span>
          </h4>
          
          <div className="grid gap-4">
            {guide.credentials.map((cred, idx) => (
              <Card key={idx} className="border-l-4 border-l-green-500">
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="font-semibold text-green-700">{cred.label}</h5>
                      <Badge variant="outline" className="text-xs">
                        {cred.field}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{cred.description}</p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Location:</p>
                      <p className="text-sm">{cred.location}</p>
                      {cred.example && (
                        <>
                          <p className="text-xs font-medium text-muted-foreground mb-1 mt-2">Example format:</p>
                          <code className="text-xs bg-background p-1 rounded border break-all">
                            {cred.example}
                          </code>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderConfigurationForm = (providerName: string) => {
    const provider = getProviderInfo(providerName);
    if (!provider) return null;

    return (
      <div className="space-y-6">
        {/* Basic Configuration */}
        <div className="space-y-4">
          <h4 className="font-semibold text-lg">Basic Configuration</h4>
          
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="providerDisplayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display Name</FormLabel>
                  <FormControl>
                    <Input placeholder={`My ${provider.label}`} {...field} />
                  </FormControl>
                  <FormDescription>Friendly name for this configuration</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rootFolderName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Root Folder Name</FormLabel>
                  <FormControl>
                    <Input placeholder="LeadNexus_Documents" {...field} />
                  </FormControl>
                  <FormDescription>Top-level folder to create</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* API Credentials */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-lg">API Credentials</h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowCredentials(!showCredentials)}
            >
              {showCredentials ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showCredentials ? "Hide" : "Show"} Fields
            </Button>
          </div>

          {showCredentials && (
            <Alert className="border-blue-200 bg-blue-50">
              <Key className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-700">
                <strong>Security Notice:</strong> Your credentials are encrypted before storage and never displayed in plain text after saving.
              </AlertDescription>
            </Alert>
          )}

          {/* Google Drive File Upload Option */}
          {showCredentials && selectedProvider === "google_drive" && (
            <div className="border rounded-lg p-4 bg-blue-50">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-sm">Configuration Method</h4>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={configMethod === 'upload' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setConfigMethod('upload')}
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    Upload JSON
                  </Button>
                  <Button
                    type="button"
                    variant={configMethod === 'manual' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setConfigMethod('manual')}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Manual Entry
                  </Button>
                </div>
              </div>

              {configMethod === 'upload' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Upload Service Account JSON File
                    </label>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileUpload}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {fileUploadStatus && (
                      <p className={`text-sm mt-2 ${fileUploadStatus.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                        {fileUploadStatus.message}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* OAuth Integration for Google Drive */}
          {showCredentials && selectedProvider === "google_drive" && selectedAuthType === "oauth" && (
            <div className="space-y-6">
              <Alert className="border-blue-200 bg-blue-50">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  OAuth authentication allows LeadNexus to access your personal Google Drive account with your permission. 
                  Perfect for small teams or personal use.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <Alert className="border-blue-200 bg-blue-50">
                  <Info className="h-4 w-4 text-blue-600" />
                  <AlertTitle className="text-blue-800">Redirect URI for Google Cloud Console</AlertTitle>
                  <AlertDescription className="text-blue-700">
                    <div className="mt-2">
                      <p className="text-sm mb-2">Use this exact URL in your OAuth client configuration:</p>
                      <div className="bg-white border rounded p-2 font-mono text-sm flex items-center justify-between">
                        <span className="text-blue-800 font-medium">{window.location.origin}/auth/google/callback</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-blue-600 hover:text-blue-800"
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/auth/google/callback`);
                          }}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-xs mt-1 text-blue-600">This URL automatically updates with your current environment.</p>
                    </div>
                  </AlertDescription>
                </Alert>

                <FormField
                  control={form.control}
                  name="apiCredentials.clientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client ID</FormLabel>
                      <FormControl>
                        <Input placeholder="123456789012-abc123def456.apps.googleusercontent.com" {...field} />
                      </FormControl>
                      <FormDescription>OAuth 2.0 Client ID from Google Cloud Console</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="apiCredentials.clientSecret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Secret</FormLabel>
                      <FormControl>
                        <Input 
                          type={showCredentials ? "text" : "password"}
                          placeholder="GOCSPX-abc123def456..."
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>OAuth 2.0 Client Secret from Google Cloud Console</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="apiCredentials.redirectUri"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Redirect URI</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="http://localhost:5000/auth/google/callback"
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Current environment redirect URI: <strong>{window.location.origin}/auth/google/callback</strong>
                        <br />Use this exact URL in your Google Cloud Console OAuth client configuration.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* OAuth Flow Button */}
                <div className="pt-4">
                  <Button 
                    type="button"
                    onClick={handleOAuthFlow}
                    className="w-full"
                    disabled={!form.getValues('apiCredentials.clientId') || 
                             !form.getValues('apiCredentials.clientSecret') || 
                             !form.getValues('apiCredentials.redirectUri')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Start OAuth Authentication
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    This will open Google's authentication page in a new window
                  </p>
                </div>

                {oauthTokens && (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      <strong>OAuth Authentication Successful!</strong><br />
                      Connected to: {oauthTokens.userEmail}<br />
                      You can now test the connection and save this configuration.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Manual token entry for OAuth callback */}
                <div className="space-y-4">
                  <div className="border-t pt-4">
                    <h5 className="font-medium mb-2">Manual Token Entry (Alternative)</h5>
                    <p className="text-sm text-muted-foreground mb-3">
                      If the OAuth flow doesn't work, you can manually enter the authorization code from Google's consent page.
                    </p>
                    
                    <div className="flex space-x-2">
                      <Input
                        placeholder="4/0Adeu5BW..."
                        id="authCode"
                        className="flex-1"
                      />
                      <Button 
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const authCode = (document.getElementById('authCode') as HTMLInputElement)?.value;
                          if (authCode) {
                            handleOAuthCallback(authCode);
                          }
                        }}
                      >
                        Exchange Code
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Standard credential fields for non-OAuth or other providers */}
          {showCredentials && (selectedProvider !== "google_drive" || (selectedProvider === "google_drive" && selectedAuthType !== "oauth") || configMethod === 'manual') && provider?.setupGuide?.credentials?.map((cred) => (
            <FormField
              key={cred.field}
              control={form.control}
              name={`apiCredentials.${cred.field}` as any}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center space-x-2">
                    <span>{cred.label}</span>
                    <Badge variant="outline" className="text-xs">{cred.field}</Badge>
                  </FormLabel>
                  <FormControl>
                    {cred.field === 'privateKey' ? (
                      <Textarea 
                        placeholder={cred.example} 
                        className="min-h-[100px] font-mono text-xs"
                        {...field} 
                      />
                    ) : (
                      <Input 
                        type={cred.field.toLowerCase().includes('secret') || cred.field.toLowerCase().includes('password') ? 'password' : 'text'}
                        placeholder={cred.example} 
                        {...field} 
                      />
                    )}
                  </FormControl>
                  <FormDescription>{cred.description}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
        </div>

        {/* Settings */}
        <div className="space-y-4">
          <h4 className="font-semibold text-lg">Settings</h4>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-0.5">
                <FormLabel>Active Provider</FormLabel>
                <FormDescription>Enable this provider for document storage</FormDescription>
              </div>
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                )}
              />
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-0.5">
                <FormLabel>Primary Provider</FormLabel>
                <FormDescription>Use as the default provider for new documents</FormDescription>
              </div>
              <FormField
                control={form.control}
                name="isPrimary"
                render={({ field }) => (
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                )}
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-2 pt-6 border-t">
          <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Save Configuration
              </>
            )}
          </Button>
        </div>
      </div>
    );
  };

  const renderProviderSpecificFields = (providerName: string) => {
    // This function is now deprecated in favor of the integrated configuration form
    // All provider-specific functionality is now handled in the main configuration form
    return null;
  };

  const getConnectionStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Connected</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      case 'testing':
        return <Badge className="bg-yellow-100 text-yellow-800"><RefreshCw className="h-3 w-3 mr-1 animate-spin" />Testing</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800"><AlertTriangle className="h-3 w-3 mr-1" />Not Tested</Badge>;
    }
  };

  const handleProviderChange = (providerName: string) => {
    setSelectedProvider(providerName);
    setSelectedAuthType("");
    setSelectedAccountType("");
    const provider = getProviderInfo(providerName);
    if (provider) {
      form.setValue("providerName", providerName);
      form.setValue("providerDisplayName", provider.label);
      form.setValue("authType", "");
      form.setValue("accountType", "");
    }
  };

  const onSubmit = async (data: CloudStorageFormData) => {
    setIsLoading(true);
    try {
      console.log("Saving configuration:", data);
      
      const response = await fetch('/api/document-management/cloud-storage-configurations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save configuration');
      }

      const newConfiguration = await response.json();
      setConfigurations(prev => [...prev, newConfiguration]);
      setIsDialogOpen(false);
      form.reset();
      setSelectedProvider("");
    } catch (error) {
      console.error("Error saving configuration:", error);
      // You could add a toast notification here
    } finally {
      setIsLoading(false);
    }
  };

  const testConnection = async (configId: number) => {
    setTestingConnection(configId);
    try {
      console.log("Testing connection for config:", configId);
      
      const response = await fetch(`/api/document-management/cloud-storage-configurations/${configId}/test-connection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      
      if (response.ok) {
        // Update the configuration with the test result
        setConfigurations(prev => 
          prev.map(config => 
            config.id === configId 
              ? { ...config, connectionStatus: result.status, lastTestedAt: new Date().toISOString() }
              : config
          )
        );
      } else {
        console.error("Connection test failed:", result.error);
      }
    } catch (error) {
      console.error("Error testing connection:", error);
    } finally {
      setTestingConnection(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Cloud Storage Providers</h2>
          <p className="text-muted-foreground">
            Configure cloud storage providers for document management
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Provider
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-5xl h-[95vh] flex flex-col">
            <DialogHeader className="pb-6 border-b flex-shrink-0">
              <DialogTitle className="text-2xl font-bold flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Cloud className="h-6 w-6 text-blue-600" />
                </div>
                <span>Add Cloud Storage Provider</span>
              </DialogTitle>
              <DialogDescription className="text-base text-muted-foreground">
                Connect your cloud storage to enable enterprise document management with secure API integration
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-1 min-h-0">
              {/* Left Sidebar - Provider Selection */}
              <div className="w-80 border-r bg-muted/30 flex flex-col">
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Select Provider</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Choose your cloud storage provider to begin setup
                    </p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="space-y-2">
                    {CLOUD_PROVIDERS.filter(provider => !provider.disabled).map((provider) => (
                      <button
                        key={provider.value}
                        type="button"
                        onClick={() => handleProviderChange(provider.value)}
                        className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                          selectedProvider === provider.value 
                            ? 'border-blue-500 bg-blue-50 shadow-sm' 
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl">{provider.icon}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{provider.label}</div>
                            <div className="text-xs text-muted-foreground line-clamp-2">
                              {provider.description}
                            </div>
                          </div>
                          {selectedProvider === provider.value && (
                            <CheckCircle className="h-5 w-5 text-blue-600" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Content Area */}
              <div className="flex-1 flex flex-col">
                {!selectedProvider ? (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center space-y-4">
                      <Cloud className="h-16 w-16 text-muted-foreground mx-auto" />
                      <div>
                        <h3 className="text-lg font-semibold mb-2">Select a Cloud Provider</h3>
                        <p className="text-muted-foreground">
                          Choose a provider from the left to begin configuration
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="border-b p-6 flex-shrink-0">
                      <div className="flex items-center space-x-3">
                        <div className="text-3xl">{getProviderInfo(selectedProvider)?.icon}</div>
                        <div>
                          <h3 className="text-xl font-bold">{getProviderInfo(selectedProvider)?.label}</h3>
                          <p className="text-muted-foreground">{getProviderInfo(selectedProvider)?.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col min-h-0">
                      <Tabs defaultValue="guide" className="flex-1 flex flex-col min-h-0">
                        <div className="border-b px-6 flex-shrink-0">
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="guide" className="flex items-center space-x-2">
                              <BookOpen className="h-4 w-4" />
                              <span>Setup Guide</span>
                            </TabsTrigger>
                            <TabsTrigger value="config" className="flex items-center space-x-2">
                              <Key className="h-4 w-4" />
                              <span>Configuration</span>
                            </TabsTrigger>
                          </TabsList>
                        </div>

                        <TabsContent value="guide" className="flex-1 overflow-y-auto mt-0 data-[state=active]:flex data-[state=active]:flex-col">
                          <div className="p-6 space-y-6">
                            {renderSetupGuide(selectedProvider)}
                          </div>
                        </TabsContent>

                        <TabsContent value="config" className="flex-1 overflow-y-auto mt-0 data-[state=active]:flex data-[state=active]:flex-col">
                          <div className="p-6">
                            <Form {...form}>
                              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                {renderConfigurationForm(selectedProvider)}
                              </form>
                            </Form>
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Existing Configurations */}
      {configurations.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Cloud className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Storage Providers Configured</h3>
            <p className="text-muted-foreground mb-4">
              Add your first cloud storage provider to start managing documents
            </p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Provider
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {configurations.map((config) => (
            <Card key={config.id} className="relative">
              {config.isPrimary && (
                <div className="absolute top-3 right-3">
                  <Badge className="bg-yellow-100 text-yellow-800">
                    <Star className="h-3 w-3 mr-1" />
                    Primary
                  </Badge>
                </div>
              )}
              
              <CardHeader>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Cloud className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{getProviderDisplayName(config)}</CardTitle>
                    <CardDescription>{getProviderInfo(config.providerName)?.description || 'Cloud storage provider'}</CardDescription>
                  </div>
                  {getConnectionStatusBadge(config.connectionStatus)}
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium text-muted-foreground">Provider</p>
                    <p>{getProviderDisplayName(config)}</p>
                  </div>
                  <div>
                    <p className="font-medium text-muted-foreground">Root Folder</p>
                    <p>{config.rootFolderName || 'Not Set'}</p>
                  </div>
                  <div>
                    <p className="font-medium text-muted-foreground">Last Sync</p>
                    <p>{config.lastSyncAt ? new Date(config.lastSyncAt).toLocaleDateString() : "Never"}</p>
                  </div>
                  <div>
                    <p className="font-medium text-muted-foreground">Status</p>
                    <p className="capitalize">{config.connectionStatus || 'not tested'}</p>
                  </div>
                </div>

                {config.lastErrorMessage && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      {config.lastErrorMessage}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-between items-center pt-2">
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTestConnection(config.id)}
                      disabled={testingConnection === config.id}
                    >
                      {testingConnection === config.id ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 mr-2" />
                      )}
                      Test Connection
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedProvider(config.providerName);
                        // Load existing config data into form
                        form.setValue("providerName", config.providerName);
                        form.setValue("providerDisplayName", config.providerDisplayName);
                        form.setValue("isActive", config.isActive);
                        form.setValue("isPrimary", config.isPrimary);
                        form.setValue("rootFolderName", config.rootFolderName);
                        form.setValue("apiCredentials", config.apiCredentials || {});
                        setIsDialogOpen(true);
                      }}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Configure
                    </Button>
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-destructive hover:text-destructive"
                    onClick={async () => {
                      try {
                        const response = await fetch(`/api/document-management/cloud-storage-configurations/${config.id}`, {
                          method: 'DELETE'
                        });
                        if (response.ok) {
                          // Reload configurations
                          const configsResponse = await fetch('/api/document-management/cloud-storage-configurations');
                          if (configsResponse.ok) {
                            const data = await configsResponse.json();
                            setConfigurations(data);
                          }
                        }
                      } catch (error) {
                        console.error("Error deleting configuration:", error);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Connection Test Result Dialog */}
      <Dialog open={showConnectionDialog} onOpenChange={setShowConnectionDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {connectionResult?.success ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              <span>Connection Test Result</span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {connectionResult?.success ? (
              <div className="space-y-4">
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    <strong>Success!</strong> {connectionResult.message}
                  </AlertDescription>
                </Alert>
                
                {connectionResult.limitation && (
                  <Alert className="border-blue-200 bg-blue-50">
                    <Info className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                      <div className="space-y-2">
                        <div className="font-medium">Google Drive Service Account Limitation</div>
                        <div className="text-sm">{connectionResult.limitation.message}</div>
                        <div className="text-sm font-medium">Solution: {connectionResult.limitation.solution}</div>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {connectionResult.needsRootFolder ? (
                  <div className="space-y-4">
                    <Alert className="border-yellow-200 bg-yellow-50">
                      <AlertTriangle className="h-4 w-4 text-yellow-600" />
                      <AlertDescription className="text-yellow-800">
                        <strong>Root Folder Missing:</strong> {connectionResult.details?.suggestion}
                      </AlertDescription>
                    </Alert>
                    
                    <div className="border rounded-lg p-4 bg-blue-50">
                      <h4 className="font-semibold mb-3 text-blue-900">Create Document Folder Structure</h4>
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-blue-800">Root Folder Name</label>
                          <Input
                            value={newRootFolderName}
                            onChange={(e) => setNewRootFolderName(e.target.value)}
                            placeholder={connectionResult.suggestedRootFolderName || "LeadNexus_Documents"}
                            className="bg-white border-blue-200"
                          />
                          <p className="text-xs text-blue-600">
                            This will create a main folder with subfolders: Leads, Accounts, Products, Templates
                          </p>
                        </div>
                        <Button
                          onClick={() => handleCreateFolderStructure(selectedConfig!.id)}
                          disabled={isCreatingStructure || !newRootFolderName.trim()}
                          className="w-full bg-blue-600 hover:bg-blue-700"
                        >
                          {isCreatingStructure ? (
                            <>
                              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                              Creating Folder Structure...
                            </>
                          ) : (
                            <>
                              <Plus className="mr-2 h-4 w-4" />
                              Create Folder Structure
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : connectionResult.folderStructure && (
                  <div className="space-y-3">
                    <h4 className="font-semibold">Folder Structure</h4>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 font-medium">
                          <FileText className="h-4 w-4" />
                          <span>/{connectionResult.folderStructure.rootFolder}</span>
                        </div>
                        {connectionResult.folderStructure.folders?.map((folder: any, idx: number) => (
                          <div key={idx} className="ml-6 space-y-1">
                            <div className="flex items-center space-x-2 text-sm">
                              <ChevronRight className="h-3 w-3" />
                              <span>{folder.name}</span>
                              <Badge variant="outline" className="text-xs">
                                {folder.fileCount} files
                              </Badge>
                            </div>
                            {folder.fileCount > 0 && (
                              <div className="ml-5 text-xs text-muted-foreground">
                                ✓ Sample files created - search for "README_{folder.name}.txt" in your Drive
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                {connectionResult.storageInfo && (
                  <div className="space-y-3">
                    <h4 className="font-semibold">Storage Information</h4>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="font-medium text-muted-foreground">Total Space</p>
                        <p>{connectionResult.storageInfo.totalSpace}</p>
                      </div>
                      <div>
                        <p className="font-medium text-muted-foreground">Used Space</p>
                        <p>{connectionResult.storageInfo.usedSpace}</p>
                      </div>
                      <div>
                        <p className="font-medium text-muted-foreground">Available</p>
                        <p>{connectionResult.storageInfo.availableSpace}</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {connectionResult.permissions && (
                  <div className="space-y-3">
                    <h4 className="font-semibold">Permissions</h4>
                    <div className="flex space-x-2">
                      {connectionResult.permissions.map((permission: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="capitalize">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Connection Failed:</strong> {connectionResult?.error}
                  </AlertDescription>
                </Alert>
                
                {connectionResult?.details && (
                  <div className="space-y-3">
                    {connectionResult.details.missingFields && (
                      <div>
                        <h4 className="font-semibold text-red-600">Missing Required Fields:</h4>
                        <ul className="list-disc list-inside space-y-1 text-sm ml-4">
                          {connectionResult.details.missingFields.map((field: string, idx: number) => (
                            <li key={idx}>{field}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {connectionResult.details.issue && (
                      <div>
                        <h4 className="font-semibold text-red-600">Issue:</h4>
                        <p className="text-sm">{connectionResult.details.issue}</p>
                      </div>
                    )}
                    
                    {connectionResult.details.suggestion && (
                      <div>
                        <h4 className="font-semibold text-blue-600">Suggestion:</h4>
                        <p className="text-sm">{connectionResult.details.suggestion}</p>
                      </div>
                    )}
                    
                    {connectionResult.details.requiresRootFolder && (
                      <div className="pt-4">
                        <Button 
                          onClick={() => {
                            setRootFolderInput("LeadNexus_Documents");
                            setShowConnectionDialog(false);
                            setShowRootFolderPrompt(true);
                          }}
                          className="w-full"
                        >
                          Set Root Folder Now
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="flex justify-end">
            <Button onClick={() => setShowConnectionDialog(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Root Folder Setup Prompt */}
      <Dialog open={showRootFolderPrompt} onOpenChange={setShowRootFolderPrompt}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <span>Set Root Folder</span>
            </DialogTitle>
            <DialogDescription>
              A root folder is required for document storage. This folder will be created in your cloud storage to organize all LeadNexus documents.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Root Folder Name</label>
              <Input
                value={rootFolderInput}
                onChange={(e) => setRootFolderInput(e.target.value)}
                placeholder="LeadNexus_Documents"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                This folder will be created in your cloud storage root directory.
              </p>
            </div>
          </div>
          
          <div className="flex justify-end space-x-2">
            <Button 
              variant="outline" 
              onClick={() => setShowRootFolderPrompt(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={async () => {
                if (currentConfigId && rootFolderInput.trim()) {
                  try {
                    // Update the configuration with root folder
                    const response = await fetch(`/api/document-management/cloud-storage-configurations/${currentConfigId}`, {
                      method: 'PUT',
                      headers: {
                        'Content-Type': 'application/json'
                      },
                      body: JSON.stringify({
                        rootFolderName: rootFolderInput.trim()
                      })
                    });
                    
                    if (response.ok) {
                      // Reload configurations
                      const configsResponse = await fetch('/api/document-management/cloud-storage-configurations');
                      if (configsResponse.ok) {
                        const data = await configsResponse.json();
                        setConfigurations(data);
                      }
                      setShowRootFolderPrompt(false);
                      // Retry connection test
                      handleTestConnection(currentConfigId);
                    }
                  } catch (error) {
                    console.error("Error updating root folder:", error);
                  }
                }
              }}
              disabled={!rootFolderInput.trim()}
            >
              Set Folder & Test Again
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}