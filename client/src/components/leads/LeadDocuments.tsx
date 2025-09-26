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
  History,
  Search,
  File,
  Image,
  FileArchive,
  FileSpreadsheet,
  FileVideo,
  FileAudio
} from "lucide-react";
import { toast } from "sonner";

interface LeadDocumentsProps {
  leadId: number;
  leadName: string;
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

const FILE_TYPE_ICONS = {
  'pdf': FileText,
  'doc': FileText,
  'docx': FileText,
  'txt': FileText,
  'xls': FileSpreadsheet,
  'xlsx': FileSpreadsheet,
  'csv': FileSpreadsheet,
  'jpg': Image,
  'jpeg': Image,
  'png': Image,
  'gif': Image,
  'bmp': Image,
  'mp4': FileVideo,
  'avi': FileVideo,
  'mov': FileVideo,
  'mp3': FileAudio,
  'wav': FileAudio,
  'zip': FileArchive,
  'rar': FileArchive,
  '7z': FileArchive,
  'default': File
};

export function LeadDocuments({ leadId, leadName, className = "" }: LeadDocumentsProps) {
  const queryClient = useQueryClient();
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<Document | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch documents linked to this lead
  const { data: documents = [], isLoading, error } = useQuery({
    queryKey: ['/api/document-management/documents', 'lead', leadId],
    queryFn: async () => {
      const response = await fetch(`/api/document-management/documents?linkedEntityType=lead&linkedEntityId=${leadId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch lead documents');
      }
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
        queryKey: ['/api/document-management/documents', 'lead', leadId] 
      });
      toast.success("Document deleted successfully");
      setShowDeleteDialog(false);
      setDocumentToDelete(null);
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast.error("Failed to delete document");
    },
    onMutate: () => {
      setIsDeleting(true);
    },
    onSettled: () => {
      setIsDeleting(false);
    }
  });

  const getFileIcon = (fileType: string) => {
    const IconComponent = FILE_TYPE_ICONS[fileType.toLowerCase() as keyof typeof FILE_TYPE_ICONS] || FILE_TYPE_ICONS.default;
    return IconComponent;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleViewDocument = (document: Document) => {
    setSelectedDocument(document);
    setShowViewModal(true);
  };

  const handleDownloadDocument = async (document: Document) => {
    try {
      const downloadUrl = document.downloadUrl || `https://drive.google.com/uc?id=${document.cloudFileId}&export=download`;
      window.open(downloadUrl, '_blank');
      toast.success("Document downloaded successfully");
    } catch (error) {
      console.error('Download error:', error);
      toast.error("Failed to download document");
    }
  };

  const handleDeleteDocument = (document: Document) => {
    setDocumentToDelete(document);
    setShowDeleteDialog(true);
  };

  const confirmDeleteDocument = () => {
    if (documentToDelete) {
      deleteDocumentMutation.mutate(documentToDelete.id);
    }
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-gray-500">Loading documents...</div>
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
            Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Failed to load documents. Please try again.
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
              Documents
              <Badge variant="secondary" className="ml-2">
                {documents.length}
              </Badge>
            </CardTitle>
            <Button
              onClick={() => setShowUploadDialog(true)}
              size="sm"
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Upload Document
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No documents attached to this lead yet.</p>
              <Button
                onClick={() => setShowUploadDialog(true)}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload First Document
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((document) => {
                const FileIcon = getFileIcon(document.fileType);
                return (
                  <div
                    key={document.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <FileIcon className="h-8 w-8 text-blue-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-sm truncate">
                            {document.name}
                          </h4>
                          {document.versionNumber && document.versionNumber > 1 && (
                            <Badge variant="outline" className="text-xs">
                              v{document.versionNumber}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span>{formatFileSize(document.fileSize)}</span>
                          <span>{document.taxonomyName}</span>
                          <span>By {document.createdByName}</span>
                          <span>{formatDate(document.createdAt)}</span>
                        </div>
                        {document.description && (
                          <p className="text-xs text-gray-600 mt-1 truncate">
                            {document.description}
                          </p>
                        )}
                        {document.tags && document.tags.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {document.tags.map((tag, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleViewDocument(document)}
                        className="h-8 w-8 p-0"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownloadDocument(document)}
                        className="h-8 w-8 p-0"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteDocument(document)}
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Document Dialog */}
      <UploadDocumentDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        onUploadComplete={() => {
          queryClient.invalidateQueries({ 
            queryKey: ['/api/document-management/documents', 'lead', leadId] 
          });
          setShowUploadDialog(false);
        }}
        entityType="lead"
        entityId={leadId}
        entityName={leadName}
        lockToEntity={true}
      />

      {/* Document View Modal */}
      {selectedDocument && (
        <EnterpriseDocumentViewModal
          isOpen={showViewModal}
          onClose={() => {
            setShowViewModal(false);
            setSelectedDocument(null);
          }}
          document={selectedDocument}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={confirmDeleteDocument}
        title="Delete Document"
        description={`Are you sure you want to delete "${documentToDelete?.name}"? This action cannot be undone.`}
        variant="destructive"
        confirmText="Delete Document"
        isLoading={isDeleting}
      />
    </div>
  );
}