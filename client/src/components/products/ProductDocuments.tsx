import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UploadDocumentDialog } from "@/components/documents/UploadDocumentDialog";
import EnterpriseDocumentViewModal from "@/components/documents/EnterpriseDocumentViewModal";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  FileText,
  Upload,
  Eye,
  Download,
  Trash2,
  AlertTriangle,
  Plus,
  LayoutTemplate,
  Package,
  History,
  Search
} from "lucide-react";
import { toast } from "sonner";

interface ProductDocumentsProps {
  productId: number;
  productName: string;
  className?: string;
}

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
  versionNumber?: number;
  versionLabel?: string;
  isCurrentVersion?: boolean;
  parentDocumentId?: number;
}

export function ProductDocuments({ productId, productName, className = "" }: ProductDocumentsProps) {
  const queryClient = useQueryClient();
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<Document | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch documents linked to this product
  const { data: documents = [], isLoading, error } = useQuery({
    queryKey: ['/api/document-management/documents', 'product', productId],
    queryFn: async () => {
      const response = await fetch(`/api/document-management/documents?linkedEntityType=product&linkedEntityId=${productId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch product documents');
      }
      return response.json();
    }
  });

  // Fetch proposal templates for specification documents
  const { data: proposalTemplates = [] } = useQuery({
    queryKey: ["/api/proposals/templates"],
    queryFn: async () => {
      const response = await fetch('/api/proposals/templates');
      if (!response.ok) return [];
      return response.json();
    }
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/document-management/documents/${documentId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete document');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/document-management/documents', 'product', productId] 
      });
      toast.success("Document deleted successfully");
      setShowDeleteDialog(false);
      setDocumentToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete document");
    },
  });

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

  const handleDocumentView = (document: Document) => {
    // Handle template documents differently since they're links, not files
    if (document.fileType === 'template' || document.tags?.includes('template')) {
      const templateId = document.customMetadata?.templateId;
      if (templateId) {
        // For now, show template info in modal and provide preview option
        setSelectedDocument({
          ...document,
          // Add template-specific display properties
          cloudFileUrl: `/proposal-templates/${templateId}/preview`,
          downloadUrl: null, // Templates can't be downloaded
        });
        setShowViewModal(true);
      } else {
        toast.error('Template information not available');
      }
    } else {
      // Regular document handling
      setSelectedDocument(document);
      setShowViewModal(true);
    }
  };

  const handleDocumentDownload = async (document: Document) => {
    try {
      const downloadUrl = document.downloadUrl || `https://drive.google.com/uc?id=${document.cloudFileId}&export=download`;
      window.open(downloadUrl, '_blank');
    } catch (error) {
      console.error('Error downloading document:', error);
      toast.error("Failed to download document");
    }
  };

  const handleDocumentDelete = (document: Document) => {
    setDocumentToDelete(document);
    setShowDeleteDialog(true);
  };

  const confirmDeleteDocument = async () => {
    if (!documentToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDocumentMutation.mutateAsync(documentToDelete.id);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUploadComplete = () => {
    queryClient.invalidateQueries({ 
      queryKey: ['/api/document-management/documents', 'product', productId] 
    });
    setShowUploadDialog(false);
  };

  // Separate documents by type - fix categorization logic
  const standardDocuments = documents.filter((doc: Document) => 
    doc.fileType !== 'template' && 
    !doc.tags?.includes('template') &&
    !doc.customMetadata?.templateType
  );
  
  const templateDocuments = documents.filter((doc: Document) => 
    doc.fileType === 'template' || 
    doc.tags?.includes('template') ||
    doc.customMetadata?.templateType
  );

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Product Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Loading documents...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Product Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Failed to load documents. Please try refreshing the page.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Product Documents
            </CardTitle>
            <Button onClick={() => setShowUploadDialog(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Document
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No documents attached</h3>
              <p className="text-gray-600 mb-4">
                Attach standard documents or specification templates to this product.
              </p>
              <Button onClick={() => setShowUploadDialog(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Document
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Standard Documents Section */}
              {standardDocuments.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Package className="h-4 w-4 text-blue-600" />
                    <h4 className="text-sm font-medium text-gray-900">Standard Documents</h4>
                    <Badge variant="secondary" className="text-xs">
                      {standardDocuments.length}
                    </Badge>
                  </div>
                  <div className="grid gap-3">
                    {standardDocuments.map((document: Document) => (
                      <div key={document.id} className="border rounded-lg p-4 hover:shadow-sm transition-shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <FileText className="h-5 w-5 text-gray-500 flex-shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-medium text-sm truncate" title={document.originalName}>
                                  {document.originalName}
                                </p>
                                <Badge className={`${getFileTypeColor(document.fileType)} text-xs`}>
                                  {document.fileType.toUpperCase()}
                                </Badge>
                                {document.versionNumber && document.versionNumber > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    v{document.versionNumber}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span>{formatFileSize(document.fileSize)}</span>
                                <span>•</span>
                                <span>{document.taxonomyName}</span>
                                <span>•</span>
                                <span>by {document.createdByName}</span>
                              </div>
                              {document.description && (
                                <p className="text-xs text-gray-600 mt-1 line-clamp-1" title={document.description}>
                                  {document.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDocumentView(document)}
                              className="h-8 w-8 p-0"
                              title="View Document"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDocumentDownload(document)}
                              className="h-8 w-8 p-0"
                              title="Download"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDocumentDelete(document)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Specification Templates Section */}
              {templateDocuments.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <LayoutTemplate className="h-4 w-4 text-green-600" />
                    <h4 className="text-sm font-medium text-gray-900">Product Specification Templates</h4>
                    <Badge variant="secondary" className="text-xs">
                      {templateDocuments.length}
                    </Badge>
                  </div>
                  <div className="grid gap-3">
                    {templateDocuments.map((document: Document) => (
                      <div key={document.id} className="border rounded-lg p-4 hover:shadow-sm transition-shadow bg-green-50 border-green-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <LayoutTemplate className="h-5 w-5 text-green-600 flex-shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-medium text-sm" title={document.originalName}>
                                  {document.originalName}
                                </p>
                                <Badge className="bg-green-100 text-green-800 text-xs">
                                  TEMPLATE
                                </Badge>
                                {document.versionNumber && document.versionNumber > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    v{document.versionNumber}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span>Template Link</span>
                                <span>•</span>
                                <span>{document.taxonomyName || 'Products'}</span>
                                <span>•</span>
                                <span>Linked {document.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'recently'}</span>
                              </div>
                              {document.description && (
                                <p className="text-xs text-gray-600 mt-1 line-clamp-1" title={document.description}>
                                  {document.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDocumentView(document)}
                              className="h-8 w-8 p-0"
                              title="View Template"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDocumentDelete(document)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              title="Unlink Template"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <UploadDocumentDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        onUploadComplete={handleUploadComplete}
        entityType="product"
        entityId={productId}
        entityName={productName}
        lockToEntity={true}
      />

      {/* View Modal */}
      <EnterpriseDocumentViewModal
        open={showViewModal}
        onOpenChange={setShowViewModal}
        document={selectedDocument}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={confirmDeleteDocument}
        title="Delete Document"
        description={`Are you sure you want to delete "${documentToDelete?.originalName}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="destructive"
        isLoading={isDeleting}
      />
    </div>
  );
}