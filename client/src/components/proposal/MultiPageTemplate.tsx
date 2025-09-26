import React, { useState, useCallback } from 'react';
import { PageSettings } from './PageProperties';
import { GridSection } from './TemplateBuilder';

interface PageData {
  id: number;
  title: string;
  gridSections: GridSection[];
  settings: PageSettings;
}

interface MultiPageTemplateProps {
  initialPages?: PageData[];
  sharedHeaderFooter: {
    header: { 
      enabled: boolean; 
      content: string;
      textAlign: 'left' | 'center' | 'right';
      fontSize: 'small' | 'medium' | 'large';
      fontWeight: 'normal' | 'bold';
      color: string;
    };
    footer: { 
      enabled: boolean; 
      content: string;
      textAlign: 'left' | 'center' | 'right';
      fontSize: 'small' | 'medium' | 'large';
      fontWeight: 'normal' | 'bold';
      color: string;
    };
  };
  onPagesChange: (pages: PageData[]) => void;
  onSharedHeaderFooterChange: (headerFooter: any) => void;
  componentType: string;
}

const MultiPageTemplate: React.FC<MultiPageTemplateProps> = ({
  initialPages = [],
  sharedHeaderFooter,
  onPagesChange,
  onSharedHeaderFooterChange,
  componentType
}) => {
  const [pages, setPages] = useState<PageData[]>(() => {
    if (initialPages.length === 0) {
      // Create default first page
      return [{
        id: 1,
        title: 'Page 1',
        gridSections: [],
        settings: {
          margins: { top: 20, right: 20, bottom: 20, left: 20 },
          background: { type: 'color', color: '#ffffff' },
          header: {
            enabled: sharedHeaderFooter.header.enabled,
            content: sharedHeaderFooter.header.content,
            textAlign: sharedHeaderFooter.header.textAlign || 'left',
            fontSize: sharedHeaderFooter.header.fontSize || 'medium',
            fontWeight: sharedHeaderFooter.header.fontWeight || 'normal',
            color: sharedHeaderFooter.header.color || '#374151'
          },
          footer: {
            enabled: sharedHeaderFooter.footer.enabled,
            content: sharedHeaderFooter.footer.content,
            textAlign: sharedHeaderFooter.footer.textAlign || 'left',
            fontSize: sharedHeaderFooter.footer.fontSize || 'medium',
            fontWeight: sharedHeaderFooter.footer.fontWeight || 'normal',
            color: sharedHeaderFooter.footer.color || '#374151'
          }
        }
      }];
    }
    return initialPages;
  });

  const [currentPageId, setCurrentPageId] = useState<number>(1);

  const addPage = useCallback(() => {
    const newPageId = Math.max(...pages.map(p => p.id)) + 1;
    const newPage: PageData = {
      id: newPageId,
      title: `Page ${newPageId}`,
      gridSections: [],
      settings: {
        margins: { top: 20, right: 20, bottom: 20, left: 20 },
        background: { type: 'color', color: '#ffffff' },
        header: {
          enabled: sharedHeaderFooter.header.enabled,
          content: sharedHeaderFooter.header.content,
          textAlign: sharedHeaderFooter.header.textAlign || 'left',
          fontSize: sharedHeaderFooter.header.fontSize || 'medium',
          fontWeight: sharedHeaderFooter.header.fontWeight || 'normal',
          color: sharedHeaderFooter.header.color || '#374151'
        },
        footer: {
          enabled: sharedHeaderFooter.footer.enabled,
          content: sharedHeaderFooter.footer.content,
          textAlign: sharedHeaderFooter.footer.textAlign || 'left',
          fontSize: sharedHeaderFooter.footer.fontSize || 'medium',
          fontWeight: sharedHeaderFooter.footer.fontWeight || 'normal',
          color: sharedHeaderFooter.footer.color || '#374151'
        }
      }
    };

    const updatedPages = [...pages, newPage];
    setPages(updatedPages);
    setCurrentPageId(newPageId);
    onPagesChange(updatedPages);
  }, [pages, sharedHeaderFooter, onPagesChange]);

  const deletePage = useCallback((pageId: number) => {
    if (pages.length <= 1) return; // Don't delete the last page

    const updatedPages = pages.filter(p => p.id !== pageId);
    setPages(updatedPages);
    
    // If we're deleting the current page, switch to first available page
    if (currentPageId === pageId) {
      setCurrentPageId(updatedPages[0].id);
    }
    
    onPagesChange(updatedPages);
  }, [pages, currentPageId, onPagesChange]);

  const updatePage = useCallback((pageId: number, updates: Partial<PageData>) => {
    const updatedPages = pages.map(page => 
      page.id === pageId ? { ...page, ...updates } : page
    );
    setPages(updatedPages);
    onPagesChange(updatedPages);
  }, [pages, onPagesChange]);

  const updateSharedHeaderFooter = useCallback((updates: any) => {
    const updatedHeaderFooter = { ...sharedHeaderFooter, ...updates };
    
    // Update all pages with new shared header/footer
    const updatedPages = pages.map(page => ({
      ...page,
      settings: {
        ...page.settings,
        header: {
          enabled: updatedHeaderFooter.header.enabled,
          content: updatedHeaderFooter.header.content,
          textAlign: updatedHeaderFooter.header.textAlign || 'left',
          fontSize: updatedHeaderFooter.header.fontSize || 'medium',
          fontWeight: updatedHeaderFooter.header.fontWeight || 'normal',
          color: updatedHeaderFooter.header.color || '#374151'
        },
        footer: {
          enabled: updatedHeaderFooter.footer.enabled,
          content: updatedHeaderFooter.footer.content,
          textAlign: updatedHeaderFooter.footer.textAlign || 'left',
          fontSize: updatedHeaderFooter.footer.fontSize || 'medium',
          fontWeight: updatedHeaderFooter.footer.fontWeight || 'normal',
          color: updatedHeaderFooter.footer.color || '#374151'
        }
      }
    }));
    
    setPages(updatedPages);
    onSharedHeaderFooterChange(updatedHeaderFooter);
    onPagesChange(updatedPages);
  }, [pages, sharedHeaderFooter, onSharedHeaderFooterChange, onPagesChange]);

  const getCurrentPage = () => {
    return pages.find(page => page.id === currentPageId) || pages[0];
  };

  const getPageNavigationData = () => {
    return pages.map(page => ({
      id: page.id,
      title: page.title,
      elementCount: page.gridSections.length,
      hasHeader: page.settings.header.enabled,
      hasFooter: page.settings.footer.enabled
    }));
  };

  return {
    pages,
    currentPageId,
    setCurrentPageId,
    addPage,
    deletePage,
    updatePage,
    updateSharedHeaderFooter,
    getCurrentPage,
    getPageNavigationData
  };
};

export default MultiPageTemplate;