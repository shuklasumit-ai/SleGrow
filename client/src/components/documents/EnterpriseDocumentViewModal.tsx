import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAppSelector } from "@/hooks/redux-hooks";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { 
  FileText, 
  Download, 
  Calendar, 
  User, 
  Folder, 
  Tag, 
  RefreshCw,
  AlertTriangle,
  Eye,
  LayoutTemplate,
  Grid3X3,
  Layers,
  FileType,
  Clock,
  Building2
} from "lucide-react";
import { toast } from "sonner";
import HeaderFooterRenderer from "@/components/proposal/HeaderFooterRenderer";

interface GridSection {
  id: string;
  type: 'text' | 'image' | 'merge_field' | 'table';
  content: any;
  style: {
    gridColumn: string;
    gridRow: string;
    backgroundColor: string;
    textAlign: 'left' | 'center' | 'right';
    fontSize: string;
    fontWeight: 'normal' | 'bold';
    color: string;
    padding: string;
  };
}

interface PageSettings {
  margins: {
    top: 'normal' | 'narrow' | 'wide';
    left: 'normal' | 'narrow' | 'wide';
    right: 'normal' | 'narrow' | 'wide';
    bottom: 'normal' | 'narrow' | 'wide';
  };
  background: {
    type: 'solid' | 'gradient';
    color: string;
    opacity: number;
  };
  header: {
    enabled: boolean;
    content: string;
  };
  footer: {
    enabled: boolean;
    content: string;
  };
}

interface PageData {
  id: number;
  title: string;
  gridSections: GridSection[];
  settings: PageSettings;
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
  tags: string[];
  cloudFileId: string;
  cloudFileUrl?: string;
  downloadUrl?: string;
  mimeType?: string;
  customMetadata?: {
    templateId?: number;
    templateType?: string;
    productId?: number;
  };
}

interface EnterpriseDocumentViewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: Document | null;
}

const getFileTypeColor = (fileType: string): string => {
  const colors: Record<string, string> = {
    pdf: "bg-red-100 text-red-800 border-red-200",
    docx: "bg-blue-100 text-blue-800 border-blue-200",
    doc: "bg-blue-100 text-blue-800 border-blue-200",
    xlsx: "bg-green-100 text-green-800 border-green-200",
    xls: "bg-green-100 text-green-800 border-green-200",
    pptx: "bg-orange-100 text-orange-800 border-orange-200",
    ppt: "bg-orange-100 text-orange-800 border-orange-200",
    txt: "bg-gray-100 text-gray-800 border-gray-200",
    png: "bg-purple-100 text-purple-800 border-purple-200",
    jpg: "bg-purple-100 text-purple-800 border-purple-200",
    jpeg: "bg-purple-100 text-purple-800 border-purple-200",
    template: "bg-emerald-100 text-emerald-800 border-emerald-200",
    default: "bg-gray-100 text-gray-800 border-gray-200"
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

const getMarginInPixels = (margin: 'normal' | 'narrow' | 'wide') => {
  switch (margin) {
    case 'narrow': return '18px';
    case 'normal': return '36px'; 
    case 'wide': return '54px';
    default: return '36px';
  }
};

export default function EnterpriseDocumentViewModal({ open, onOpenChange, document }: EnterpriseDocumentViewModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const { userInfo } = useAppSelector((state: any) => state.auth);

  const isTemplate = document?.fileType === 'template' || 
                   document?.tags?.includes('template') || 
                   document?.customMetadata?.templateType;

  // Fetch template data if this is a template document
  const { data: templateData, isLoading: templateLoading } = useQuery({
    queryKey: ['/api/proposals/templates', document?.customMetadata?.templateId],
    queryFn: async () => {
      if (!document?.customMetadata?.templateId) return null;
      const response = await fetch(`/api/proposals/templates/${document.customMetadata.templateId}`);
      if (!response.ok) throw new Error('Failed to fetch template');
      return response.json();
    },
    enabled: open && isTemplate && !!document?.customMetadata?.templateId
  });

  useEffect(() => {
    if (open && document) {
      setIsLoading(true);
      setPreviewError(false);
      // Small delay for professional loading experience
      setTimeout(() => setIsLoading(false), 800);
    }
  }, [open, document]);

  const renderElement = (section: GridSection) => {
    const baseStyle = {
      gridColumn: section.style.gridColumn,
      gridRow: section.style.gridRow,
      backgroundColor: section.style.backgroundColor,
      textAlign: section.style.textAlign as 'left' | 'center' | 'right',
      fontSize: section.style.fontSize,
      fontWeight: section.style.fontWeight,
      color: section.style.color,
      padding: section.style.padding,
    };

    const borderStyle = (section as any).showBorder ? {
      border: '1px solid #e2e8f0',
      borderRadius: '4px'
    } : {};

    switch (section.type) {
      case 'text':
        return (
          <div
            key={section.id}
            className="text-sm leading-relaxed p-2"
            style={{
              ...baseStyle,
              ...borderStyle,
              fontSize: section.content?.fontSize ? `${section.content.fontSize}px` : '14px',
              color: section.content?.color || '#000000',
              textAlign: section.content?.alignment || 'left'
            }}
            dangerouslySetInnerHTML={{ 
              __html: section.content?.content || 'Content placeholder...' 
            }}
          />
        );
      case 'image':
        return (
          <div
            key={section.id}
            className="relative p-1"
            style={{
              ...baseStyle,
              ...borderStyle,
              overflow: 'hidden',
              minHeight: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {section.content?.src ? (
              <img
                src={section.content.src}
                alt={section.content.filename || 'Template Image'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            ) : (
              <div className="text-gray-400 text-xs text-center p-4 border-2 border-dashed border-gray-300 rounded w-full h-full flex items-center justify-center">
                Image placeholder
              </div>
            )}
          </div>
        );
      case 'merge_field':
        return (
          <div
            key={section.id}
            className="p-2 font-mono text-sm"
            style={{
              ...baseStyle,
              backgroundColor: '#fefce8',
              border: '1px dashed #facc15',
              borderRadius: '4px'
            }}
          >
            {section.content?.fieldName || '{{merge_field}}'}
          </div>
        );
      case 'table':
        return (
          <div
            key={section.id}
            className="p-2"
            style={{
              ...baseStyle,
              ...borderStyle
            }}
          >
            {section.content?.data ? (
              <table className="w-full border-collapse border border-gray-300 text-xs">
                <tbody>
                  {section.content.data.map((row: string[], rowIndex: number) => (
                    <tr key={rowIndex}>
                      {row.map((cell: string, cellIndex: number) => (
                        <td 
                          key={cellIndex}
                          className={`border border-gray-300 p-1 ${
                            section.content.hasHeader && rowIndex === 0 
                              ? 'bg-gray-100 font-semibold' 
                              : ''
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-gray-400 text-xs text-center border border-gray-300 p-2">
                Table placeholder
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  const renderTemplatePage = (pageIndex: number, gridCols: number, gridRows: number, templateData: any) => {
    // Get page-specific settings or use defaults
    const pageSettings = templateData.pageSettings?.[pageIndex] || {
      margins: { top: 'normal', left: 'normal', right: 'normal', bottom: 'normal' },
      background: { type: 'solid', color: '#ffffff', opacity: 100 },
      header: { enabled: false, content: '' },
      footer: { enabled: false, content: '' }
    };

    // Use shared header/footer if available and page settings don't override
    const headerSettings = templateData.sharedHeaderFooter?.header || pageSettings.header;
    const footerSettings = templateData.sharedHeaderFooter?.footer || pageSettings.footer;
    
    const pageMargins = {
      paddingTop: getMarginInPixels(pageSettings.margins?.top || 'normal'),
      paddingLeft: getMarginInPixels(pageSettings.margins?.left || 'normal'),
      paddingRight: getMarginInPixels(pageSettings.margins?.right || 'normal'),
      paddingBottom: getMarginInPixels(pageSettings.margins?.bottom || 'normal'),
    };

    const backgroundStyle = pageSettings.background?.type === 'solid'
      ? { backgroundColor: pageSettings.background.color || '#ffffff' }
      : { 
          background: `linear-gradient(135deg, ${pageSettings.background?.color || '#ffffff'} 0%, #ffffff 100%)`,
          opacity: (pageSettings.background?.opacity || 100) / 100
        };

    // Filter grid sections for this page (if multi-page) or show all (if single page)
    const pageSections = templateData.gridSections?.filter((section: any) => 
      templateData.pageCount > 1 ? (section.pageIndex === pageIndex || section.pageIndex === undefined) : true
    ) || [];

    return (
      <div key={pageIndex} className="mb-8 last:mb-0">
        {/* Page Info */}
        {templateData.pageCount > 1 && (
          <div className="flex justify-center mb-2">
            <Badge variant="outline" className="text-xs">
              Page {pageIndex + 1} of {templateData.pageCount}
            </Badge>
          </div>
        )}
        
        {/* A4 Page Container */}
        <div className="flex justify-center">
          <div 
            className="border border-gray-300 shadow-lg bg-white"
            style={{
              width: '100%',
              maxWidth: '700px',
              aspectRatio: '210/297', // A4 aspect ratio
              ...backgroundStyle,
              ...pageMargins,
              position: 'relative'
            }}
          >
            {/* Header */}
            {headerSettings?.enabled && (
              <HeaderFooterRenderer
                type="header"
                settings={{
                  enabled: headerSettings.enabled,
                  content: headerSettings.content || '',
                  textAlign: (headerSettings as any).textAlign || 'left',
                  fontSize: (headerSettings as any).fontSize || 'medium',
                  fontWeight: (headerSettings as any).fontWeight || 'normal',
                  color: (headerSettings as any).color || '#374151'
                }}
                gridCols={gridCols}
                isEditor={false}
                marginStyle={{
                  paddingLeft: pageMargins.paddingLeft,
                  paddingRight: pageMargins.paddingRight 
                }}
              />
            )}

            {/* Content Grid */}
            <div
              className="w-full h-full relative"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                gap: '2px',
                paddingTop: headerSettings?.enabled ? '32px' : '8px',
                paddingBottom: footerSettings?.enabled ? '32px' : '8px',
              }}
            >
              {pageSections.map(renderElement)}
            </div>

            {/* Footer */}
            {footerSettings?.enabled && (
              <HeaderFooterRenderer
                type="footer"
                settings={{
                  enabled: footerSettings.enabled,
                  content: footerSettings.content || '',
                  textAlign: (footerSettings as any).textAlign || 'left',
                  fontSize: (footerSettings as any).fontSize || 'medium',
                  fontWeight: (footerSettings as any).fontWeight || 'normal',
                  color: (footerSettings as any).color || '#374151'
                }}
                gridCols={gridCols}
                isEditor={false}
                marginStyle={{
                  paddingLeft: pageMargins.paddingLeft,
                  paddingRight: pageMargins.paddingRight 
                }}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  const handleDownload = async () => {
    if (isTemplate && templateData) {
      try {
        // Generate HTML version that can be printed to PDF
        const response = await fetch('/api/proposals/templates/generate-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            templateId: document?.customMetadata?.templateId,
            templateData: templateData
          })
        });
        
        if (response.ok) {
          const htmlContent = await response.text();
          
          // Create a new window with the HTML content
          const printWindow = window.open('', '_blank', 'width=1200,height=800');
          if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            
            // Wait for content to load, then trigger print dialog
            printWindow.onload = () => {
              setTimeout(() => {
                printWindow.print();
                toast.success('PDF generation ready! Use browser print dialog to save as PDF.');
              }, 500);
            };
          } else {
            // Fallback: download as HTML file
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = window.URL.createObjectURL(blob);
            const a = window.document.createElement('a');
            a.href = url;
            a.download = `${templateData.name || document?.originalName || 'template'}.html`;
            window.document.body.appendChild(a);
            a.click();
            window.document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('Template downloaded as HTML. Open and print to PDF.');
          }
        } else {
          throw new Error('Failed to generate template HTML');
        }
      } catch (error) {
        console.error('Template generation error:', error);
        toast.error('Failed to generate template. Please try again.');
      }
      return;
    }
    
    if (document?.downloadUrl) {
      window.open(document.downloadUrl, '_blank');
    } else if (document?.cloudFileId) {
      window.open(`https://drive.google.com/uc?id=${document.cloudFileId}&export=download`, '_blank');
    }
  };

  if (!document) return null;

  const isPreviewable = document.mimeType?.includes('pdf') || 
                       document.mimeType?.includes('image') ||
                       document.mimeType?.includes('document') ||
                       document.mimeType?.includes('spreadsheet') ||
                       document.mimeType?.includes('presentation') ||
                       isTemplate;

  const getPreviewUrl = (): string => {
    if (isTemplate) return '';
    if (!document.cloudFileId) return '';
    return `https://drive.google.com/file/d/${document.cloudFileId}/preview`;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[95vw] sm:max-w-none p-0 flex flex-col">
        <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                {isTemplate ? (
                  <LayoutTemplate className="h-6 w-6 text-blue-600" />
                ) : (
                  <Eye className="h-6 w-6 text-blue-600" />
                )}
              </div>
              <div>
                <SheetTitle className="text-xl font-semibold text-gray-900">
                  {document.originalName}
                </SheetTitle>
                <SheetDescription className="text-sm text-gray-600">
                  {isTemplate ? 'Template Document Preview' : 'Document Details & Preview'}
                </SheetDescription>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={getFileTypeColor(document.fileType)} variant="outline">
                {document.fileType.toUpperCase()}
              </Badge>
              {isTemplate && (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200" variant="outline">
                  <LayoutTemplate className="h-3 w-3 mr-1" />
                  TEMPLATE
                </Badge>
              )}
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Document Metadata Panel */}
          <div className="w-80 bg-gray-50 border-r flex flex-col">
            {/* Fixed Header */}
            <div className="p-6 border-b bg-gray-50 shrink-0">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Document Information
              </h3>
            </div>
            
            {/* Scrollable Content */}
            <ScrollArea className="flex-1">
              <div className="p-6">
                <div className="space-y-4 text-sm">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-2 mb-3">
                      <FileType className="h-4 w-4 text-gray-500" />
                      <div className="flex-1">
                        <p className="font-medium text-gray-700">File Name</p>
                        <p className="text-gray-600 break-all text-xs">{document.originalName}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-2 gap-3">
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-2">
                        <Tag className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="font-medium text-gray-700 text-xs">Size</p>
                          <p className="text-gray-600 text-xs">{formatFileSize(document.fileSize)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-2">
                        <Folder className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="font-medium text-gray-700 text-xs">Category</p>
                          <p className="text-gray-600 text-xs">{document.taxonomyName}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {document.description && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-2">
                        <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                        <div>
                          <p className="font-medium text-gray-700">Description</p>
                          <p className="text-gray-600 text-sm leading-relaxed">{document.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 gap-3">
                  {document.linkedEntityName && (
                    <Card>
                      <CardContent className="p-3">
                        <div className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4 text-gray-500" />
                          <div>
                            <p className="font-medium text-gray-700 text-xs">Linked To</p>
                            <p className="text-gray-600 text-xs">{document.linkedEntityName}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="font-medium text-gray-700 text-xs">Created By</p>
                          <p className="text-gray-600 text-xs">{document.createdByName || (userInfo?.username ? `${userInfo.username}${userInfo.email ? ` (${userInfo.email})` : ''}` : 'Unknown User')}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="font-medium text-gray-700 text-xs">Created</p>
                          <p className="text-gray-600 text-xs">
                            {new Date(document.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Template-specific info */}
                {isTemplate && templateData && (
                  <Card className="border-emerald-200 bg-emerald-50">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 mb-2">
                          <Grid3X3 className="h-4 w-4 text-emerald-600" />
                          <p className="font-medium text-emerald-800">Template Layout</p>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-emerald-700">Grid Size:</span>
                            <span className="text-emerald-800 font-medium">
                              {templateData.gridConfiguration?.columns || templateData.gridCols || 12}×{templateData.gridConfiguration?.rows || templateData.gridRows || 8}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-emerald-700">Pages:</span>
                            <span className="text-emerald-800 font-medium">
                              {templateData.pageCount || 1}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-emerald-700">Industry:</span>
                            <span className="text-emerald-800 font-medium">
                              {templateData.industry}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            {/* Tags Section */}
            {document.tags.length > 0 && (
              <div className="p-4 border-b">
                <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Tags
                </h4>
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
              <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
                <Download className="h-4 w-4" />
                Actions
              </h4>
              <div className="space-y-3">
                <Button 
                  variant="default" 
                  size="default"
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-2.5 px-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200"
                  onClick={handleDownload}
                  disabled={isLoading}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isTemplate ? 'Download as PDF' : 'Download'}
                </Button>
                <p className="text-xs text-gray-500 text-center">
                  {isTemplate ? 'Generate PDF version' : 'Download original file'}
                </p>
              </div>
            </div>

            </ScrollArea>
          </div>

          {/* Document Preview Panel */}
          <div className="flex-1 flex flex-col bg-white">
            <div className="p-4 border-b bg-gray-50">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  {isTemplate ? (
                    <>
                      <LayoutTemplate className="h-5 w-5" />
                      Template Preview
                    </>
                  ) : (
                    <>
                      <Eye className="h-5 w-5" />
                      Document Preview
                    </>
                  )}
                </h3>
                {isTemplate && templateData && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Layers className="h-4 w-4" />
                    <span>{templateData.pageCount || 1} page{(templateData.pageCount || 1) > 1 ? 's' : ''}</span>
                    <span>•</span>
                    <span>{templateData.gridConfiguration?.columns || templateData.gridCols || 12}×{templateData.gridConfiguration?.rows || templateData.gridRows || 8} grid</span>
                  </div>
                )}
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-6">
                {isLoading || templateLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="text-center">
                      <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                      <p className="text-sm text-gray-600">
                        {isTemplate ? 'Loading template preview...' : 'Loading document preview...'}
                      </p>
                    </div>
                  </div>
                ) : isTemplate && templateData ? (
                  <div className="space-y-6">
                    {/* Template Info Header */}
                    <div className="mb-8 p-6 bg-gradient-to-r from-emerald-50 to-green-50 rounded-lg border border-emerald-200">
                      <h3 className="font-semibold text-emerald-900 text-lg mb-2">{templateData.name}</h3>
                      <p className="text-sm text-emerald-700 mb-4">
                        {templateData.pageCount > 1 ? `Multi-page template with ${templateData.pageCount || 1} pages` : 'Single-page template'} • 
                        Grid: {templateData.gridConfiguration?.columns || templateData.gridCols || 12} columns × {templateData.gridConfiguration?.rows || templateData.gridRows || 8} rows • A4 format (210mm × 297mm)
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">
                          {templateData.componentType?.toUpperCase().replace('_', ' ') || 'TEMPLATE'}
                        </Badge>
                        <Badge variant="outline" className="border-emerald-300">
                          {templateData.industry}
                        </Badge>
                        {templateData.pageCount > 1 && (
                          <Badge variant="outline" className="border-emerald-300">
                            <Layers className="h-3 w-3 mr-1" />
                            {templateData.pageCount || 1} pages
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Template Pages - Flowing Layout */}
                    <div className="space-y-6">
                      {templateData.gridSections && templateData.gridSections.length > 0 ? (
                        Array.from({ length: templateData.pageCount || 1 }).map((_, index) => 
                          renderTemplatePage(index, templateData.gridConfiguration?.columns || templateData.gridCols || 12, templateData.gridConfiguration?.rows || templateData.gridRows || 8, templateData)
                        )
                      ) : (
                        <div className="text-center py-12 text-gray-500">
                          <LayoutTemplate className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <p>Template structure not available</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : previewError || !isPreviewable ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="text-center max-w-md">
                      <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h4 className="text-lg font-medium text-gray-900 mb-2">
                        {previewError ? 'Preview Not Available' : 'Preview Not Supported'}
                      </h4>
                      <p className="text-sm text-gray-600 mb-4">
                        {previewError 
                          ? 'Unable to load document preview. The file may be private or require special permissions.'
                          : 'This file type cannot be previewed directly. You can download the file to view it.'
                        }
                      </p>
                      <Button 
                        variant="default"
                        className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5"
                        onClick={handleDownload}
                        disabled={isLoading}
                      >
                        <Download className="h-4 w-4 mr-3" />
                        {isTemplate ? 'Download as PDF' : 'Download Document'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <iframe
                    src={getPreviewUrl()}
                    className="w-full min-h-[600px] border-0 rounded-lg shadow-sm"
                    title={`Preview of ${document.originalName}`}
                    onError={() => setPreviewError(true)}
                    onLoad={() => {
                      setIsLoading(false);
                      setPreviewError(false);
                    }}
                  />
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}