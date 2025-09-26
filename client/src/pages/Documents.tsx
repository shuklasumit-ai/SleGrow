import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRBACPermissions } from "@/hooks/useRBACPermissions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UploadDocumentDialog } from "@/components/documents/UploadDocumentDialog";
import DocumentViewModal from "@/components/documents/DocumentViewModal";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { 
  FileText, 
  Upload, 
  Download, 
  Eye, 
  Share,
  Trash2,
  Search,
  Filter,
  FolderOpen,
  Calendar,
  User,
  Tag,
  Grid,
  List,
  Plus,
  Settings,
  AlertTriangle,
  Cloud,
  CheckCircle,
  RefreshCw,
  Folder,
  ChevronRight,
  ChevronDown,
  Target,
  Building,
  Package,
  LayoutTemplate,
  Building2,
  History
} from "lucide-react";

interface Document {
  id: number;
  name: string;
  originalName: string;
  description?: string;
  fileType: string;
  fileSize: number;
  taxonomyName: string;
  linkedEntityType?: string;
  linkedEntityName?: string;
  createdAt: string;
  createdByName: string;
  status: string;
  tags?: string[];
  cloudFileId?: string;
  cloudFileUrl?: string;
  downloadUrl?: string;
  // Version Control (Phase 1)
  versionNumber?: number;
  versionLabel?: string;
  isCurrentVersion?: boolean;
  parentDocumentId?: number;
  versionCreatedBy?: number;
  versionNotes?: string;
  versionCreatedAt?: string;
}

interface DocumentCategory {
  id: number;
  name: string;
  icon: string;
  color: string;
  documentCount: number;
  description?: string;
}

interface TaxonomyNode {
  id: number;
  name: string;
  description?: string;
  parentId?: number;
  level: number;
  path: string;
  icon: string;
  color: string;
  documentCount: number;
  isSystemProtected: boolean;
  linkedEntityTypes: string[];
  children?: TaxonomyNode[];
}

export default function Documents() {
  const queryClient = useQueryClient();
  const { checkPermission } = useRBACPermissions();
  const [activeTab, setActiveTab] = useState("library");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedEntityType, setSelectedEntityType] = useState<string>("all");
  const [storageAvailable, setStorageAvailable] = useState(false);
  const [primaryProvider, setPrimaryProvider] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<number>>(new Set());
  const [isCheckingStorage, setIsCheckingStorage] = useState(true);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<Document | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [versionHistoryDocument, setVersionHistoryDocument] = useState<Document | null>(null);
  const [documentVersions, setDocumentVersions] = useState<Document[]>([]);
  const [uploadVersionDocument, setUploadVersionDocument] = useState<Document | null>(null);

  // Use React Query for documents
  const { data: documents = [], isLoading: loading } = useQuery({
    queryKey: ['/api/document-management/documents'],
    queryFn: async () => {
      const response = await fetch('/api/document-management/documents');
      if (!response.ok) {
        throw new Error('Failed to fetch documents');
      }
      return response.json();
    }
  });

  // Fetch taxonomy data for folder structure
  const { data: taxonomyData = [], isLoading: taxonomyLoading } = useQuery({
    queryKey: ['/api/document-management/document-taxonomy'],
    queryFn: async () => {
      const response = await fetch('/api/document-management/document-taxonomy');
      if (!response.ok) {
        throw new Error('Failed to fetch taxonomy data');
      }
      return response.json();
    }
  });

  // Transform flat taxonomy data to hierarchical structure
  const buildTaxonomyHierarchy = (items: any[]): TaxonomyNode[] => {
    const itemMap = new Map();
    const rootItems: TaxonomyNode[] = [];

    // First pass: create all items
    items.forEach(item => {
      const node: TaxonomyNode = {
        id: item.id,
        name: item.name,
        description: item.description,
        parentId: item.parentId,
        level: item.level,
        path: item.path,
        icon: item.icon || 'folder',
        color: item.color || 'blue',
        documentCount: item.documentCount || 0,
        isSystemProtected: item.isSystemProtected || false,
        linkedEntityTypes: item.linkedEntityTypes || [],
        children: []
      };
      itemMap.set(item.id, node);
    });

    // Second pass: build hierarchy
    items.forEach(item => {
      const node = itemMap.get(item.id);
      if (item.parentId && itemMap.has(item.parentId)) {
        const parent = itemMap.get(item.parentId);
        parent.children.push(node);
      } else {
        rootItems.push(node);
      }
    });

    return rootItems;
  };

  const taxonomyTree = buildTaxonomyHierarchy(taxonomyData.filter((item: any) => item.isActive !== false));

  useEffect(() => {
    checkStorageAvailability();
  }, []);

  const checkStorageAvailability = async () => {
    try {
      const response = await fetch('/api/document-management/cloud-storage-configurations');
      if (response.ok) {
        const configs = await response.json();
        // Look for any connected provider (primary or not)
        const connectedProvider = configs.find((config: any) => 
          config.connectionStatus === 'connected' && config.isActive
        );
        
        if (connectedProvider) {
          setStorageAvailable(true);
          setPrimaryProvider(connectedProvider.providerDisplayName);
        } else {
          setStorageAvailable(false);
        }
      }
    } catch (error) {
      console.error('Error checking storage availability:', error);
      setStorageAvailable(false);
    } finally {
      setIsCheckingStorage(false);
    }
  };



  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Check RBAC permissions before allowing upload
    const createPermission = checkPermission('/documents', 'create');
    if (!createPermission.hasPermission) {
      console.warn('Upload blocked: No create permission for documents');
      return;
    }

    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    
    // Process each file
    Array.from(files).forEach(async (file) => {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', selectedCategory);
        formData.append('entityType', selectedEntityType);
        
        const response = await fetch('/api/document-management/upload', {
          method: 'POST',
          body: formData
        });
        
        if (response.ok) {
          // Invalidate the documents query to refresh the list
          queryClient.invalidateQueries({ queryKey: ['/api/document-management/documents'] });
        }
      } catch (error) {
        console.error('Error uploading file:', error);
      }
    });
    
    setIsUploading(false);
    // Clear the input
    event.target.value = '';
  };

  // Sample data for when storage is not available - keeping minimal for demo
  const sampleDocuments = [
    {
      id: 1,
      name: "Customer_Contract_ACME_Corp_2024",
      originalName: "ACME Corporation Service Agreement.pdf",
      description: "Service agreement for ACME Corp implementation",
      fileType: "pdf",
      fileSize: 2048576,
      taxonomyName: "Customer Documents / Contracts",
      linkedEntityType: "account",
      linkedEntityName: "ACME Corporation",
      createdAt: "2024-01-15T10:30:00Z",
      createdByName: "John Smith",
      status: "active",
      tags: ["contract", "legal", "2024"]
    },
    {
      id: 2,
      name: "Sales_Proposal_TechFlow_Q1",
      originalName: "TechFlow Solutions Proposal Q1 2024.docx",
      description: "Q1 sales proposal for TechFlow Solutions",
      fileType: "docx",
      fileSize: 1024000,
      taxonomyName: "Customer Documents / Proposals",
      linkedEntityType: "opportunity",
      linkedEntityName: "TechFlow Q1 Implementation",
      createdAt: "2024-01-10T14:20:00Z",
      createdByName: "Sarah Johnson",
      status: "active",
      tags: ["proposal", "sales", "q1"]
    },
    {
      id: 3,
      name: "Company_Policy_Remote_Work",
      originalName: "Remote Work Policy 2024.pdf",
      description: "Updated remote work policy guidelines",
      fileType: "pdf",
      fileSize: 512000,
      taxonomyName: "Internal Documents / Policies",
      linkedEntityType: undefined,
      linkedEntityName: undefined,
      createdAt: "2024-01-05T09:15:00Z",
      createdByName: "HR Department",
      status: "active",
      tags: ["policy", "hr", "remote"]
    }
  ];

  // Use sample documents if storage is not available, otherwise use real documents
  // Filter to show only current versions in main display to prevent clutter
  const allDocuments = storageAvailable ? documents : sampleDocuments;
  
  // Show documents that are either standalone (no parentDocumentId) OR explicitly marked as current
  const displayDocuments = allDocuments.filter(doc => {
    // If document has no parent, it's a standalone document - show it
    if (!doc.parentDocumentId) return true;
    
    // If document has a parent, only show if it's marked as current version
    return doc.isCurrentVersion === true;
  });



  // Extract unique categories from taxonomy tree and documents
  const getAvailableCategories = (): string[] => {
    const categoriesSet = new Set<string>();
    
    // Extract from taxonomy tree
    const extractFromTree = (nodes: TaxonomyNode[], parentPath = '') => {
      nodes.forEach(node => {
        const currentPath = parentPath ? `${parentPath} / ${node.name}` : node.name;
        categoriesSet.add(currentPath);
        if (node.children && node.children.length > 0) {
          extractFromTree(node.children, currentPath);
        }
      });
    };
    
    if (taxonomyTree.length > 0) {
      extractFromTree(taxonomyTree);
    }
    
    // Also extract from existing documents if taxonomy is not loaded
    if (categoriesSet.size === 0 && displayDocuments.length > 0) {
      displayDocuments.forEach(doc => {
        if (doc.taxonomyName) {
          // Add both full path and parent categories
          const parts = doc.taxonomyName.split(' / ');
          let currentPath = '';
          parts.forEach(part => {
            currentPath = currentPath ? `${currentPath} / ${part}` : part;
            categoriesSet.add(currentPath);
          });
        }
      });
    }
    
    return Array.from(categoriesSet).sort();
  };
  
  const availableCategories = getAvailableCategories();

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileTypeColor = (fileType: string): string => {
    const colors: Record<string, string> = {
      pdf: "bg-red-100 text-red-800",
      docx: "bg-blue-100 text-blue-800",
      xlsx: "bg-green-100 text-green-800",
      pptx: "bg-orange-100 text-orange-800",
      txt: "bg-gray-100 text-gray-800",
      default: "bg-gray-100 text-gray-800"
    };
    return colors[fileType?.toLowerCase() || 'default'] || colors.default;
  };

  // Helper function to get icon for taxonomy nodes
  const getTaxonomyIcon = (iconName: string, size: string = "h-4 w-4") => {
    const iconMap: Record<string, any> = {
      'target': Target,
      'building': Building,
      'package': Package,
      'layout-template': LayoutTemplate,
      'building2': Building2,
      'folder': Folder,
      'folder-open': FolderOpen
    };
    const IconComponent = iconMap[iconName] || Folder;
    return <IconComponent className={size} />;
  };

  // Toggle folder expansion
  const toggleFolder = (folderId: number) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  // Filter documents by selected folder
  const getDocumentsForFolder = (folderId: number | null): Document[] => {
    if (!folderId) return displayDocuments;
    
    const selectedNode = findNodeById(taxonomyTree, folderId);
    if (!selectedNode) return [];
    
    // Get all descendant paths for this node
    const getAllDescendantPaths = (node: TaxonomyNode): string[] => {
      const paths = [node.path];
      if (node.children) {
        node.children.forEach(child => {
          paths.push(...getAllDescendantPaths(child));
        });
      }
      return paths;
    };
    
    const relevantPaths = getAllDescendantPaths(selectedNode);
    // Apply the same current version filtering for folder documents
    return displayDocuments.filter(doc => 
      relevantPaths.some(path => doc.taxonomyName.includes(path))
    );
  };

  // Helper to find node by ID
  const findNodeById = (nodes: TaxonomyNode[], id: number): TaxonomyNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  // Document action handlers
  const handleDocumentView = (document: Document) => {
    setSelectedDocument(document);
    setShowViewModal(true);
  };

  const handleDocumentDownload = async (document: Document) => {
    try {
      const downloadUrl = document.downloadUrl || `https://drive.google.com/uc?id=${document.cloudFileId}&export=download`;
      window.open(downloadUrl, '_blank');
    } catch (error) {
      console.error('Error downloading document:', error);
    }
  };

  const handleDocumentShare = async (document: Document) => {
    try {
      const shareUrl = document.cloudFileUrl || `https://drive.google.com/file/d/${document.cloudFileId}/view`;
      await navigator.clipboard.writeText(shareUrl);
      // Could add toast notification here
    } catch (error) {
      console.error('Error sharing document:', error);
    }
  };

  const handleDocumentDelete = (document: Document) => {
    // Check RBAC permissions before allowing delete
    const deletePermission = checkPermission('/documents', 'delete');
    if (!deletePermission.hasPermission) {
      console.warn('Delete blocked: No delete permission for documents');
      return;
    }

    setDocumentToDelete(document);
    setShowDeleteDialog(true);
  };

  const handleUploadNewVersion = (document: Document) => {
    // Check RBAC permissions before allowing version upload
    const updatePermission = checkPermission('/documents', 'update');
    if (!updatePermission.hasPermission) {
      console.warn('Version upload blocked: No update permission for documents');
      return;
    }

    setUploadVersionDocument(document);
    setShowUploadDialog(true);
  };

  const confirmDeleteDocument = async () => {
    if (!documentToDelete) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/document-management/documents/${documentToDelete.id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        queryClient.invalidateQueries({ queryKey: ['/api/document-management/documents'] });
        setShowDeleteDialog(false);
        setDocumentToDelete(null);
      } else {
        throw new Error('Failed to delete document');
      }
    } catch (error) {
      console.error('Error deleting document:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewVersionHistory = async (document: Document) => {
    setVersionHistoryDocument(document);
    try {
      const response = await fetch(`/api/document-management/documents/${document.id}/versions`);
      if (response.ok) {
        const versions = await response.json();
        setDocumentVersions(versions);
        setShowVersionHistory(true);
      } else {
        throw new Error('Failed to fetch version history');
      }
    } catch (error) {
      console.error('Error fetching version history:', error);
      // Show empty versions if error
      setDocumentVersions([]);
      setShowVersionHistory(true);
    }
  };

  // Folder Tree Node Component
  const TreeNode = ({ node, level = 0 }: { node: TaxonomyNode; level?: number }) => {
    const isExpanded = expandedFolders.has(node.id);
    const isSelected = selectedFolderId === node.id;
    const hasChildren = node.children && node.children.length > 0;
    
    return (
      <div className="select-none">
        <div
          className={`
            flex items-center px-2 py-1.5 rounded cursor-pointer transition-colors
            ${isSelected ? 'bg-blue-100 text-blue-900' : 'hover:bg-muted'}
          `}
          style={{ paddingLeft: `${level * 20 + 8}px` }}
          onClick={() => {
            setSelectedFolderId(node.id);
            if (hasChildren) {
              toggleFolder(node.id);
            }
          }}
        >
          <div className="flex items-center space-x-2 flex-1 min-w-0">
            {hasChildren && (
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 hover:bg-transparent"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFolder(node.id);
                }}
              >
                {isExpanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
              </Button>
            )}
            {!hasChildren && <div className="w-4" />}
            
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              {getTaxonomyIcon(node.icon, "h-4 w-4")}
              <span className="text-sm font-medium truncate">{node.name}</span>
              {node.documentCount > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {node.documentCount}
                </Badge>
              )}
              {node.isSystemProtected && (
                <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
                  Protected
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => (
              <TreeNode key={child.id} node={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };
  
  const filteredDocuments = displayDocuments.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.originalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === "all" || doc.taxonomyName.includes(selectedCategory);
    const matchesEntityType = selectedEntityType === "all" || doc.linkedEntityType === selectedEntityType;
    
    return matchesSearch && matchesCategory && matchesEntityType;
  });

  const DocumentCard = ({ document }: { document: Document }) => (
    <Card className="hover:shadow-md transition-all duration-200 h-full flex flex-col overflow-hidden">
      <CardContent className="p-0 flex-1 flex flex-col">
        {/* Main Content Area */}
        <div className="p-4 flex-1 flex flex-col">
          {/* Header Row with File Type, Version, and Actions */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2 min-w-0 flex-1">
              <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              <Badge className={`${getFileTypeColor(document.fileType)} flex-shrink-0 text-xs font-medium`}>
                {document.fileType.toUpperCase()}
              </Badge>
              
              {/* Show version number only - v2, v3, etc. */}
              {document.versionNumber && document.versionNumber > 1 && (
                <Badge variant="outline" className="flex-shrink-0 text-xs bg-blue-50 text-blue-700 border-blue-200">
                  v{document.versionNumber}
                </Badge>
              )}
            </div>
            
            {/* Action Buttons - Top Right with Icons Only */}
            <div className="flex space-x-1 flex-shrink-0">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleDocumentView(document)}
                className="h-7 w-7 p-0 hover:bg-gray-100"
                title="View Document"
              >
                <Eye className="h-3.5 w-3.5" />
              </Button>
              {checkPermission('/documents', 'update').hasPermission && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleUploadNewVersion(document)}
                  className="h-7 w-7 p-0 hover:bg-blue-50 text-blue-600"
                  title="Upload New Version"
                >
                  <Upload className="h-3.5 w-3.5" />
                </Button>
              )}
              {checkPermission('/documents', 'delete').hasPermission && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleDocumentDelete(document)}
                  className="h-7 w-7 p-0 text-destructive hover:bg-red-50"
                  title="Delete Document"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
          
          {/* Document Title */}
          <div className="flex-1 flex flex-col">
            <h3 className="font-semibold text-sm mb-2 leading-tight line-clamp-2" title={document.originalName}>
              {document.originalName}
            </h3>
            
            {/* Description */}
            {document.description && (
              <p className="text-xs text-muted-foreground mb-3 line-clamp-2 leading-relaxed" title={document.description}>
                {document.description}
              </p>
            )}
            
            <div className="space-y-2 text-xs text-muted-foreground flex-1">
              <div className="flex items-center space-x-1">
                <FolderOpen className="h-3 w-3 flex-shrink-0" />
                <span className="truncate" title={document.taxonomyName}>{document.taxonomyName}</span>
              </div>
              
              {document.linkedEntityName && (
                <div className="flex items-center space-x-1">
                  <Tag className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate" title={document.linkedEntityName}>{document.linkedEntityName}</span>
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1 min-w-0 flex-1">
                  <User className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate">{document.createdByName}</span>
                </div>
                <span className="flex-shrink-0 ml-2">{formatFileSize(document.fileSize)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  <Calendar className="h-3 w-3 flex-shrink-0" />
                  <span>{new Date(document.createdAt).toLocaleDateString()}</span>
                </div>
                {/* Version History Link for documents with multiple versions */}
                {document.parentDocumentId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    onClick={() => handleViewVersionHistory(document)}
                  >
                    <History className="h-3 w-3 mr-1" />
                    History
                  </Button>
                )}
              </div>
            </div>
            
            {document.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3 pt-2 border-t">
                {document.tags.slice(0, 3).map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs truncate max-w-20" title={tag}>
                    {tag}
                  </Badge>
                ))}
                {document.tags.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{document.tags.length - 3}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const DocumentRow = ({ document }: { document: Document }) => (
    <div className="flex items-center p-3 border-b hover:bg-muted/50">
      <div className="flex items-center space-x-3 flex-1 min-w-0">
        <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        <Badge className={`${getFileTypeColor(document.fileType)} flex-shrink-0`}>
          {document.fileType.toUpperCase()}
        </Badge>
        
        {/* Version Badge in Table View */}
        {document.versionNumber && document.versionNumber > 1 && (
          <Badge variant="outline" className="flex-shrink-0 text-xs bg-blue-50 text-blue-700 border-blue-200 ml-1">
            v{document.versionNumber}
          </Badge>
        )}
        
        {/* Current Version Indicator in Table View */}
        {document.isCurrentVersion && document.parentDocumentId && (
          <Badge className="flex-shrink-0 text-xs bg-green-100 text-green-800 border-green-300 ml-1">
            Current
          </Badge>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm truncate" title={document.originalName}>{document.originalName}</p>
          <p className="text-xs text-muted-foreground truncate" title={document.taxonomyName}>{document.taxonomyName}</p>
        </div>
      </div>
      
      <div className="flex items-center text-xs text-muted-foreground">
        <div className="w-20 text-right">{formatFileSize(document.fileSize)}</div>
        <div className="w-24 text-right ml-4" title={document.createdByName}>{document.createdByName}</div>
        <div className="w-24 text-right ml-4">{new Date(document.createdAt).toLocaleDateString()}</div>
        
        <div className="flex space-x-1 w-32 justify-end ml-4">
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0" 
            onClick={() => handleDocumentView(document)}
            title="View Document"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50" 
            onClick={() => handleUploadNewVersion(document)}
            title="Upload New Version"
          >
            <Upload className="h-4 w-4" />
          </Button>
          {/* Version History button for documents with multiple versions */}
          {document.parentDocumentId && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50" 
              onClick={() => handleViewVersionHistory(document)}
              title="View Version History"
            >
              <History className="h-4 w-4" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 text-destructive" 
            onClick={() => handleDocumentDelete(document)}
            title="Delete Document"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout title="Documents">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
            <p className="text-muted-foreground">
              Manage and organize your business documents
            </p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Setup
            </Button>
            {checkPermission('/documents', 'create').hasPermission && (
              <Button onClick={() => setShowUploadDialog(true)} disabled={!storageAvailable}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Documents
              </Button>
            )}
          </div>
        </div>

        {/* Version Upload Guidance */}
        <Alert className="bg-blue-50 border-blue-200">
          <Upload className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Version Management:</strong> Use the <Upload className="h-3 w-3 inline mx-1" /> button on any document to upload a new version, 
            or select "Upload New Version" in the main Upload Dialog for existing documents.
          </AlertDescription>
        </Alert>

        {/* Dynamic Status Alert */}
        {loading ? (
          <Alert>
            <Cloud className="h-4 w-4 animate-pulse" />
            <AlertDescription>
              Checking cloud storage availability...
            </AlertDescription>
          </Alert>
        ) : !storageAvailable ? (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No connected cloud storage providers found. Documents shown are sample data only.
              <Button variant="link" className="p-0 h-auto font-normal ml-1">
                Configure storage providers
              </Button> to manage real documents.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Connected to {primaryProvider}. All document operations are live.
            </AlertDescription>
          </Alert>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Current Documents</p>
                  <p className="text-2xl font-bold">{displayDocuments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <FolderOpen className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Categories</p>
                  <p className="text-2xl font-bold">{availableCategories.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Cloud className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Storage Used</p>
                  <p className="text-2xl font-bold">{formatFileSize(documents.reduce((sum, doc) => sum + doc.fileSize, 0))}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold">{documents.filter(doc => 
                    new Date(doc.createdAt).getMonth() === new Date().getMonth()
                  ).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="library">Document Library</TabsTrigger>
            <TabsTrigger value="folders">Folders</TabsTrigger>
          </TabsList>

          <TabsContent value="library" className="space-y-4">
            {/* Filters and Search */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        placeholder="Search documents..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {availableCategories.map((category, index) => (
                          <SelectItem key={index} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={selectedEntityType} onValueChange={setSelectedEntityType}>
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="account">Accounts</SelectItem>
                        <SelectItem value="lead">Leads</SelectItem>
                        <SelectItem value="opportunity">Opportunities</SelectItem>
                        <SelectItem value="contact">Contacts</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <div className="flex border rounded-md">
                      <Button
                        variant={viewMode === "grid" ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setViewMode("grid")}
                        className="rounded-r-none"
                      >
                        <Grid className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === "list" ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setViewMode("list")}
                        className="rounded-l-none"
                      >
                        <List className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Documents Display */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Documents ({filteredDocuments.length})</span>
                  <div className="flex space-x-2">
                    {checkPermission('/documents', 'create').hasPermission && (
                      <Button 
                        size="sm" 
                        onClick={() => setShowUploadDialog(true)}
                        disabled={!storageAvailable || isUploading}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Upload
                      </Button>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {filteredDocuments.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Documents Found</h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm || selectedCategory !== "all" || selectedEntityType !== "all"
                        ? "Try adjusting your search criteria"
                        : "Upload your first document to get started"
                      }
                    </p>
                    {checkPermission('/documents', 'create').hasPermission && (
                      <Button onClick={() => setShowUploadDialog(true)} disabled={!storageAvailable}>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Documents
                      </Button>
                    )}
                  </div>
                ) : viewMode === "grid" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                    {filteredDocuments.map((document) => (
                      <DocumentCard key={document.id} document={document} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-0">
                    <div className="flex items-center p-3 border-b font-medium text-sm bg-muted/50">
                      <div className="flex-1">Document</div>
                      <div className="flex items-center text-sm">
                        <div className="w-20 text-right">Size</div>
                        <div className="w-24 text-right ml-4">Created By</div>
                        <div className="w-24 text-right ml-4">Date</div>
                        <div className="w-24 text-right ml-4">Actions</div>
                      </div>
                    </div>
                    {filteredDocuments.map((document) => (
                      <DocumentRow key={document.id} document={document} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Folders Tab - Directory Tree View */}
          <TabsContent value="folders" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Folder Tree Panel */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Folder className="h-5 w-5" />
                      <span>Folder Structure</span>
                    </CardTitle>
                    <CardDescription>
                      Navigate through document categories
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    {taxonomyLoading ? (
                      <div className="p-4 text-center">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Loading folders...</p>
                      </div>
                    ) : taxonomyTree.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        <Folder className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium mb-1">No folders available</p>
                        <p className="text-xs">Set up document taxonomy to create folders</p>
                        <Button variant="outline" size="sm" className="mt-3">
                          <Settings className="h-4 w-4 mr-2" />
                          Go to Setup
                        </Button>
                      </div>
                    ) : (
                      <div className="max-h-96 overflow-y-auto">
                        <div className="p-2">
                          {/* All Documents option */}
                          <div
                            className={`
                              flex items-center px-2 py-1.5 rounded cursor-pointer transition-colors mb-2
                              ${selectedFolderId === null ? 'bg-blue-100 text-blue-900' : 'hover:bg-muted'}
                            `}
                            onClick={() => setSelectedFolderId(null)}
                          >
                            <div className="flex items-center space-x-2">
                              <FolderOpen className="h-4 w-4" />
                              <span className="text-sm font-medium">All Documents</span>
                              <Badge variant="secondary" className="text-xs">
                                {displayDocuments.length}
                              </Badge>
                            </div>
                          </div>
                          
                          {/* Taxonomy Tree */}
                          {taxonomyTree.map((node) => (
                            <TreeNode key={node.id} node={node} />
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Documents Panel */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FileText className="h-5 w-5" />
                        <span>
                          {selectedFolderId === null 
                            ? "All Documents" 
                            : findNodeById(taxonomyTree, selectedFolderId)?.name || "Documents"
                          }
                        </span>
                        <Badge variant="secondary">
                          {selectedFolderId === null 
                            ? displayDocuments.length 
                            : getDocumentsForFolder(selectedFolderId).length
                          }
                        </Badge>
                      </div>
                      {checkPermission('/documents', 'create').hasPermission && (
                        <Button 
                          size="sm" 
                          onClick={() => setShowUploadDialog(true)}
                          disabled={!storageAvailable}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Upload
                        </Button>
                      )}
                    </CardTitle>
                    {selectedFolderId !== null && (
                      <CardDescription>
                        {findNodeById(taxonomyTree, selectedFolderId)?.description || 
                         `Documents in ${findNodeById(taxonomyTree, selectedFolderId)?.path || 'this folder'}`}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    {(() => {
                      const folderDocuments = selectedFolderId === null 
                        ? displayDocuments 
                        : getDocumentsForFolder(selectedFolderId);
                      
                      return folderDocuments.length === 0 ? (
                        <div className="text-center py-12">
                          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <h3 className="text-lg font-semibold mb-2">No Documents</h3>
                          <p className="text-muted-foreground mb-4">
                            {selectedFolderId === null 
                              ? "No documents have been uploaded yet"
                              : "This folder doesn't contain any documents yet"
                            }
                          </p>
                          {checkPermission('/documents', 'create').hasPermission && (
                            <Button onClick={() => setShowUploadDialog(true)} disabled={!storageAvailable}>
                              <Upload className="h-4 w-4 mr-2" />
                              Upload Documents
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4">
                          {folderDocuments.map((document) => (
                            <div key={document.id} className="flex items-center p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                              <div className="flex items-center space-x-3 flex-1 min-w-0">
                                <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                <Badge className={`${getFileTypeColor(document.fileType)} flex-shrink-0`}>
                                  {document.fileType.toUpperCase()}
                                </Badge>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-sm truncate">{document.originalName}</p>
                                  <div className="flex items-center space-x-4 text-xs text-muted-foreground mt-1">
                                    <span>{formatFileSize(document.fileSize)}</span>
                                    <span>{document.createdByName}</span>
                                    <span>{new Date(document.createdAt).toLocaleDateString()}</span>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex space-x-1">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => handleDocumentView(document)}
                                  title="View Document"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => handleDocumentDownload(document)}
                                  title="Download Document"
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => handleDocumentShare(document)}
                                  title="Copy Share Link"
                                >
                                  <Share className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-destructive" 
                                  onClick={() => handleDocumentDelete(document)}
                                  title="Delete Document"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Upload Dialog */}
      <UploadDocumentDialog
        open={showUploadDialog}
        onOpenChange={(open) => {
          setShowUploadDialog(open);
          if (!open) {
            setUploadVersionDocument(null); // Reset version document when closing
          }
        }}
        onUploadComplete={() => {
          // Invalidate the documents query to refresh the list
          queryClient.invalidateQueries({ queryKey: ['/api/document-management/documents'] });
          setUploadVersionDocument(null); // Reset after upload
        }}
        versionDocument={uploadVersionDocument} // Pass the document for version upload
      />

      {/* Document View Modal */}
      <DocumentViewModal
        open={showViewModal}
        onOpenChange={setShowViewModal}
        document={selectedDocument}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={confirmDeleteDocument}
        title="Delete Document?"
        description={`Are you sure you want to permanently delete "${documentToDelete?.originalName}"? This action cannot be undone.`}
        confirmText={isDeleting ? "Deleting..." : "Delete Document"}
        cancelText="Cancel"
        variant="destructive"
        warningText="This will attempt to permanently remove the document from Google Drive cloud storage and will delete all associated metadata from the database. The database record will be removed immediately and cannot be recovered. If cloud storage deletion fails, the file may remain in Google Drive but will no longer be accessible through the system."
      />

      {/* Version History Dialog */}
      {showVersionHistory && versionHistoryDocument && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b p-6">
              <div>
                <h2 className="text-lg font-semibold">Version History</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {versionHistoryDocument.originalName}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowVersionHistory(false)}
              >
                ✕
              </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {documentVersions.length === 0 ? (
                <div className="text-center py-12">
                  <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Version History</h3>
                  <p className="text-muted-foreground">
                    This document doesn't have any version history available.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-md font-medium">
                      {documentVersions.length} Version{documentVersions.length !== 1 ? 's' : ''}
                    </h3>
                    <Badge variant="outline" className="text-xs">
                      Current: v{versionHistoryDocument.versionNumber}
                    </Badge>
                  </div>

                  {documentVersions.map((version, index) => (
                    <div key={version.id} className="border rounded-lg overflow-hidden hover:bg-muted/50 transition-colors">
                      {/* Main Version Information */}
                      <div className="p-4">
                        <div className="flex items-center space-x-3 mb-3">
                          <Badge 
                            variant={version.isCurrentVersion ? "default" : "outline"}
                            className={version.isCurrentVersion ? "bg-green-100 text-green-800" : ""}
                          >
                            v{version.versionNumber}
                            {version.isCurrentVersion && " (Current)"}
                          </Badge>
                          {version.versionLabel && (
                            <Badge variant="secondary" className="text-xs">
                              {version.versionLabel}
                            </Badge>
                          )}
                          <Badge className={getFileTypeColor(version.fileType)}>
                            {version.fileType?.toUpperCase() || 'FILE'}
                          </Badge>
                        </div>
                        
                        <h4 className="font-medium text-sm mb-2">
                          {version.originalName}
                        </h4>
                        
                        {version.description && (
                          <p className="text-xs text-muted-foreground mb-3">
                            {version.description}
                          </p>
                        )}
                        
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground mb-3">
                          <span className="flex items-center space-x-1">
                            <User className="h-3 w-3" />
                            <span>{version.createdByName}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>{new Date(version.createdAt).toLocaleString()}</span>
                          </span>
                          <span>{formatFileSize(version.fileSize)}</span>
                        </div>
                        
                        {version.tags && version.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {version.tags.slice(0, 5).map((tag, tagIndex) => (
                              <Badge key={tagIndex} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                            {version.tags.length > 5 && (
                              <Badge variant="outline" className="text-xs">
                                +{version.tags.length - 5}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Action Strip */}
                      <div className="bg-muted/30 px-2 sm:px-4 py-2 border-t">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center space-x-1 sm:space-x-2 flex-wrap">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDocumentView(version)}
                              className="h-7 px-2 sm:px-3 text-xs flex-shrink-0"
                            >
                              <Eye className="h-3 w-3 sm:mr-1" />
                              <span className="hidden sm:inline">View</span>
                            </Button>
                          </div>
                          
                          {version.versionNotes && (
                            <div className="text-xs text-muted-foreground italic flex-shrink-0 max-w-32 sm:max-w-none truncate">
                              "{version.versionNotes}"
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t p-6">
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowVersionHistory(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}