import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  FileText, 
  Download, 
  Share, 
  Calendar, 
  User, 
  Folder, 
  Tag, 
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  Eye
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
  tags: string[];
  cloudFileId: string;
  cloudFileUrl?: string;
  downloadUrl?: string;
  mimeType?: string;
}

interface DocumentViewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: Document | null;
}

const getFileTypeColor = (fileType: string): string => {
  const colors: Record<string, string> = {
    pdf: "bg-red-100 text-red-800",
    docx: "bg-blue-100 text-blue-800",
    doc: "bg-blue-100 text-blue-800",
    xlsx: "bg-green-100 text-green-800",
    xls: "bg-green-100 text-green-800",
    pptx: "bg-orange-100 text-orange-800",
    ppt: "bg-orange-100 text-orange-800",
    txt: "bg-gray-100 text-gray-800",
    png: "bg-purple-100 text-purple-800",
    jpg: "bg-purple-100 text-purple-800",
    jpeg: "bg-purple-100 text-purple-800",
    default: "bg-gray-100 text-gray-800"
  };
  return colors[fileType.toLowerCase()] || colors.default;
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getPreviewUrl = (document: Document): string => {
  if (!document.cloudFileId) return '';
  
  // For Google Drive files, create embedded preview URL
  return `https://drive.google.com/file/d/${document.cloudFileId}/preview`;
};

const getDownloadUrl = (document: Document): string => {
  if (document.downloadUrl) return document.downloadUrl;
  if (!document.cloudFileId) return '';
  
  // Fallback to Google Drive download URL
  return `https://drive.google.com/uc?id=${document.cloudFileId}&export=download`;
};

export default function DocumentViewModal({ open, onOpenChange, document }: DocumentViewModalProps) {
  const [isLoading, setIsLoading] = useState (false);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    if (open && document) {
      setIsLoading(true);
      setPreviewError(false);
      // Small delay to show loading state
      setTimeout(() => setIsLoading(false), 1000);
    }
  }, [open, document]);

  if (!document) return null;

  const previewUrl = getPreviewUrl(document);
  const downloadUrl = getDownloadUrl(document);
  const isPreviewable = document.mimeType?.includes('pdf') || 
                       document.mimeType?.includes('image') ||
                       document.mimeType?.includes('document') ||
                       document.mimeType?.includes('spreadsheet') ||
                       document.mimeType?.includes('presentation');

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, '_blank');
    }
  };

  const handleShare = () => {
    if (document.cloudFileUrl) {
      navigator.clipboard.writeText(document.cloudFileUrl);
      // Could add toast notification here
    }
  };

  const handleExternalView = () => {
    if (document.cloudFileUrl) {
      window.open(document.cloudFileUrl, '_blank');
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[900px] sm:max-w-[90vw] p-0 flex flex-col">
        <SheetHeader className="px-6 py-4 border-b bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
                <Eye className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <SheetTitle className="text-lg font-semibold text-gray-900">
                  {document.originalName}
                </SheetTitle>
                <SheetDescription className="text-sm text-gray-600">
                  Document Details & Preview
                </SheetDescription>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={getFileTypeColor(document.fileType)}>
                {document.fileType.toUpperCase()}
              </Badge>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Document Metadata Panel */}
          <div className="w-80 bg-gray-50 border-r flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-semibold text-gray-900 mb-3">Document Information</h3>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-center space-x-2">
                  <FileText className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-700">File Name</p>
                    <p className="text-gray-600 break-all">{document.originalName}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Tag className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-700">Size</p>
                    <p className="text-gray-600">{formatFileSize(document.fileSize)}</p>
                  </div>
                </div>

                {document.description && (
                  <div className="flex items-start space-x-2">
                    <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-700">Description</p>
                      <p className="text-gray-600">{document.description}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Folder className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-700">Category</p>
                    <p className="text-gray-600">{document.taxonomyName}</p>
                  </div>
                </div>

                {document.linkedEntityName && (
                  <div className="flex items-center space-x-2">
                    <Tag className="h-4 w-4 text-gray-500" />
                    <div>
                      <p className="font-medium text-gray-700">Linked To</p>
                      <p className="text-gray-600">{document.linkedEntityName}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-700">Created By</p>
                    <p className="text-gray-600">{document.createdByName}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-700">Created</p>
                    <p className="text-gray-600">
                      {new Date(document.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tags Section */}
            {document.tags.length > 0 && (
              <div className="p-4 border-b">
                <h4 className="font-medium text-gray-700 mb-2">Tags</h4>
                <div className="flex flex-wrap gap-1">
                  {document.tags.map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Actions Section */}
            <div className="p-4">
              <h4 className="font-medium text-gray-700 mb-3">Actions</h4>
              <div className="space-y-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full justify-start"
                  onClick={handleDownload}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full justify-start"
                  onClick={handleShare}
                >
                  <Share className="h-4 w-4 mr-2" />
                  Copy Link
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full justify-start"
                  onClick={handleExternalView}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in Drive
                </Button>
              </div>
            </div>
          </div>

          {/* Document Preview Panel */}
          <div className="flex-1 flex flex-col bg-white">
            <div className="p-4 border-b bg-gray-50">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Document Preview</h3>
                {isPreviewable && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setIsLoading(true);
                      setPreviewError(false);
                      setTimeout(() => setIsLoading(false), 1000);
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                )}
              </div>
            </div>

            <div className="flex-1 relative">
              {isLoading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Loading document preview...</p>
                  </div>
                </div>
              ) : previewError || !isPreviewable ? (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                  <div className="text-center max-w-md">
                    <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-gray-900 mb-2">
                      {previewError ? 'Preview Not Available' : 'Preview Not Supported'}
                    </h4>
                    <p className="text-sm text-gray-600 mb-4">
                      {previewError 
                        ? 'Unable to load document preview. The file may be private or require special permissions.'
                        : 'This file type cannot be previewed directly. You can download or open it in Google Drive.'
                      }
                    </p>
                    <div className="space-x-2">
                      <Button variant="outline" onClick={handleDownload}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button onClick={handleExternalView}>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Open in Drive
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <iframe
                  src={previewUrl}
                  className="absolute inset-0 w-full h-full border-0"
                  title={`Preview of ${document.originalName}`}
                  onError={() => setPreviewError(true)}
                  onLoad={() => {
                    setIsLoading(false);
                    setPreviewError(false);
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}