import React from 'react';
import { X, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { TextElement, ImageElement, FieldElement, TableElement } from './elements';
import HeaderFooterRenderer from './HeaderFooterRenderer';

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

interface TemplatePreviewProps {
  isOpen: boolean;
  onClose: () => void;
  templateName: string;
  componentType: string;
  industry: string;
  pages: PageData[];
  gridCols: number;
  gridRows: number;
  isMultiPage: boolean;
}

const TemplatePreview: React.FC<TemplatePreviewProps> = ({
  isOpen,
  onClose,
  templateName,
  componentType,
  industry,
  pages,
  gridCols,
  gridRows,
  isMultiPage
}) => {
  const [currentPreviewPage, setCurrentPreviewPage] = React.useState(0);

  const getMarginInPixels = (margin: 'normal' | 'narrow' | 'wide') => {
    switch (margin) {
      case 'narrow': return '18px';
      case 'normal': return '36px'; 
      case 'wide': return '54px';
      default: return '36px';
    }
  };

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

    // Add border styling if showBorder is enabled
    const borderStyle = (section as any).showBorder ? {
      border: '1px solid #e2e8f0',
      borderRadius: '4px'
    } : {};

    // For preview mode, we need to render content directly without interactive controls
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
              __html: section.content?.content || 'Click to edit text content...' 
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
                alt={section.content.filename || 'Image'}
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

  const renderPage = (page: PageData, index: number) => {
    const pageMargins = {
      paddingTop: getMarginInPixels(page.settings.margins.top),
      paddingLeft: getMarginInPixels(page.settings.margins.left),
      paddingRight: getMarginInPixels(page.settings.margins.right),
      paddingBottom: getMarginInPixels(page.settings.margins.bottom),
    };

    const backgroundStyle = page.settings.background.type === 'solid'
      ? { backgroundColor: page.settings.background.color }
      : { 
          background: `linear-gradient(135deg, ${page.settings.background.color} 0%, #ffffff 100%)`,
          opacity: page.settings.background.opacity / 100
        };

    return (
      <div key={page.id} className="mb-8">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" />
            <span className="font-medium text-gray-900">{page.title}</span>
            <Badge variant="outline" className="text-xs">
              Page {index + 1} of {pages.length}
            </Badge>
          </div>
          <div className="text-xs text-gray-600">
            {page.gridSections.length} element{page.gridSections.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* A4 Page Container */}
        <div className="flex justify-center">
          <div 
            className="border border-gray-300 shadow-lg bg-white"
            style={{
              width: '100%',
              maxWidth: '600px',
              aspectRatio: '210/297', // A4 aspect ratio
              ...backgroundStyle,
              ...pageMargins,
              position: 'relative'
            }}
          >
            {/* Header */}
            <HeaderFooterRenderer
              type="header"
              settings={{
                enabled: page.settings.header.enabled,
                content: page.settings.header.content,
                textAlign: (page.settings.header as any).textAlign || 'left',
                fontSize: (page.settings.header as any).fontSize || 'medium',
                fontWeight: (page.settings.header as any).fontWeight || 'normal',
                color: (page.settings.header as any).color || '#374151'
              }}
              gridCols={gridCols}
              isEditor={false}
              marginStyle={{
                paddingLeft: pageMargins.paddingLeft,
                paddingRight: pageMargins.paddingRight 
              }}
            />

            {/* Content Grid */}
            <div
              className="w-full h-full relative"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                gap: '1px',
                paddingTop: page.settings.header.enabled ? '24px' : '0',
                paddingBottom: page.settings.footer.enabled ? '24px' : '0',
              }}
            >
              {page.gridSections.map(renderElement)}
            </div>

            {/* Footer */}
            <HeaderFooterRenderer
              type="footer"
              settings={{
                enabled: page.settings.footer.enabled,
                content: page.settings.footer.content,
                textAlign: (page.settings.footer as any).textAlign || 'left',
                fontSize: (page.settings.footer as any).fontSize || 'medium',
                fontWeight: (page.settings.footer as any).fontWeight || 'normal',
                color: (page.settings.footer as any).color || '#374151'
              }}
              gridCols={gridCols}
              isEditor={false}
              marginStyle={{
                paddingLeft: pageMargins.paddingLeft,
                paddingRight: pageMargins.paddingRight 
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  // Debug the pages data
  React.useEffect(() => {
    if (isOpen && pages.length > 0) {
      console.log('Preview opened with pages:', pages);
      pages.forEach((page, index) => {
        console.log(`Page ${index + 1}:`, page.gridSections.length, 'sections', page.gridSections);
      });
    }
  }, [isOpen, pages]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div>
            <DialogTitle className="text-xl font-bold">Template Preview</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Preview your template design as it will appear in final documents
            </DialogDescription>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary">{componentType.toUpperCase().replace('_', ' ')}</Badge>
              <Badge variant="outline">{industry}</Badge>
              <Badge variant="outline">
                {isMultiPage ? `${pages.length} pages` : 'Single page'}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-6">
          {/* Template Info */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-900">{templateName}</h3>
            <p className="text-sm text-blue-700 mt-1">
              {isMultiPage ? `Multi-page template with ${pages.length} pages` : 'Single-page template'} • 
              Grid: {gridCols} columns × {gridRows} rows • A4 format (210mm × 297mm)
            </p>
          </div>

          {/* Multi-page Navigation */}
          {isMultiPage && pages.length > 1 && (
            <div className="flex items-center justify-center gap-4 mb-6">
              <Button
                onClick={() => setCurrentPreviewPage(Math.max(0, currentPreviewPage - 1))}
                disabled={currentPreviewPage === 0}
                size="sm"
                variant="outline"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              
              <div className="flex items-center gap-2">
                {pages.map((_, index) => (
                  <Button
                    key={index}
                    onClick={() => setCurrentPreviewPage(index)}
                    size="sm"
                    variant={currentPreviewPage === index ? "default" : "outline"}
                    className="px-3"
                  >
                    {index + 1}
                  </Button>
                ))}
              </div>
              
              <Button
                onClick={() => setCurrentPreviewPage(Math.min(pages.length - 1, currentPreviewPage + 1))}
                disabled={currentPreviewPage === pages.length - 1}
                size="sm"
                variant="outline"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}

          {/* Page Content */}
          <div className="space-y-8">
            {isMultiPage ? (
              // Show single page for multi-page templates
              pages[currentPreviewPage] && renderPage(pages[currentPreviewPage], currentPreviewPage)
            ) : (
              // Show all pages for single page or complete view
              pages.map((page, index) => renderPage(page, index))
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Close Preview
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TemplatePreview;