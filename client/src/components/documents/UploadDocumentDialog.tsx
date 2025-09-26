import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Upload, 
  FileText, 
  AlertTriangle, 
  X, 
  CheckCircle,
  Loader2,
  File,
  Image,
  FileArchive,
  FileSpreadsheet,
  FileVideo,
  FileAudio,
  Folder,
  Cloud,
  ChevronDown,
  Check,
  Search,
  Package,
  LayoutTemplate
} from "lucide-react";

interface UploadDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: () => void;
  versionDocument?: Document | null; // Document to upload a new version for
  entityType?: string; // e.g., "product", "lead", "account"
  entityId?: number; // ID of the entity to link documents to
  entityName?: string; // Name of the entity for display
  lockToEntity?: boolean; // Whether to lock dialog to specific entity (hide entity selection)
}

interface Document {
  id: number;
  name: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  versionNumber: number;
  parentDocumentId?: number;
  isCurrentVersion: boolean;
}

interface UploadSettings {
  maxFileSize: number; // in MB
  allowedFileTypes: string[];
  maxFilesPerUpload: number;
  requireDescription: boolean;
}

interface DocumentTaxonomy {
  id: number;
  name: string;
  description?: string;
  path?: string;
  cloudFolderId?: string;
  fullCloudPath?: string;
}

interface EntityOption {
  type: string;
  displayName: string;
  entities: Array<{
    id: number;
    name: string;
  }>;
}

interface UploadFile {
  file: File;
  id: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
}

const FILE_TYPE_ICONS = {
  'application/pdf': FileText,
  'application/msword': FileText,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': FileText,
  'application/vnd.ms-excel': FileSpreadsheet,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': FileSpreadsheet,
  'text/plain': FileText,
  'image/jpeg': Image,
  'image/png': Image,
  'image/gif': Image,
  'video/mp4': FileVideo,
  'audio/mpeg': FileAudio,
  'application/zip': FileArchive,
  'application/x-rar-compressed': FileArchive,
  'default': File
};

// SearchableSelect component for handling large datasets
interface SearchableSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{ id: number; name: string }>;
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
  isLoading?: boolean;
  className?: string;
}

function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  isLoading = false,
  className = ""
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const filteredOptions = useMemo(() => {
    if (!searchValue) return options.slice(0, 100); // Limit to first 100 when no search
    return options.filter(option =>
      option.name.toLowerCase().includes(searchValue.toLowerCase())
    ).slice(0, 50); // Limit to 50 search results
  }, [options, searchValue]);

  const selectedOption = options.find(option => option.id.toString() === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={`justify-between ${className}`}
        >
          {selectedOption ? selectedOption.name : placeholder}
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command>
          <CommandInput 
            placeholder={searchPlaceholder}
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList>
            {isLoading ? (
              <CommandEmpty>
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="ml-2">Loading...</span>
                </div>
              </CommandEmpty>
            ) : filteredOptions.length === 0 ? (
              <CommandEmpty>{emptyMessage}</CommandEmpty>
            ) : (
              <CommandGroup>
                {filteredOptions.map((option) => (
                  <CommandItem
                    key={option.id}
                    value={option.name}
                    onSelect={() => {
                      onValueChange(option.id.toString());
                      setOpen(false);
                      setSearchValue("");
                    }}
                  >
                    <Check
                      className={`mr-2 h-4 w-4 ${
                        value === option.id.toString() ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    {option.name}
                  </CommandItem>
                ))}
                {options.length > filteredOptions.length && (
                  <div className="px-2 py-1 text-xs text-gray-500 border-t">
                    Showing {filteredOptions.length} of {options.length} results. Type to search for more.
                  </div>
                )}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function UploadDocumentDialog({ 
  open, 
  onOpenChange, 
  onUploadComplete, 
  versionDocument,
  entityType,
  entityId,
  entityName,
  lockToEntity = false
}: UploadDocumentDialogProps) {
  const { toast } = useToast();
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [taxonomies, setTaxonomies] = useState<DocumentTaxonomy[]>([]);
  const [entityOptions, setEntityOptions] = useState<EntityOption[]>([]);
  const [uploadSettings, setUploadSettings] = useState<UploadSettings>({
    maxFileSize: 50,
    allowedFileTypes: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'jpg', 'jpeg', 'png', 'gif'],
    maxFilesPerUpload: 10,
    requireDescription: false
  });
  
  // Form fields
  const [selectedTaxonomy, setSelectedTaxonomy] = useState<string>("");
  const [selectedEntityType, setSelectedEntityType] = useState<string>("none");
  const [selectedEntityId, setSelectedEntityId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Version upload specific state
  const [uploadMode, setUploadMode] = useState<"new" | "version">("new");
  const [availableDocuments, setAvailableDocuments] = useState<Document[]>([]);
  const [selectedVersionDocument, setSelectedVersionDocument] = useState<Document | null>(null);
  const [versionNotes, setVersionNotes] = useState("");
  
  // Entity search state
  const [entitySearchTerm, setEntitySearchTerm] = useState("");
  const [isEntitySelectorOpen, setIsEntitySelectorOpen] = useState(false);
  const [isLoadingEntities, setIsLoadingEntities] = useState(false);
  
  // Document type selection for products
  const [documentType, setDocumentType] = useState<"standard" | "template">("standard");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  
  // Proposal templates for product specification templates
  const [proposalTemplates, setProposalTemplates] = useState<any[]>([]);

  useEffect(() => {
    if (open) {
      loadTaxonomies();
      loadEntityOptions();
      loadUploadSettings();
      
      // Load proposal templates if entity is product
      if (entityType === "product") {
        loadProposalTemplates();
      }
      
      // Set upload mode and selected document based on props
      if (versionDocument) {
        setUploadMode("version");
        setSelectedVersionDocument(versionDocument);
      } else {
        setUploadMode("new");
        setSelectedVersionDocument(null);
        loadAvailableDocuments();
      }

      // Initialize entity linking from props
      if (entityType && entityId) {
        setSelectedEntityType(entityType);
        setSelectedEntityId(entityId.toString());
      } else if (!lockToEntity) {
        setSelectedEntityType("none");
        setSelectedEntityId("");
      }
      
      // Reset document type selection when dialog opens
      setDocumentType("standard");
      setSelectedTemplate("");
    }
  }, [open, versionDocument, entityType, entityId, lockToEntity]);

  const getSelectedTaxonomyPath = () => {
    const taxonomy = taxonomies.find(t => t.id.toString() === selectedTaxonomy);
    if (!taxonomy) return "";
    
    // Use the enhanced full cloud path
    return taxonomy.fullCloudPath || `/LeadNexus-CRM/General/${taxonomy.name}`;
  };

  const loadTaxonomies = async () => {
    try {
      const response = await fetch('/api/document-management/document-taxonomy');
      if (response.ok) {
        const data = await response.json();
        // Get cloud storage configuration to build full paths
        const configResponse = await fetch('/api/document-management/cloud-storage-configurations');
        let rootFolderName = 'LeadNexus-CRM';
        if (configResponse.ok) {
          const configs = await configResponse.json();
          const activeConfig = configs.find((c: any) => c.isActive) || configs[0];
          if (activeConfig?.rootFolderName) {
            rootFolderName = activeConfig.rootFolderName;
          }
        }
        
        // Enhance taxonomies with cloud storage paths
        const taxonomiesWithPaths = data.filter((t: any) => t.isActive).map((taxonomy: any) => ({
          ...taxonomy,
          fullCloudPath: `/${rootFolderName}${taxonomy.path || `/General/${taxonomy.name}`}`
        }));
        
        setTaxonomies(taxonomiesWithPaths);
      }
    } catch (error) {
      console.error('Error loading taxonomies:', error);
    }
  };

  const loadEntityOptions = async () => {
    try {
      // Load available entity types and their records
      const entities: EntityOption[] = [];
      
      // Load Leads - format as "[Lead Name] - [Contact Name]"
      const leadsResponse = await fetch('/api/leads');
      if (leadsResponse.ok) {
        const leads = await leadsResponse.json();
        entities.push({
          type: 'lead',
          displayName: 'Leads',
          entities: leads.map((l: any) => ({ 
            id: l.id, 
            name: `${l.leadName || l.company || 'Unknown Lead'} - ${l.name || 'No Contact'}`
          }))
        });
      }

      // Load Accounts - fix field name mapping
      const accountsResponse = await fetch('/api/accounts');
      if (accountsResponse.ok) {
        const accounts = await accountsResponse.json();
        entities.push({
          type: 'account',
          displayName: 'Accounts',
          entities: accounts.map((a: any) => ({ id: a.id, name: a.accountName || a.name || 'Unknown Account' }))
        });
      }

      // Load Opportunities
      const oppsResponse = await fetch('/api/opportunities');
      if (oppsResponse.ok) {
        const opportunities = await oppsResponse.json();
        entities.push({
          type: 'opportunity',
          displayName: 'Opportunities',
          entities: opportunities.map((o: any) => ({ id: o.id, name: o.name || 'Unknown Opportunity' }))
        });
      }

      // Load Products
      const productsResponse = await fetch('/api/products');
      if (productsResponse.ok) {
        const products = await productsResponse.json();
        entities.push({
          type: 'product',
          displayName: 'Products',
          entities: products.map((p: any) => ({ id: p.id, name: p.name || 'Unknown Product' }))
        });
      }

      setEntityOptions(entities);
    } catch (error) {
      console.error('Error loading entity options:', error);
    }
  };

  const loadUploadSettings = async () => {
    try {
      // Load upload settings from document setup
      const response = await fetch('/api/document-management/upload-settings');
      if (response.ok) {
        const settings = await response.json();
        setUploadSettings(settings);
      }
    } catch (error) {
      console.error('Error loading upload settings:', error);
      // Use defaults if settings can't be loaded
    }
  };
  
  const loadProposalTemplates = async () => {
    try {
      const response = await fetch('/api/proposals/templates');
      if (response.ok) {
        const templates = await response.json();
        setProposalTemplates(templates.filter((t: any) => t.isActive === true));
      }
    } catch (error) {
      console.error('Error loading proposal templates:', error);
      setProposalTemplates([]);
    }
  };

  const loadAvailableDocuments = async () => {
    try {
      const response = await fetch('/api/document-management/documents');
      if (response.ok) {
        const documents = await response.json();
        // Filter to show only current versions for version selection
        const currentVersions = documents.filter((doc: any) => doc.isCurrentVersion);
        setAvailableDocuments(currentVersions);
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType: string) => {
    const IconComponent = FILE_TYPE_ICONS[mimeType as keyof typeof FILE_TYPE_ICONS] || FILE_TYPE_ICONS.default;
    return IconComponent;
  };

  const validateFile = (file: File): string | null => {
    // Check file size
    const maxSizeBytes = uploadSettings.maxFileSize * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `File size exceeds ${uploadSettings.maxFileSize}MB limit`;
    }

    // Check file type
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (!fileExtension || !uploadSettings.allowedFileTypes.includes(fileExtension)) {
      return `File type not allowed. Allowed types: ${uploadSettings.allowedFileTypes.join(', ')}`;
    }

    return null;
  };

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: UploadFile[] = [];
    const errors: string[] = [];

    // Check total file limit
    if (files.length + selectedFiles.length > uploadSettings.maxFilesPerUpload) {
      errors.push(`Maximum ${uploadSettings.maxFilesPerUpload} files allowed per upload`);
      return;
    }

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const error = validateFile(file);
      
      if (error) {
        errors.push(`${file.name}: ${error}`);
      } else {
        newFiles.push({
          file,
          id: Math.random().toString(36).substr(2, 9),
          status: 'pending',
          progress: 0
        });
      }
    }

    if (errors.length > 0) {
      // Show error alert
      console.error('File validation errors:', errors);
    }

    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const droppedFiles = e.dataTransfer.files;
    handleFileSelect(droppedFiles);
  };

  const uploadFile = async (uploadFile: UploadFile): Promise<void> => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('files', uploadFile.file);
      
      if (uploadMode === "version") {
        // Version upload - use different endpoint and form data
        const targetDocument = versionDocument || selectedVersionDocument;
        formData.append('parentDocumentId', targetDocument!.id.toString());
        formData.append('versionNotes', versionNotes);
        formData.append('isVersionUpload', 'true');
      } else {
        // New document upload
        formData.append('taxonomyId', selectedTaxonomy);
        
        // Use provided entity type/id or selected values
        const linkEntityType = entityType || selectedEntityType;
        const linkEntityId = entityId?.toString() || selectedEntityId;
        
        formData.append('linkedEntityType', linkEntityType === "none" ? "" : linkEntityType);
        formData.append('linkedEntityId', linkEntityType === "none" ? "" : linkEntityId);
        formData.append('description', description);
        formData.append('tags', JSON.stringify(tags.split(',').map(t => t.trim()).filter(t => t)));
      }

      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setFiles(prev => prev.map(f => 
            f.id === uploadFile.id ? { ...f, progress } : f
          ));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          setFiles(prev => prev.map(f => 
            f.id === uploadFile.id ? { ...f, status: 'success', progress: 100 } : f
          ));
          resolve();
        } else {
          const error = 'Upload failed';
          setFiles(prev => prev.map(f => 
            f.id === uploadFile.id ? { ...f, status: 'error', error } : f
          ));
          reject(new Error(error));
        }
      });

      xhr.addEventListener('error', () => {
        const error = 'Network error';
        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, status: 'error', error } : f
        ));
        reject(new Error(error));
      });

      xhr.open('POST', '/api/document-management/upload');
      xhr.send(formData);

      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id ? { ...f, status: 'uploading' } : f
      ));
    });
  };

  const handleUpload = async () => {
    if (isUploading) {
      return;
    }
    
    // Handle template linking for products
    if (entityType === "product" && documentType === "template") {
      if (!selectedTemplate) {
        toast({
          title: "Template Required",
          description: "Please select a proposal template to link to this product.",
          variant: "destructive",
        });
        return;
      }
      
      // Create template link instead of file upload
      try {
        const response = await fetch(`/api/products/${entityId}/templates`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            templateId: parseInt(selectedTemplate),
            description: description || `Product specification template`
          })
        });
        
        if (response.ok) {
          toast({
            title: "Template Linked",
            description: "Proposal template has been linked to this product successfully.",
            variant: "default",
          });
          
          onUploadComplete();
          onOpenChange(false);
          
          // Reset form state
          setSelectedTemplate("");
          setDescription("");
          setDocumentType("standard");
          return;
        } else {
          throw new Error('Failed to link template');
        }
      } catch (error) {
        toast({
          title: "Template Link Failed",
          description: "Failed to link proposal template. Please try again.",
          variant: "destructive",
        });
        return;
      }
    }

    // Only require files for standard documents
    if ((entityType !== "product" || documentType === "standard") && files.length === 0) {
      toast({
        title: "No Files Selected",
        description: "Please select at least one file to upload.",
        variant: "destructive",
      });
      return;
    }
    
    // Validate version upload requirements
    if (uploadMode === "version") {
      const targetDocument = versionDocument || selectedVersionDocument;
      if (!targetDocument) {
        toast({
          title: "Validation Error",
          description: "Please select a document to upload a new version for",
          variant: "destructive",
        });
        return;
      }
      
      // For version uploads, only allow single file
      if (files.length > 1) {
        toast({
          title: "Validation Error",
          description: "Only one file can be uploaded when creating a new version",
          variant: "destructive",
        });
        return;
      }
    }
    
    // Validate required fields for new documents
    if (uploadMode === "new" && !selectedTaxonomy) {
      toast({
        title: "Validation Error",
        description: "Please select a document category",
        variant: "destructive",
      });
      return;
    }

    if (uploadSettings.requireDescription && !description.trim() && uploadMode === "new") {
      toast({
        title: "Validation Error", 
        description: "Description is required",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    let successfulUploads = 0;
    let totalFiles = files.filter(f => f.status === 'pending').length;

    try {
      // Upload files one by one to track success properly
      for (const file of files) {
        if (file.status === 'pending') {
          try {
            await uploadFile(file);
            successfulUploads++;
          } catch (error) {
            console.error(`Failed to upload ${file.file.name}:`, error);
          }
        }
      }

      
      // Show success message and close dialog if any files were uploaded successfully
      if (successfulUploads > 0) {
        // Show success toast notification
        toast({
          title: "Upload Successful",
          description: `Successfully uploaded ${successfulUploads} of ${totalFiles} document${successfulUploads !== 1 ? 's' : ''}`,
          variant: "default",
        });
        
        // Trigger the callback to refresh document list
        onUploadComplete();
        
        // Close dialog and reset form
        onOpenChange(false);
        
        // Reset form state
        setFiles([]);
        setSelectedTaxonomy("");
        setSelectedEntityType("none");
        setSelectedEntityId("");
        setDescription("");
        setTags("");
        setVersionNotes("");
        setUploadMode("new");
        setSelectedVersionDocument(null);
      } else if (totalFiles > 0) {
        toast({
          title: "Upload Failed",
          description: "All uploads failed. Please try again.",
          variant: "destructive",
        });
      } else {
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Error",
        description: "Upload failed. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const selectedEntityOptions = entityOptions.find(e => e.type === selectedEntityType);


  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      onOpenChange(newOpen);
    }}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0 border-b pb-4">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
            <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
              <Upload className="h-5 w-5 text-blue-600" />
            </div>
            {versionDocument ? 'Upload New Version' : 
             entityType === "product" && documentType === "template" ? 'Link Product Specification' : 'Upload Documents'}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600 mt-2">
            {versionDocument 
              ? `Upload a new version for "${versionDocument.originalName}" - current version: v${versionDocument.versionNumber}`
              : 'Upload and organize documents with comprehensive metadata and entity linking for streamlined document management'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1">
          <form onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            return false;
          }}>
          <div className="space-y-6 py-2">
            {/* Product-specific Document Type Selection */}
            {entityType === "product" && !versionDocument && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Document Type for {entityName}
                  </h3>
                </div>
                <div className="p-4">
                  <div className="space-y-3">
                    <label className="flex items-start p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="documentType"
                        value="standard"
                        checked={documentType === "standard"}
                        onChange={(e) => setDocumentType(e.target.value as "standard" | "template")}
                        className="mr-3 mt-0.5"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium">Standard Document</span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          Upload PDFs, Word docs, spreadsheets, images, etc. stored in cloud storage
                        </p>
                      </div>
                    </label>
                    <label className="flex items-start p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="documentType"
                        value="template"
                        checked={documentType === "template"}
                        onChange={(e) => setDocumentType(e.target.value as "standard" | "template")}
                        className="mr-3 mt-0.5"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <LayoutTemplate className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-medium">Product Specification Template</span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          Link proposal templates for generating product specifications and quotes
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            )}
            
            {/* Template Selection for Product Specification Templates */}
            {entityType === "product" && documentType === "template" && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <LayoutTemplate className="h-4 w-4" />
                    Product Specification
                  </h3>
                </div>
                <div className="p-4">
                  <Label htmlFor="templateSelect" className="text-sm font-medium text-gray-700">
                    Choose template to link to this product
                  </Label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select a proposal template" />
                    </SelectTrigger>
                    <SelectContent>
                      {proposalTemplates
                        .filter((template) => 
                          template.category === 'product-specification' || 
                          template.templateType === 'product_specification' ||
                          template.name.toLowerCase().includes('product') ||
                          template.description?.toLowerCase().includes('product') ||
                          template.description?.toLowerCase().includes('specification')
                        )
                        .map((template) => (
                        <SelectItem key={template.id} value={template.id.toString()}>
                          <div className="flex items-center gap-2">
                            <LayoutTemplate className="h-4 w-4 text-green-500" />
                            <span>{template.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedTemplate && (
                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                      <div className="text-xs text-green-700">
                        <strong>Template:</strong> {proposalTemplates.find(t => t.id.toString() === selectedTemplate)?.name}
                        <br />
                        <strong>Usage:</strong> This template will be available for generating product specifications
                      </div>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    Proposal templates help generate consistent product specifications and quotes
                  </p>
                </div>
              </div>
            )}

            {/* Upload Configuration - Hide only for product specification templates */}
            {!(entityType === "product" && documentType === "template") && (
            <div className="bg-blue-50 rounded-lg border border-blue-200">
              <div className="p-4 border-b border-blue-200 bg-blue-100 rounded-t-lg">
                <h3 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Upload Configuration
                </h3>
              </div>
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">File Size Limit:</span>
                    <span className="ml-2 text-gray-600">Max {uploadSettings.maxFileSize}MB per file</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Upload Limit:</span>
                    <span className="ml-2 text-gray-600">{uploadSettings.maxFilesPerUpload} files per session</span>
                  </div>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Allowed Types:</span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {uploadSettings.allowedFileTypes.map(type => (
                      <Badge key={type} variant="secondary" className="text-xs">
                        {type.toUpperCase()}
                      </Badge>
                    ))}
                  </div>
                </div>
                {uploadSettings.requireDescription && (
                  <div className="bg-amber-50 border border-amber-200 rounded p-3">
                    <p className="text-sm text-amber-800 font-medium">Description Required</p>
                  </div>
                )}
              </div>
            </div>
            )}
            
            {/* Upload Mode Selection - Only show if no specific version document was passed */}
            {!versionDocument && !(entityType === "product" && documentType === "template") && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Upload Type
                  </h3>
                </div>
                <div className="p-4">
                  <div className="space-y-3">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="uploadMode"
                        value="new"
                        checked={uploadMode === "new"}
                        onChange={(e) => {
                          setUploadMode(e.target.value as "new" | "version");
                          setSelectedVersionDocument(null);
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium">Upload New Document</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="uploadMode"
                        value="version"
                        checked={uploadMode === "version"}
                        onChange={(e) => {
                          setUploadMode(e.target.value as "new" | "version");
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium">Upload New Version of Existing Document</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Document Selection for Version Upload */}
            {(uploadMode === "version" && !versionDocument) && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Select Document for New Version
                  </h3>
                </div>
                <div className="p-4">
                  <Label htmlFor="documentSelect" className="text-sm font-medium text-gray-700">
                    Choose existing document
                  </Label>
                  <div className="mt-1">
                    <SearchableSelect
                      value={selectedVersionDocument?.id.toString() || ""}
                      onValueChange={(value) => {
                        const doc = availableDocuments.find(d => d.id.toString() === value);
                        setSelectedVersionDocument(doc || null);
                      }}
                      options={availableDocuments.map(doc => ({
                        id: doc.id,
                        name: `${doc.originalName} (v${doc.versionNumber})`
                      }))}
                      placeholder="Search and select document..."
                      searchPlaceholder="Search documents..."
                      emptyMessage="No documents found."
                      className="w-full"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Search through thousands of documents to find the one to update
                  </p>
                  {selectedVersionDocument && (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                      <div className="text-xs text-blue-700">
                        <strong>Selected:</strong> {selectedVersionDocument.originalName} (Current: v{selectedVersionDocument.versionNumber})
                        <br />
                        <strong>New Version:</strong> v{selectedVersionDocument.versionNumber + 1}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Version Notes for Version Upload */}
            {(uploadMode === "version" && (selectedVersionDocument || versionDocument)) && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Version Notes
                  </h3>
                </div>
                <div className="p-4">
                  <Label htmlFor="versionNotes" className="text-sm font-medium text-gray-700">
                    What changed in this version? (Optional)
                  </Label>
                  <Textarea
                    id="versionNotes"
                    value={versionNotes}
                    onChange={(e) => setVersionNotes(e.target.value)}
                    placeholder="e.g., Updated pricing, corrected errors, added new section..."
                    className="mt-1"
                    rows={3}
                  />
                </div>
              </div>
            )}

            {/* File Drop Zone - Hide only for product specification templates */}
            {!(entityType === "product" && documentType === "template") && (
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  File Selection
                </h3>
              </div>
              <div
                className={`p-8 text-center transition-colors ${
                  dragActive 
                    ? 'border-2 border-dashed border-blue-400 bg-blue-50' 
                    : 'border-2 border-dashed border-gray-200 hover:border-gray-300'
                } m-4 rounded-lg`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4">
                  <Upload className="h-8 w-8 text-gray-400" />
                </div>
                <p className="text-lg font-medium text-gray-900 mb-2">
                  Drop files here or click to browse
                </p>
                <p className="text-sm text-gray-500 mb-6">
                  Maximum {uploadSettings.maxFileSize}MB per file, up to {uploadSettings.maxFilesPerUpload} files
                </p>
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Choose Files
                </Button>
                <input
                  id="file-input"
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                  accept={uploadSettings.allowedFileTypes.map(type => `.${type}`).join(',')}
                />
              </div>
            </div>
            )}

            {/* Selected Files - Professional Card */}
            {files.length > 0 && !(entityType === "product" && documentType === "template") && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <File className="h-4 w-4" />
                    Selected Files ({files.length})
                  </h3>
                </div>
                <div className="p-4">
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                {files.map((uploadFile) => {
                  const FileIcon = getFileIcon(uploadFile.file.type);
                  return (
                    <div key={uploadFile.id} className="flex items-center gap-3 p-3 border rounded-lg">
                      <FileIcon className="h-5 w-5 text-gray-500" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{uploadFile.file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(uploadFile.file.size)}</p>
                        {uploadFile.status === 'uploading' && (
                          <Progress value={uploadFile.progress} className="mt-1" />
                        )}
                        {uploadFile.status === 'error' && (
                          <p className="text-xs text-red-600 mt-1">{uploadFile.error}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {uploadFile.status === 'success' && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                        {uploadFile.status === 'uploading' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        {uploadFile.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeFile(uploadFile.id)}
                            disabled={isUploading}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    );
                  })}
                  </div>
                </div>
              </div>
            )}

            {/* Document Organization - Hide only for product specification templates */}
            {uploadMode === "new" && !(entityType === "product" && documentType === "template") && (
              <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Document Organization
                </h3>
              </div>
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="taxonomy" className="text-sm font-medium text-gray-700">
                      Document Category *
                    </Label>
                    <Select value={selectedTaxonomy} onValueChange={setSelectedTaxonomy}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {taxonomies.map((taxonomy) => (
                          <SelectItem key={taxonomy.id} value={taxonomy.id.toString()}>
                            <div className="flex items-center gap-2">
                              <Folder className="h-4 w-4 text-blue-500" />
                              <span>{taxonomy.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* Cloud Storage Path Indicator */}
                    {selectedTaxonomy && (
                      <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                        <div className="flex items-center gap-2 text-xs">
                          <Cloud className="h-3 w-3 text-blue-600" />
                          <span className="font-medium text-blue-800">Upload Location:</span>
                        </div>
                        <div className="mt-1 text-xs text-blue-700 font-mono bg-blue-100 px-2 py-1 rounded">
                          {getSelectedTaxonomyPath()}
                        </div>
                        <div className="mt-1 text-xs text-blue-600">
                          Documents will be organized in this cloud storage folder
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Entity Linking - Only show if not locked to specific entity */}
                  {!lockToEntity && !entityType && (
                    <div>
                      <Label htmlFor="entityType" className="text-sm font-medium text-gray-700">
                        Link to Entity (Optional)
                      </Label>
                      <Select value={selectedEntityType} onValueChange={(value) => {
                        setSelectedEntityType(value === "none" ? "" : value);
                        setSelectedEntityId("");
                      }}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select entity type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No linking</SelectItem>
                          {entityOptions.map((option) => (
                            <SelectItem key={option.type} value={option.type}>
                              {option.displayName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {/* Entity Link Benefits */}
                      {selectedEntityType && selectedEntityType !== "none" && (
                        <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                          <div className="flex items-center gap-2 text-xs">
                            <FileText className="h-3 w-3 text-green-600" />
                            <span className="font-medium text-green-800">Entity Linking Active:</span>
                          </div>
                          <div className="mt-1 text-xs text-green-700">
                            Documents will be accessible from {selectedEntityType} records for quick reference
                          </div>
                          {selectedEntityId && (
                            <div className="mt-1 text-xs text-green-600 font-mono bg-green-100 px-2 py-1 rounded">
                              Linked to: {selectedEntityOptions?.entities.find(e => e.id.toString() === selectedEntityId)?.name || selectedEntityId}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Locked Entity Display */}
                  {(lockToEntity || entityType) && entityType && entityId && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">Linked to {entityType.charAt(0).toUpperCase() + entityType.slice(1)}:</span>
                      </div>
                      <div className="mt-1 text-sm text-blue-700">
                        {entityName || `${entityType.charAt(0).toUpperCase() + entityType.slice(1)} #${entityId}`}
                      </div>
                      <div className="mt-1 text-xs text-blue-600">
                        Documents will be accessible from this {entityType} record
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}

            {/* Entity Selection - Only show for new documents and when not locked */}
            {uploadMode === "new" && !lockToEntity && !entityType && selectedEntityType && selectedEntityType !== "none" && selectedEntityOptions && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Entity Selection
                  </h3>
                </div>
                <div className="p-4">
                  <Label htmlFor="entityId" className="text-sm font-medium text-gray-700">
                    Select {selectedEntityOptions.displayName}
                  </Label>
                  <div className="mt-1">
                    <SearchableSelect
                      value={selectedEntityId}
                      onValueChange={setSelectedEntityId}
                      options={selectedEntityOptions.entities}
                      placeholder={`Search and select ${selectedEntityOptions.displayName.toLowerCase()}...`}
                      searchPlaceholder={`Search ${selectedEntityOptions.displayName.toLowerCase()}...`}
                      emptyMessage={`No ${selectedEntityOptions.displayName.toLowerCase()} found.`}
                      isLoading={isLoadingEntities}
                      className="w-full"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Type to search through thousands of records efficiently
                  </p>
                </div>
              </div>
            )}

            {/* Description and Tags - Always show for new documents */}
            {uploadMode === "new" && (
              <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b bg-gray-50 rounded-t-lg">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Metadata & Classification
                </h3>
              </div>
              <div className="p-4 space-y-4">
                {/* Description */}
                <div>
                  <Label htmlFor="description" className="text-sm font-medium text-gray-700">
                    Description {uploadSettings.requireDescription && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    placeholder="Add a comprehensive description for these documents..."
                    rows={3}
                    className="mt-1 resize-none"
                  />
                  {uploadSettings.requireDescription && (
                    <p className="text-xs text-gray-500 mt-1">
                      Description is required for document organization and searchability
                    </p>
                  )}
                </div>

                {/* Tags */}
                <div>
                  <Label htmlFor="tags" className="text-sm font-medium text-gray-700">
                    Tags (Optional)
                  </Label>
                  <Input
                    id="tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    placeholder="contract, legal, important, quarterly-report"
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Separate multiple tags with commas for enhanced document searchability and filtering
                  </p>
                </div>
              </div>
            </div>
            )}
          </div>
          </form>
        </div>

        <DialogFooter className="flex-shrink-0 border-t pt-4 bg-gray-50 flex justify-between items-center">
          <div className="flex items-center text-sm text-gray-500">
            {files.length > 0 && (
              <span>{files.length} file{files.length !== 1 ? 's' : ''} selected</span>
            )}
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isUploading}
              className="px-6"
            >
              Cancel
            </Button>
            <Button 
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleUpload();
              }}
              disabled={
                isUploading || 
                // For standard documents, require files and taxonomy
                (!(entityType === "product" && documentType === "template") && (
                  files.length === 0 || 
                  (uploadMode === "new" && !selectedTaxonomy)
                )) ||
                // For templates, require template selection
                (entityType === "product" && documentType === "template" && !selectedTemplate) ||
                // Version uploads require document selection
                (uploadMode === "version" && !(versionDocument || selectedVersionDocument)) ||
                // Description requirements
                (uploadMode === "new" && uploadSettings.requireDescription && !description.trim())
              }
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {uploadMode === "version" ? "Uploading Version..." : "Uploading..."}
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  {uploadMode === "version" 
                    ? `Upload New Version` 
                    : entityType === "product" && documentType === "template"
                    ? `Link Template`
                    : `Upload ${files.length} ${files.length === 1 ? 'Document' : 'Documents'}`
                  }
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}