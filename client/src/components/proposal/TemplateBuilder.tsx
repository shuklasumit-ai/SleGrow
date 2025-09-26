import React, { useState, useRef, useEffect } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { 
  Grid, 
  Type, 
  Image, 
  Database,
  Table,
  Settings, 
  Plus, 
  Minus,
  Trash2, 
  Upload, 
  Move,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  X,
  Grid3X3,
  FileCheck,
  Target,
  Check,
  FileText,
  Info,
  Layout
} from 'lucide-react';
import PageProperties, { PageSettings } from './PageProperties';
import { 
  TextElement, 
  ImageElement, 
  FieldElement, 
  TableElement,
  TextElementProperties,
  ImageElementProperties,
  FieldElementProperties,
  TableElementProperties,
  type ElementData
} from './elements';
import HeaderFooterRenderer from './HeaderFooterRenderer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import MultiPageControls from './MultiPageControls';
import PageNavigator from './PageNavigator';
import MultiPageTemplate from './MultiPageTemplate';
import PageNavigationBar from './PageNavigationBar';
import GridLayoutManager, { useGridLayout, type LayoutSettings } from './GridLayoutManager';

export interface GridSection {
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

interface PageData {
  id: number;
  title: string;
  gridSections: GridSection[];
  settings: PageSettings;
}

interface TemplateBuilderProps {
  componentType: string;
  onTemplateCreate: (templateData: any) => void;
  editingTemplate?: any;
  isComponentTypesCollapsed?: boolean;
  setIsComponentTypesCollapsed?: (collapsed: boolean) => void;
  onComponentTypeChange?: (type: string) => void;
}

const TemplateBuilder = React.forwardRef<any, TemplateBuilderProps>(({ 
  componentType, 
  onTemplateCreate, 
  editingTemplate, 
  isComponentTypesCollapsed = false, 
  setIsComponentTypesCollapsed = () => {},
  onComponentTypeChange
}, ref) => {
  const [templateName, setTemplateName] = useState(editingTemplate?.name || '');
  const [templateDescription, setTemplateDescription] = useState(editingTemplate?.description || '');
  const [industry, setIndustry] = useState(editingTemplate?.industry || 'general');
  const [gridSections, setGridSections] = useState<GridSection[]>(editingTemplate?.gridSections || []);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  // A4 page dimensions: 210mm x 297mm (8.27" x 11.69")
  // Simple column layout optimized for document design
  const [gridCols, setGridCols] = useState(editingTemplate?.gridConfiguration?.columns || 2);
  const [gridRows, setGridRows] = useState(editingTemplate?.gridConfiguration?.rows || 16); // More rows for A4 height
  // Component types panel state is now managed by parent component
  const [isPagePropertiesOpen, setIsPagePropertiesOpen] = useState(false);
  const [pageSettings, setPageSettings] = useState<PageSettings>(() => {
    // Initialize from existing template data if available
    const existingPageSettings = editingTemplate?.pageSettings?.[1] || editingTemplate?.pageSettings?.["1"];
    return {
      margins: existingPageSettings?.margins || {
        top: 'normal',
        left: 'normal',
        right: 'normal',
        bottom: 'normal'
      },
      background: existingPageSettings?.background || {
        type: 'solid',
        color: '#ffffff',
        opacity: 100
      },
      header: existingPageSettings?.header || {
        enabled: false,
        content: ''
      },
      footer: existingPageSettings?.footer || {
        enabled: false,
        content: ''
      }
    };
  });
  
  // Multi-page template state
  const [isMultiPage, setIsMultiPage] = useState(editingTemplate?.pageCount > 1 || false);
  const [pages, setPages] = useState<PageData[]>(() => {
    if (editingTemplate?.pages && editingTemplate.pages.length > 0) {
      return editingTemplate.pages;
    }
    
    // Get the correct page settings for initialization
    const existingPageSettings = editingTemplate?.pageSettings?.[1] || editingTemplate?.pageSettings?.["1"];
    const initialPageSettings = existingPageSettings || {
      margins: { top: 'normal', left: 'normal', right: 'normal', bottom: 'normal' },
      background: { type: 'solid', color: '#ffffff', opacity: 100 },
      header: { 
        enabled: false, 
        content: '', 
        textAlign: 'left',
        fontSize: 'medium',
        fontWeight: 'normal',
        color: '#374151'
      },
      footer: { 
        enabled: false, 
        content: '', 
        textAlign: 'left',
        fontSize: 'medium',
        fontWeight: 'normal',
        color: '#374151'
      }
    };
    
    // Initialize with single page using existing gridSections
    return [{
      id: 1,
      title: 'Page 1',
      gridSections: editingTemplate?.gridSections || [],
      settings: initialPageSettings
    }];
  });
  const [currentPageId, setCurrentPageId] = useState<number>(1);
  const [sharedHeaderFooter, setSharedHeaderFooter] = useState(() => {
    // Initialize from existing template data if available
    const existingShared = editingTemplate?.sharedHeaderFooter;
    return {
      header: existingShared?.header || { 
        enabled: false, 
        content: '', 
        textAlign: 'left',
        fontSize: 'medium',
        fontWeight: 'normal',
        color: '#374151'
      },
      footer: existingShared?.footer || { 
        enabled: false, 
        content: '', 
        textAlign: 'left',
        fontSize: 'medium',
        fontWeight: 'normal',
        color: '#374151'
      }
    };
  });

  // Sync gridSections with current page when it changes
  React.useEffect(() => {
    const currentPage = pages.find(p => p.id === currentPageId);
    if (currentPage && !isMultiPage) {
      // Update single page with current gridSections
      setPages(prev => prev.map(page => 
        page.id === currentPageId 
          ? { ...page, gridSections: gridSections }
          : page
      ));
    }
  }, [gridSections, currentPageId, isMultiPage]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Expose methods to parent component via ref
  React.useImperativeHandle(ref, () => ({
    getTemplateName: () => templateName,
    getIndustry: () => industry,
    getPages: () => {
      // Update current page data before returning
      const updatedPages = pages.map(page =>
        page.id === currentPageId
          ? { ...page, gridSections: gridSections, settings: pageSettings }
          : page
      );
      return updatedPages;
    },
    getGridCols: () => gridCols,
    getGridRows: () => gridRows,
    getIsMultiPage: () => isMultiPage,
    getCurrentPageId: () => currentPageId,
    handleSave: () => saveTemplate(),
    saveTemplate: () => saveTemplate()
  }));

  // Convert margin settings to pixel values for proper A4 display
  // A4 is 210mm × 297mm, our preview is ~600px wide (aspect ratio maintained)
  // 1 inch = 25.4mm, so we scale appropriately for the preview
  const getMarginInPixels = (margin: 'normal' | 'narrow' | 'wide') => {
    switch (margin) {
      case 'narrow': return '18px'; // 0.5 inch = 12.7mm
      case 'normal': return '36px'; // 1 inch = 25.4mm  
      case 'wide': return '54px';   // 1.5 inch = 38.1mm
      default: return '36px';
    }
  };

  // Component types for the proposal template
  const componentTypes = [
    {
      id: 'cover_page',
      name: 'Cover Page',
      description: 'Professional cover pages with branding and client information',
      icon: <FileText className="h-4 w-4" />,
      color: 'bg-blue-100 text-blue-600'
    },
    {
      id: 'executive_summary',
      name: 'Executive Summary',
      description: 'Compelling summaries with key proposal highlights',
      icon: <Target className="h-4 w-4" />,
      color: 'bg-green-100 text-green-600'
    },
    {
      id: 'product_specification',
      name: 'Product Specification',
      description: 'Detailed product and service specifications',
      icon: <Settings className="h-4 w-4" />,
      color: 'bg-purple-100 text-purple-600'
    },
    {
      id: 'special_conditions',
      name: 'Special Conditions',
      description: 'Terms, conditions, and legal requirements',
      icon: <FileCheck className="h-4 w-4" />,
      color: 'bg-orange-100 text-orange-600'
    },
    {
      id: 'conclusion_page',
      name: 'Conclusion Page',
      description: 'Call-to-action and next steps',
      icon: <Check className="h-4 w-4" />,
      color: 'bg-teal-100 text-teal-600'
    }
  ];

  // Available merge fields based on component type
  const getMergeFields = () => {
    const commonFields = [
      { label: 'Company Name', value: '{{company_name}}' },
      { label: 'Client Name', value: '{{client_name}}' },
      { label: 'Contact Person', value: '{{contact_person}}' },
      { label: 'Proposal Date', value: '{{proposal_date}}' },
      { label: 'Proposal Number', value: '{{proposal_number}}' }
    ];

    const typeSpecificFields: Record<string, any[]> = {
      cover_page: [
        { label: 'Company Logo', value: '{{company_logo}}' },
        { label: 'Client Logo', value: '{{client_logo}}' },
        { label: 'Proposal Title', value: '{{proposal_title}}' }
      ],
      executive_summary: [
        { label: 'Total Value', value: '{{total_value}}' },
        { label: 'Project Duration', value: '{{project_duration}}' },
        { label: 'Key Benefits', value: '{{key_benefits}}' }
      ],
      product_specification: [
        { label: 'Product List', value: '{{product_list}}' },
        { label: 'Technical Specs', value: '{{technical_specs}}' },
        { label: 'Service Details', value: '{{service_details}}' }
      ],
      special_conditions: [
        { label: 'Payment Terms', value: '{{payment_terms}}' },
        { label: 'Delivery Terms', value: '{{delivery_terms}}' },
        { label: 'Legal Conditions', value: '{{legal_conditions}}' }
      ],
      conclusion_page: [
        { label: 'Next Steps', value: '{{next_steps}}' },
        { label: 'Contact Information', value: '{{contact_info}}' },
        { label: 'Signature Block', value: '{{signature_block}}' }
      ]
    };

    return [...commonFields, ...(typeSpecificFields[componentType] || [])];
  };

  const addGridSection = (type: GridSection['type']) => {
    // Find the next available position without overlapping
    const occupiedCells = new Set<string>();
    gridSections.forEach(section => {
      const gridRowParts = section.style.gridRow.split(' / ');
      const gridColParts = section.style.gridColumn.split(' / ');
      
      const startRow = parseInt(gridRowParts[0]);
      const endRow = gridRowParts[1] === '-1' ? gridRows + 1 : parseInt(gridRowParts[1]);
      const startCol = parseInt(gridColParts[0]);
      const endCol = gridColParts[1] === '-1' ? gridCols + 1 : parseInt(gridColParts[1]);
      
      // Mark all cells occupied by this section
      for (let row = startRow; row < endRow; row++) {
        for (let col = startCol; col < endCol; col++) {
          occupiedCells.add(`${row}-${col}`);
        }
      }
    });

    // Find first available position (row by row, left to right)
    let targetRow = 1;
    let targetCol = 1;
    let found = false;
    
    // Start after header if enabled
    const startRow = pageSettings.header.enabled ? 2 : 1;
    const endRow = pageSettings.footer.enabled ? gridRows : gridRows + 1;
    
    // Search for an empty cell, avoiding header/footer
    for (let row = startRow; row < endRow && !found; row++) {
      for (let col = 1; col <= gridCols && !found; col++) {
        if (!occupiedCells.has(`${row}-${col}`)) {
          targetRow = row;
          targetCol = col;
          found = true;
        }
      }
    }
    
    // If no space found, add at the end of available area
    if (!found) {
      targetRow = endRow - 1;
      targetCol = 1;
    }

    // Initialize content based on element type
    let initialContent;
    switch (type) {
      case 'text':
        initialContent = {
          content: 'Click to edit text content...',
          fontSize: 14,
          color: '#000000',
          alignment: 'left'
        };
        break;
      case 'image':
        initialContent = {
          src: '',
          alt: '',
          width: 80,
          height: 80,
          objectFit: 'cover'
        };
        break;
      case 'merge_field':
        initialContent = {
          fieldType: 'account_name',
          fieldName: '',
          format: '',
          fontSize: 14,
          color: '#7c3aed',
          alignment: 'left'
        };
        break;
      case 'table':
        initialContent = {
          rows: 3,
          cols: 3,
          data: [
            ['Header 1', 'Header 2', 'Header 3'],
            ['Cell 1,1', 'Cell 1,2', 'Cell 1,3'],
            ['Cell 2,1', 'Cell 2,2', 'Cell 2,3']
          ],
          hasHeader: true,
          headerBgColor: '#f3f4f6',
          headerTextColor: '#374151',
          cellBgColor: '#ffffff',
          cellTextColor: '#374151'
        };
        break;
      default:
        initialContent = {};
    }

    const newSection: GridSection = {
      id: `section_${Date.now()}`,
      type,
      content: initialContent,
      style: {
        gridColumn: `${targetCol} / ${targetCol + 1}`, // Single column initially
        gridRow: `${targetRow} / ${targetRow + 1}`, // Single row initially
        backgroundColor: 'transparent',
        textAlign: 'left',
        fontSize: '12pt',
        fontWeight: 'normal',
        color: '#000000',
        padding: '4px'
      }
    };
    setGridSections([...gridSections, newSection]);
    setSelectedSection(newSection.id);
  };

  const updateSection = (id: string, updates: Partial<GridSection>) => {
    setGridSections(prev => prev.map(section => 
      section.id === id ? { 
        ...section, 
        ...updates,
        // Ensure content is deeply merged
        content: updates.content ? { ...section.content, ...updates.content } : section.content
      } : section
    ));
  };

  // Multi-page management methods
  const handleAddPage = () => {
    // Save current page data first
    const updatedCurrentPages = pages.map(page =>
      page.id === currentPageId
        ? { ...page, gridSections: gridSections, settings: pageSettings }
        : page
    );
    
    const newPageId = Math.max(...pages.map(p => p.id)) + 1;
    const newPage: PageData = {
      id: newPageId,
      title: `Page ${newPageId}`,
      gridSections: [],
      settings: {
        ...pageSettings,
        header: sharedHeaderFooter.header,
        footer: sharedHeaderFooter.footer
      }
    };
    
    const finalPages = [...updatedCurrentPages, newPage];
    setPages(finalPages);
    setCurrentPageId(newPageId);
    setIsMultiPage(true);
    
    // Clear current grid sections for new page
    setGridSections([]);
    setSelectedSection(null);
    
    console.log('Added new page:', newPageId, 'Total pages:', finalPages.length);
  };

  const handleDeletePage = (pageId: number) => {
    if (pages.length <= 1) return;

    const updatedPages = pages.filter(p => p.id !== pageId);
    setPages(updatedPages);
    
    // If deleting current page, switch to first available page
    if (currentPageId === pageId) {
      const newCurrentPage = updatedPages[0];
      setCurrentPageId(newCurrentPage.id);
      setGridSections(newCurrentPage.gridSections);
      setPageSettings(newCurrentPage.settings);
    }
    
    // If only one page left, switch back to single page mode
    if (updatedPages.length === 1) {
      setIsMultiPage(false);
    }
    
    console.log('Deleted page:', pageId, 'Remaining pages:', updatedPages.length);
  };

  const handlePageChange = (pageId: number) => {
    console.log('Switching from page', currentPageId, 'to page', pageId);
    
    // Save current page data before switching
    const updatedPages = pages.map(page =>
      page.id === currentPageId
        ? { ...page, gridSections: gridSections, settings: pageSettings }
        : page
    );
    setPages(updatedPages);

    // Switch to new page
    setCurrentPageId(pageId);
    const newPage = updatedPages.find(p => p.id === pageId);
    if (newPage) {
      console.log('Loading page data:', newPage.gridSections.length, 'sections');
      setGridSections(newPage.gridSections);
      setPageSettings(newPage.settings);
    }
    
    // Clear selection when switching pages
    setSelectedSection(null);
  };

  const getCurrentPage = () => {
    return pages.find(page => page.id === currentPageId) || pages[0];
  };

  const updateSharedHeaderFooter = (updates: any) => {
    const updatedHeaderFooter = { ...sharedHeaderFooter, ...updates };
    setSharedHeaderFooter(updatedHeaderFooter);
    
    // Update all pages with new shared header/footer
    const updatedPages = pages.map(page => ({
      ...page,
      settings: {
        ...page.settings,
        header: updatedHeaderFooter.header,
        footer: updatedHeaderFooter.footer
      }
    }));
    setPages(updatedPages);
    
    // Update current page settings
    setPageSettings(prev => ({
      ...prev,
      header: updatedHeaderFooter.header,
      footer: updatedHeaderFooter.footer
    }));
  };

  const deleteSection = (id: string) => {
    setGridSections(gridSections.filter(section => section.id !== id));
    if (selectedSection === id) {
      setSelectedSection(null);
    }
  };

  const handleImageUpload = (sectionId: string, file: File) => {
    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }

    // In a real implementation, this would upload to cloud storage
    const reader = new FileReader();
    reader.onload = (e) => {
      updateSection(sectionId, {
        content: {
          url: e.target?.result,
          filename: file.name,
          size: file.size,
          fit: 'contain',
          width: '80%',
          height: '80%'
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const saveTemplate = () => {
    // Validate required fields
    if (!templateName.trim()) {
      alert('Please enter a template name before saving.');
      return;
    }

    // Update current page data before saving
    const currentPage = pages.find(p => p.id === currentPageId);
    if (currentPage) {
      const updatedPages = pages.map(page =>
        page.id === currentPageId
          ? { ...page, gridSections: gridSections, settings: pageSettings }
          : page
      );
      setPages(updatedPages);
    }

    // Build template data matching database schema
    const templateData = {
      name: templateName,
      description: templateDescription || '',
      templateType: componentType, // Use the actual component type (cover_page, etc.)
      industry,
      productCategory: null,
      isDefault: false,
      isActive: true,
      isPublic: false,
      stylingConfig: {
        fonts: { primary: 'Inter', secondary: 'Arial' },
        colors: { primary: '#2563eb', secondary: '#64748b' },
        layout: { spacing: 'normal', alignment: 'left' }
      },
      gridConfiguration: {
        columns: gridCols,
        rows: gridRows,
        gap: '1px'
      },
      gridSections: gridSections,
      pageCount: pages.length,
      sharedHeaderFooter: sharedHeaderFooter,
      pageSettings: pages.reduce((acc, page) => {
        acc[page.id] = page.settings;
        return acc;
      }, {} as any),
      version: '1.0',
      tags: [componentType, industry].filter(Boolean)
    };
    
    console.log('Saving template data:', templateData);
    onTemplateCreate(templateData);
  };

  const selectedSectionData = gridSections.find(s => s.id === selectedSection);

  // Grid layout calculation with header/footer management
  const layoutSettings: LayoutSettings = {
    totalRows: gridRows,
    totalCols: gridCols,
    headerEnabled: pageSettings.header.enabled,
    footerEnabled: pageSettings.footer.enabled
  };
  
  const layoutResult = useGridLayout(gridSections, layoutSettings);
  const { adjustedSections, warnings } = layoutResult;

  // Outside click handler for properties panel
  const propertiesPanelRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (selectedSection && 
          propertiesPanelRef.current && 
          !propertiesPanelRef.current.contains(event.target as Node)) {
        setSelectedSection(null);
      }
    }

    if (selectedSection) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [selectedSection]);

  return (
    <div className="relative h-full">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Component Types Panel - Only show when creating new templates */}
      {!editingTemplate && !isComponentTypesCollapsed && (
        <div className="space-y-6 overflow-y-auto">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Component Types</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsComponentTypesCollapsed(true)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-3">
              {componentTypes.map((type) => (
                <div
                  key={type.id}
                  className={`p-3 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors ${
                    componentType === type.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                  onClick={() => {
                    if (onComponentTypeChange) {
                      onComponentTypeChange(type.id);
                    }
                  }}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${type.color}`}>
                      {type.icon}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{type.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                      {componentType === type.id && (
                        <Badge variant="secondary" className="mt-2">
                          <Check className="h-3 w-3 mr-1" />
                          Selected
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Page Navigator for Multi-Page Templates - Always show when collapsed */}
          {isMultiPage && isComponentTypesCollapsed && (
            <Card className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Page Navigator</h3>
              <PageNavigator
                pages={pages.map(page => ({
                  id: page.id,
                  title: page.title,
                  elementCount: page.gridSections.length,
                  hasHeader: page.settings.header.enabled,
                  hasFooter: page.settings.footer.enabled
                }))}
                currentPageId={currentPageId}
                onPageSelect={handlePageChange}
                showGrid={showGrid}
              />
            </Card>
          )}
          
          {/* Page Navigator in sidebar when expanded */}
          {isMultiPage && !isComponentTypesCollapsed && (
            <PageNavigator
              pages={pages.map(page => ({
                id: page.id,
                title: page.title,
                elementCount: page.gridSections.length,
                hasHeader: page.settings.header.enabled,
                hasFooter: page.settings.footer.enabled
              }))}
              currentPageId={currentPageId}
              onPageSelect={handlePageChange}
              showGrid={showGrid}
            />
          )}
        </div>
      )}

      {/* Template Settings & A4 Grid Layout - 2 Columns */}
      <div className={`${isComponentTypesCollapsed ? 'lg:col-span-3' : 'lg:col-span-2'} space-y-6`}>


        {/* Template Basic Info */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">Template Settings</h3>
              <p className="text-sm text-gray-600">Configure template name and grid layout</p>
            </div>

          </div>
          
          {/* Layout Warnings */}
          {GridLayoutManager.renderWarnings(warnings)}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="template-name">Template Name*</Label>
              <Input
                id="template-name"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Enter template name"
              />
            </div>
            <div>
              <Label htmlFor="industry">Industry</Label>
              <Select value={industry} onValueChange={setIndustry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="technology">Technology</SelectItem>
                  <SelectItem value="healthcare">Healthcare</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="consulting">Consulting</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="mt-4">
            <Label htmlFor="template-description">Description</Label>
            <Textarea
              id="template-description"
              value={templateDescription}
              onChange={(e) => setTemplateDescription(e.target.value)}
              placeholder="Describe this template"
              rows={3}
              className="w-full"
            />
          </div>

          {/* Multi-page toggle */}
          <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-blue-900">Multi-Page Template</h4>
                <p className="text-xs text-blue-700 mt-1">
                  {isMultiPage 
                    ? `Currently using ${pages.length} page${pages.length !== 1 ? 's' : ''} with shared headers/footers`
                    : 'Single page template - convert to multi-page for complex documents'
                  }
                </p>
              </div>
              {!isMultiPage && (
                <Button
                  onClick={handleAddPage}
                  size="sm"
                  className="text-xs bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add Page
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">A4 Page Grid Layout</h3>
              <p className="text-sm text-gray-600">Configure grid layout for A4 document design</p>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowGrid(!showGrid)}
                className="text-blue-600 hover:text-blue-700"
              >
                <Grid3X3 className="h-4 w-4 mr-1" />
                {showGrid ? 'Hide' : 'Show'} Grid
              </Button>
            </div>
          </div>
          
          <div className="bg-blue-50 p-3 rounded-lg mb-4">
            <p className="text-sm text-blue-800">
              <strong>A4 Page Size:</strong> 210mm × 297mm<br/>
              Simple column layout for professional documents<br/>
              <strong>Tip:</strong> Use full width for paragraphs, columns for side-by-side content
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <Label htmlFor="grid-cols">Columns</Label>
              <Select 
                value={gridCols.toString()} 
                onValueChange={(value) => setGridCols(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 Columns</SelectItem>
                  <SelectItem value="3">3 Columns</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">Merge columns for single-column layouts</p>
            </div>
            <div>
              <Label htmlFor="grid-rows">Rows (A4 Height)</Label>
              <Input
                id="grid-rows"
                type="number"
                min="12"
                max="24"
                value={gridRows}
                onChange={(e) => setGridRows(parseInt(e.target.value))}
              />
              <p className="text-xs text-gray-500 mt-1">Optimized for A4 page height</p>
            </div>
            <div>
              <Label>Page Properties</Label>
              <Button
                variant="outline"
                onClick={() => setIsPagePropertiesOpen(true)}
                className="w-full"
              >
                <Layout className="h-4 w-4 mr-2" />
                Configure
              </Button>
              <p className="text-xs text-gray-500 mt-1">Margins, background, header/footer</p>
            </div>
          </div>
          
          {/* Grid Preview */}
          {showGrid && (
            <div className="border rounded-lg p-4 bg-white">
              <div className="text-sm text-gray-600 mb-2">A4 Grid Preview:</div>
              <div 
                className="border-2 border-dashed border-gray-300 bg-gray-50"
                style={{
                  width: '100%',
                  aspectRatio: '210/297', // A4 aspect ratio
                  maxWidth: '400px',
                  display: 'grid',
                  gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                  gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                  gap: '1px'
                }}
              >
                {Array.from({ length: gridCols * gridRows }).map((_, index) => (
                  <div
                    key={index}
                    className="bg-blue-100 border border-blue-200 text-xs text-blue-600 flex items-center justify-center"
                    style={{ minHeight: '8px' }}
                  >
                    {Math.floor(index / gridCols) + 1},{(index % gridCols) + 1}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Multi-Page Navigation Bar */}
        {isMultiPage && (
          <PageNavigationBar
            currentPage={currentPageId}
            pages={pages.map((page, index) => ({
              id: page.id,
              title: page.title,
              elementCount: page.gridSections.length,
              hasContent: page.gridSections.length > 0
            }))}
            onPageChange={handlePageChange}
            onAddPage={handleAddPage}
            onDeletePage={handleDeletePage}
          />
        )}

        {/* A4 Template Preview with Element Strip */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">A4 Template Preview</h3>
              <p className="text-sm text-gray-600">210mm × 297mm{editingTemplate ? ` • ${editingTemplate.templateType?.toUpperCase().replace('_', ' ') || 'TEMPLATE'}` : ` • ${componentType.toUpperCase().replace('_', ' ')}`}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="outline">A4 Page</Badge>
              <Badge variant="secondary">{editingTemplate ? (editingTemplate.templateType?.toUpperCase().replace('_', ' ') || 'TEMPLATE') : componentType.toUpperCase().replace('_', ' ')}</Badge>
            </div>
          </div>
          
          <div className="flex gap-6">
            {/* Element Strip - Left Side */}
            <div className="flex flex-col space-y-3 w-24">
              <div className="text-sm font-medium text-gray-700 mb-2">Add Elements</div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => addGridSection('text')}
                className="h-14 w-full flex flex-col items-center justify-center p-2 text-xs hover:bg-blue-50 hover:border-blue-300"
                title="Add Text Element"
              >
                <Type className="h-5 w-5 mb-1 text-blue-600" />
                <span className="font-medium">Text</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => addGridSection('image')}
                className="h-14 w-full flex flex-col items-center justify-center p-2 text-xs hover:bg-green-50 hover:border-green-300"
                title="Add Image Element"
              >
                <Image className="h-5 w-5 mb-1 text-green-600" />
                <span className="font-medium">Image</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => addGridSection('merge_field')}
                className="h-14 w-full flex flex-col items-center justify-center p-2 text-xs hover:bg-yellow-50 hover:border-yellow-300"
                title="Add Merge Field"
              >
                <Settings className="h-5 w-5 mb-1 text-yellow-600" />
                <span className="font-medium">Field</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => addGridSection('table')}
                className="h-14 w-full flex flex-col items-center justify-center p-2 text-xs hover:bg-orange-50 hover:border-orange-300"
                title="Add Table Element"
              >
                <Table className="h-5 w-5 mb-1 text-orange-600" />
                <span className="font-medium">Table</span>
              </Button>

              {/* Grid Information */}
              <div className="mt-4 p-3 bg-gray-50 rounded-lg border">
                <div className="text-xs font-medium text-gray-700 mb-1">Current Grid</div>
                <div className="text-xs text-gray-600">
                  {gridCols} × {gridRows} cells
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {gridSections.length} elements
                </div>
              </div>

              {/* Page Settings Preview */}
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-xs font-medium text-blue-700 mb-2">Page Settings</div>
                <div className="text-xs text-blue-600 space-y-1">
                  <div>Margins:</div>
                  <div className="ml-2">T: {pageSettings.margins.top} | R: {pageSettings.margins.right}</div>
                  <div className="ml-2">B: {pageSettings.margins.bottom} | L: {pageSettings.margins.left}</div>
                  <div>Background: {pageSettings.background.color}</div>
                  {pageSettings.header.enabled && <div>✓ Header enabled</div>}
                  {pageSettings.footer.enabled && <div>✓ Footer enabled</div>}
                </div>
              </div>
            </div>
            
            {/* A4 Preview Area - Right Side */}
            <div className="flex-1">
              <div 
                className="border-2 border-gray-300 shadow-lg rounded-lg overflow-hidden"
                onClick={(e) => {
                  // Close element properties panel when clicking on template area (but not on elements)
                  if (e.target === e.currentTarget) {
                    setSelectedSection(null);
                  }
                }}
                style={{
                  width: '100%',
                  aspectRatio: '210/297', // A4 aspect ratio
                  maxWidth: '600px', // Optimized for screen viewing
                  minWidth: '480px', // Ensure readability
                  display: 'grid',
                  gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                  gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                  gap: '1px',
                  position: 'relative',
                  backgroundColor: pageSettings.background.color,
                  backgroundImage: pageSettings.background.type === 'image' && pageSettings.background.imageUrl ? `url(${pageSettings.background.imageUrl})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  paddingTop: getMarginInPixels(pageSettings.margins.top),
                  paddingRight: getMarginInPixels(pageSettings.margins.right),
                  paddingBottom: getMarginInPixels(pageSettings.margins.bottom),
                  paddingLeft: getMarginInPixels(pageSettings.margins.left)
                }}
              >
                {/* Page Header */}
                <HeaderFooterRenderer
                  type="header"
                  settings={pageSettings.header}
                  gridCols={gridCols}
                  isEditor={true}
                />

                {/* Page Footer */}
                <HeaderFooterRenderer
                  type="footer"
                  settings={pageSettings.footer}
                  gridCols={gridCols}
                  gridRows={gridRows}
                  isEditor={true}
                />

                {/* Grid cells background when showGrid is true */}
                {showGrid && Array.from({ length: gridCols * gridRows }).map((_, index) => {
                  const row = Math.floor(index / gridCols) + 1;
                  const col = (index % gridCols) + 1;
                  const isHeaderRow = pageSettings.header.enabled && row === 1;
                  const isFooterRow = pageSettings.footer.enabled && row === gridRows;
                  
                  // Check if there's an element in this grid cell
                  const elementInCell = gridSections.find(section => {
                    const gridRowParts = section.style.gridRow.split(' / ');
                    const gridColParts = section.style.gridColumn.split(' / ');
                    
                    const sectionStartRow = parseInt(gridRowParts[0]);
                    const sectionEndRow = gridRowParts[1] === '-1' ? gridRows + 1 : parseInt(gridRowParts[1]);
                    const sectionStartCol = parseInt(gridColParts[0]);
                    const sectionEndCol = gridColParts[1] === '-1' ? gridCols + 1 : parseInt(gridColParts[1]);
                    
                    return row >= sectionStartRow && row < sectionEndRow && 
                           col >= sectionStartCol && col < sectionEndCol;
                  });
                  
                  // Show header and footer indicators
                  if (isHeaderRow) {
                    return (
                      <div
                        key={`grid-${index}`}
                        className="border border-yellow-300 bg-yellow-100 text-yellow-700 text-xs flex items-center justify-center font-medium"
                        style={{ 
                          fontSize: '8px',
                          minHeight: '12px'
                        }}
                      >
                        Header
                      </div>
                    );
                  }
                  
                  if (isFooterRow) {
                    return (
                      <div
                        key={`grid-${index}`}
                        className="border border-orange-300 bg-orange-100 text-orange-700 text-xs flex items-center justify-center font-medium"
                        style={{ 
                          fontSize: '8px',
                          minHeight: '12px'
                        }}
                      >
                        Footer
                      </div>
                    );
                  }
                  
                  return (
                    <div
                      key={`grid-${index}`}
                      className={`border border-gray-200 text-xs flex items-center justify-center ${
                        elementInCell 
                          ? 'bg-blue-100 text-blue-700 font-medium border-blue-300' 
                          : 'bg-gray-50 text-gray-400'
                      }`}
                      style={{ 
                        fontSize: '8px',
                        minHeight: '12px'
                      }}
                      onClick={(e) => {
                        e.stopPropagation(); // Prevent closing the panel when clicking on grid cells
                        if (!elementInCell) {
                          setSelectedSection(null); // Close panel when clicking on empty grid cells
                        }
                      }}
                    >
                      {elementInCell ? (
                        <span className="capitalize">
                          {elementInCell.type === 'merge_field' ? 'Field' : elementInCell.type}
                        </span>
                      ) : (
                        `${row},${col}`
                      )}
                    </div>
                  );
                })}
                
                {/* Grid sections - using adjusted positions */}
                {adjustedSections.map((section) => (
                  <div
                    key={`${section.id}-${JSON.stringify(section.content)}`}
                    className={`border-2 cursor-pointer transition-all ${
                      selectedSection === section.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : section.hasOverlap
                        ? 'border-red-500 bg-red-50'
                        : 'border-transparent hover:border-blue-300'
                    }`}
                    title={section.hasOverlap ? `WARNING: ${section.overlapDetails}` : undefined}
                    style={{
                      gridRow: section.style.gridRow,
                      gridColumn: section.style.gridColumn,
                      minHeight: '24px',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'flex-start',
                      padding: '4px'
                    }}
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent closing the panel when clicking on elements
                      setSelectedSection(section.id);
                    }}
                  >
                    {section.type === 'text' && (
                      <TextElement
                        key={`text-${section.id}-${JSON.stringify(section.content)}`}
                        element={section.content}
                        onUpdate={(updates) => updateSection(section.id, { content: { ...section.content, ...updates } })}
                        onDelete={() => deleteSection(section.id)}
                        onDragStart={() => {}}
                      />
                    )}
                    {section.type === 'image' && (
                      <ImageElement
                        key={`image-${section.id}-${JSON.stringify(section.content)}`}
                        element={section.content}
                        onUpdate={(updates) => updateSection(section.id, { content: { ...section.content, ...updates } })}
                        onDelete={() => deleteSection(section.id)}
                        onDragStart={() => {}}
                      />
                    )}
                    {section.type === 'merge_field' && (
                      <FieldElement
                        key={`field-${section.id}-${JSON.stringify(section.content)}`}
                        element={section.content}
                        onUpdate={(updates) => updateSection(section.id, { content: { ...section.content, ...updates } })}
                        onDelete={() => deleteSection(section.id)}
                        onDragStart={() => {}}
                      />
                    )}
                    {section.type === 'table' && (
                      <TableElement
                        key={`table-${section.id}-${JSON.stringify(section.content)}`}
                        element={section.content}
                        onUpdate={(updates) => updateSection(section.id, { content: { ...section.content, ...updates } })}
                        onDelete={() => deleteSection(section.id)}
                        onDragStart={() => {}}
                      />
                    )}
                  </div>
                ))}
                
                {/* Empty state when no sections */}
                {gridSections.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-400 pointer-events-none">
                    <div className="text-center">
                      <div className="text-lg mb-2">📄</div>
                      <div className="text-sm">Click elements on the left to add to your template</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>


    </div>
      {/* Right Slider Panel - Section Properties */}
      {selectedSectionData && (
        <div 
          ref={propertiesPanelRef}
          className="fixed top-0 right-0 h-full w-[480px] bg-white border-l border-gray-200 shadow-xl z-50 overflow-y-auto"
        >
          <div className="p-6">
            {/* Professional Header */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Element Properties</h3>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge variant="secondary" className="capitalize">
                      {selectedSectionData.type.replace('_', ' ')} Element
                    </Badge>
                    <span className="text-xs text-gray-500">
                      Grid: {selectedSectionData.style.gridRow.split(' / ')[0]}-{selectedSectionData.style.gridRow.split(' / ')[1]} × {selectedSectionData.style.gridColumn.split(' / ')[0]}-{selectedSectionData.style.gridColumn.split(' / ')[1] === '-1' ? 'End' : selectedSectionData.style.gridColumn.split(' / ')[1]}
                    </span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => deleteSection(selectedSection!)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    title="Delete this element"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setSelectedSection(null)}
                    className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                    title="Close properties panel"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Help Message */}
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-start space-x-2">
                  <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">Element Configuration</p>
                    <p>Configure this {selectedSectionData.type.replace('_', ' ')} element's content, styling, and grid position. Changes apply instantly to the preview.</p>
                  </div>
                </div>
              </div>
            </div>
              
              <Tabs defaultValue="content" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="content" className="flex items-center space-x-1">
                    <Type className="h-3 w-3" />
                    <span>Content</span>
                  </TabsTrigger>
                  <TabsTrigger value="style" className="flex items-center space-x-1">
                    <Layout className="h-3 w-3" />
                    <span>Layout & Style</span>
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="content" className="space-y-6">
                  {selectedSectionData?.type === 'text' && (
                    <TextElementProperties
                      element={selectedSectionData.content || {}}
                      onUpdate={(updates) => updateSection(selectedSection!, { content: { ...selectedSectionData.content, ...updates } })}
                    />
                  )}
                  
                  {selectedSectionData?.type === 'image' && (
                    <ImageElementProperties
                      element={selectedSectionData.content || {}}
                      onUpdate={(updates) => updateSection(selectedSection!, { content: { ...selectedSectionData.content, ...updates } })}
                    />
                  )}
                  
                  {selectedSectionData?.type === 'merge_field' && (
                    <FieldElementProperties
                      element={selectedSectionData.content || {}}
                      onUpdate={(updates) => updateSection(selectedSection!, { content: { ...selectedSectionData.content, ...updates } })}
                    />
                  )}
                  
                  {selectedSectionData?.type === 'table' && (
                    <TableElementProperties
                      element={selectedSectionData.content || {}}
                      onUpdate={(updates) => updateSection(selectedSection!, { content: { ...selectedSectionData.content, ...updates } })}
                    />
                  )}

                  {/* Legacy content - to be removed after full migration */}
                  {false && selectedSectionData.type === 'text' && (
                    <div className="space-y-6">
                      {/* Content Help Message */}
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-start space-x-2">
                          <Type className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <div className="text-sm text-green-800">
                            <p className="font-medium mb-1">Rich Text Editor</p>
                            <p>Create professional content with formatting tools. Use merge fields to insert dynamic data that will be populated when generating proposals for clients.</p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Rich Text Content</Label>
                        <p className="text-xs text-gray-500 mb-3">
                          Format your text and insert merge fields for dynamic content.
                        </p>
                        <ReactQuill
                          value={selectedSectionData.content}
                          onChange={(content) => updateSection(selectedSection!, { content })}
                          modules={{
                            toolbar: [
                              ['bold', 'italic', 'underline'],
                              ['clean'],
                              [{ 'align': [] }],
                              [{ 'list': 'ordered'}, { 'list': 'bullet' }]
                            ]
                          }}
                          style={{ 
                            minHeight: '200px',
                            height: 'auto'
                          }}
                          className="min-h-[200px] [&_.ql-editor]:min-h-[160px] [&_.ql-editor]:text-sm [&_.ql-editor]:leading-relaxed"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium">Insert Merge Fields</Label>
                        <p className="text-xs text-gray-500 mb-3">
                          Click any field below to insert dynamic data placeholders.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {getMergeFields().map((field) => (
                            <Button
                              key={field.value}
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const currentContent = selectedSectionData.content || '';
                                const newContent = currentContent + ` ${field.value}`;
                                updateSection(selectedSection!, { content: newContent });
                              }}
                              className="text-xs p-2 h-auto justify-start"
                            >
                              <span className="font-mono text-yellow-700 bg-yellow-50 px-1 rounded">
                                {field.value}
                              </span>
                            </Button>
                          ))}
                        </div>
                        <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-start space-x-2">
                            <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                            <div className="text-sm text-blue-800">
                              <p className="font-medium mb-1">How Merge Fields Work</p>
                              <p>Merge fields like <code>{`{{client_name}}`}</code> automatically pull real data from your CRM when generating proposals. They appear highlighted in yellow in your template.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {selectedSectionData.type === 'merge_field' && (
                    <div className="space-y-6">
                      {/* Merge Field Help Message */}
                      <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div className="flex items-start space-x-2">
                          <Settings className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                          <div className="text-sm text-yellow-800">
                            <p className="font-medium mb-1">Dynamic Field Element</p>
                            <p>This element displays a single dynamic value. Perfect for standalone data like client names, dates, or amounts that need prominent display.</p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Dynamic Field Selection</Label>
                        <p className="text-xs text-gray-500 mb-3">
                          Choose a dynamic field that will be replaced with actual data when generating proposals.
                        </p>
                        <Select 
                          value={selectedSectionData.content} 
                          onValueChange={(value) => updateSection(selectedSection!, { content: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select merge field" />
                          </SelectTrigger>
                          <SelectContent>
                            {getMergeFields().map((field) => (
                              <SelectItem key={field.value} value={field.value}>
                                <div className="flex items-center space-x-2">
                                  <span className="font-mono text-sm bg-yellow-50 px-1 rounded">
                                    {field.value}
                                  </span>
                                  <span className="text-gray-600">→</span>
                                  <span>{field.label}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-start space-x-2">
                          <Info className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <div className="text-sm text-green-800">
                            <p className="font-medium mb-1">Standalone Merge Field</p>
                            <p>This creates a dedicated field that will display <strong>only</strong> the selected dynamic value. For text with multiple merge fields, use the Text element instead.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {selectedSectionData.type === 'image' && (
                    <div className="space-y-6">
                      {/* Image Help Message */}
                      <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="flex items-start space-x-2">
                          <Image className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                          <div className="text-sm text-purple-800">
                            <p className="font-medium mb-1">Image Element</p>
                            <p>Add professional images to your proposals. Upload files or use URLs. Images automatically scale to fit the grid space while maintaining aspect ratio.</p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Image Upload</Label>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              handleImageUpload(selectedSection!, e.target.files[0]);
                            }
                          }}
                        />
                        <Button 
                          variant="outline" 
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          {selectedSectionData.content?.url ? 'Replace Image' : 'Upload Image'}
                        </Button>
                      </div>
                      
                      {selectedSectionData.content?.url && (
                        <>
                          <div className="border rounded-lg p-3">
                            <img 
                              src={selectedSectionData.content.url} 
                              alt="Preview" 
                              className="max-w-full h-32 object-cover rounded mx-auto"
                            />
                            <p className="text-xs text-gray-500 mt-2 text-center">
                              {selectedSectionData.content.filename} ({Math.round(selectedSectionData.content.size / 1024)}KB)
                            </p>
                          </div>
                          
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="image-fit" className="text-sm font-medium">Image Fit</Label>
                              <Select 
                                value={selectedSectionData.content?.fit || 'contain'} 
                                onValueChange={(value) => updateSection(selectedSection!, {
                                  content: { ...selectedSectionData.content, fit: value }
                                })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="contain">Fit to container</SelectItem>
                                  <SelectItem value="cover">Fill container</SelectItem>
                                  <SelectItem value="fill">Stretch to fill</SelectItem>
                                  <SelectItem value="none">Original size</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <Label className="text-sm font-medium">Image Size Control</Label>
                              <p className="text-xs text-gray-500 mb-3">
                                Resize the image within its grid cell boundaries
                              </p>
                              
                              <div className="space-y-3">
                                <div>
                                  <Label htmlFor="image-width" className="text-xs">Width: {selectedSectionData.content?.width || '80%'}</Label>
                                  <Input
                                    id="image-width"
                                    type="range"
                                    min="10"
                                    max="100"
                                    value={parseInt((selectedSectionData.content?.width || '80%').replace('%', ''))}
                                    onChange={(e) => updateSection(selectedSection!, {
                                      content: { ...selectedSectionData.content, width: e.target.value + '%' }
                                    })}
                                    className="w-full"
                                  />
                                </div>
                                
                                <div>
                                  <Label htmlFor="image-height" className="text-xs">Height: {selectedSectionData.content?.height || '80%'}</Label>
                                  <Input
                                    id="image-height"
                                    type="range"
                                    min="10"
                                    max="100"
                                    value={parseInt((selectedSectionData.content?.height || '80%').replace('%', ''))}
                                    onChange={(e) => updateSection(selectedSection!, {
                                      content: { ...selectedSectionData.content, height: e.target.value + '%' }
                                    })}
                                    className="w-full"
                                  />
                                </div>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateSection(selectedSection!, {
                                  content: { ...selectedSectionData.content, width: '50%', height: '50%' }
                                })}
                                className="text-xs"
                              >
                                Small (50%)
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateSection(selectedSection!, {
                                  content: { ...selectedSectionData.content, width: '80%', height: '80%' }
                                })}
                                className="text-xs"
                              >
                                Medium (80%)
                              </Button>
                            </div>
                            
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateSection(selectedSection!, {
                                content: { ...selectedSectionData.content, width: '100%', height: '100%', fit: 'contain' }
                              })}
                              className="w-full text-xs"
                            >
                              Reset to Full Size
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="style" className="space-y-6">
                  {/* Style Help Message */}
                  <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="flex items-start space-x-2">
                      <Layout className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-orange-800">
                        <p className="font-medium mb-1">Layout & Styling Controls</p>
                        <p>Configure the element's position, size, and appearance. Grid position determines where the element appears, while styling controls its visual presentation.</p>
                      </div>
                    </div>
                  </div>

                  {/* Grid Position Section */}
                  <div className="space-y-5">
                    <h4 className="text-base font-semibold text-gray-900 border-b pb-2">Grid Position</h4>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <Label htmlFor="start-row" className="text-sm font-medium">Start Row</Label>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const currentStartRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[0]);
                              const currentEndRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[1]);
                              const newStartRow = Math.max(1, currentStartRow - 1);
                              const newEndRow = Math.max(currentEndRow, newStartRow);
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridRow: `${newStartRow} / ${newEndRow}` }
                              });
                            }}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Select 
                            value={selectedSectionData.style.gridRow.split(' / ')[0]} 
                            onValueChange={(value) => {
                              const currentEndRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[1]);
                              const newStartRow = parseInt(value);
                              // Ensure end row is at least equal to start row
                              const newEndRow = Math.max(currentEndRow, newStartRow);
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridRow: `${value} / ${newEndRow}` }
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: gridRows }, (_, i) => (
                                <SelectItem key={i + 1} value={String(i + 1)}>
                                  Row {i + 1}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const currentStartRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[0]);
                              const currentEndRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[1]);
                              const newStartRow = Math.min(gridRows, currentStartRow + 1);
                              const newEndRow = Math.max(currentEndRow, newStartRow);
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridRow: `${newStartRow} / ${newEndRow}` }
                              });
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="end-row" className="text-sm font-medium">End Row</Label>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const startRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[0]);
                              const currentEndRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[1]);
                              const newEndRow = Math.max(startRow, currentEndRow - 1);
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridRow: `${startRow} / ${newEndRow}` }
                              });
                            }}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Select 
                            value={selectedSectionData.style.gridRow.split(' / ')[1]} 
                            onValueChange={(value) => {
                              const startRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[0]);
                              const newEndRow = parseInt(value);
                              // Ensure end row is at least equal to start row
                              if (newEndRow >= startRow) {
                                updateSection(selectedSection!, {
                                  style: { ...selectedSectionData.style, gridRow: `${startRow} / ${value}` }
                                });
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: gridRows + 1 }, (_, i) => {
                                const rowNumber = i + 1;
                                const startRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[0]);
                                const isDisabled = rowNumber < startRow;
                                return (
                                  <SelectItem 
                                    key={rowNumber} 
                                    value={String(rowNumber)}
                                    disabled={isDisabled}
                                  >
                                    Row {rowNumber} {isDisabled ? '(below start)' : ''}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const startRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[0]);
                              const currentEndRow = parseInt(selectedSectionData.style.gridRow.split(' / ')[1]);
                              const newEndRow = Math.min(gridRows + 1, currentEndRow + 1);
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridRow: `${startRow} / ${newEndRow}` }
                              });
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                  </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <Label htmlFor="start-col" className="text-sm font-medium">Start Column</Label>
                        <div className="flex items-center space-x-2 mt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const currentStartCol = parseInt(selectedSectionData.style.gridColumn.split(' / ')[0]);
                              const currentEndCol = selectedSectionData.style.gridColumn.split(' / ')[1];
                              const newStartCol = Math.max(1, currentStartCol - 1);
                              let newEndCol = currentEndCol;
                              if (currentEndCol !== '-1') {
                                const currentEndColNum = parseInt(currentEndCol);
                                if (currentEndColNum < newStartCol) {
                                  newEndCol = String(newStartCol);
                                }
                              }
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridColumn: `${newStartCol} / ${newEndCol}` }
                              });
                            }}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Select 
                            value={selectedSectionData.style.gridColumn.split(' / ')[0]} 
                            onValueChange={(value) => {
                              const currentEndCol = selectedSectionData.style.gridColumn.split(' / ')[1];
                              const newStartCol = parseInt(value);
                              // Handle end column validation (consider -1 as max column)
                              let newEndCol = currentEndCol;
                              if (currentEndCol !== '-1') {
                                const currentEndColNum = parseInt(currentEndCol);
                                if (currentEndColNum < newStartCol) {
                                  newEndCol = String(newStartCol);
                                }
                              }
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridColumn: `${value} / ${newEndCol}` }
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: gridCols }, (_, i) => (
                                <SelectItem key={i + 1} value={String(i + 1)}>
                                  Column {i + 1}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const currentStartCol = parseInt(selectedSectionData.style.gridColumn.split(' / ')[0]);
                              const currentEndCol = selectedSectionData.style.gridColumn.split(' / ')[1];
                              const newStartCol = Math.min(gridCols, currentStartCol + 1);
                              let newEndCol = currentEndCol;
                              if (currentEndCol !== '-1') {
                                const currentEndColNum = parseInt(currentEndCol);
                                if (currentEndColNum < newStartCol) {
                                  newEndCol = String(newStartCol);
                                }
                              }
                              updateSection(selectedSection!, {
                                style: { ...selectedSectionData.style, gridColumn: `${newStartCol} / ${newEndCol}` }
                              });
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="end-col" className="text-sm font-medium">End Column</Label>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const startCol = parseInt(selectedSectionData.style.gridColumn.split(' / ')[0]);
                              const currentEndCol = selectedSectionData.style.gridColumn.split(' / ')[1];
                              
                              if (currentEndCol === '-1') {
                                // If current is "End", set to last actual column
                                const newEndCol = gridCols;
                                updateSection(selectedSection!, {
                                  style: { ...selectedSectionData.style, gridColumn: `${startCol} / ${newEndCol}` }
                                });
                              } else {
                                const currentEndColNum = parseInt(currentEndCol);
                                const newEndCol = Math.max(startCol, currentEndColNum - 1);
                                updateSection(selectedSection!, {
                                  style: { ...selectedSectionData.style, gridColumn: `${startCol} / ${newEndCol}` }
                                });
                              }
                            }}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Select 
                            value={selectedSectionData.style.gridColumn.split(' / ')[1] === '-1' ? String(gridCols + 1) : selectedSectionData.style.gridColumn.split(' / ')[1]} 
                            onValueChange={(value) => {
                              const startCol = parseInt(selectedSectionData.style.gridColumn.split(' / ')[0]);
                              const endCol = value === String(gridCols + 1) ? '-1' : value;
                              
                              // Ensure end column is at least equal to start column (unless it's "End")
                              if (endCol !== '-1') {
                                const newEndCol = parseInt(endCol);
                                if (newEndCol >= startCol) {
                                  updateSection(selectedSection!, {
                                    style: { ...selectedSectionData.style, gridColumn: `${startCol} / ${endCol}` }
                                  });
                                }
                              } else {
                                updateSection(selectedSection!, {
                                  style: { ...selectedSectionData.style, gridColumn: `${startCol} / ${endCol}` }
                                });
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: gridCols + 1 }, (_, i) => {
                                const colNumber = i + 1;
                                const startCol = parseInt(selectedSectionData.style.gridColumn.split(' / ')[0]);
                                const isEnd = colNumber === gridCols + 1;
                                const isDisabled = !isEnd && colNumber < startCol;
                                return (
                                  <SelectItem 
                                    key={colNumber} 
                                    value={String(colNumber)}
                                    disabled={isDisabled}
                                  >
                                    {isEnd ? 'End' : `Column ${colNumber}`} {isDisabled ? '(below start)' : ''}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const startCol = parseInt(selectedSectionData.style.gridColumn.split(' / ')[0]);
                              const currentEndCol = selectedSectionData.style.gridColumn.split(' / ')[1];
                              
                              if (currentEndCol === '-1') {
                                // Already at "End", do nothing
                                return;
                              } else {
                                const currentEndColNum = parseInt(currentEndCol);
                                if (currentEndColNum >= gridCols) {
                                  // Set to "End"
                                  updateSection(selectedSection!, {
                                    style: { ...selectedSectionData.style, gridColumn: `${startCol} / -1` }
                                  });
                                } else {
                                  const newEndCol = currentEndColNum + 1;
                                  updateSection(selectedSection!, {
                                    style: { ...selectedSectionData.style, gridColumn: `${startCol} / ${newEndCol}` }
                                  });
                                }
                              }
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>

                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-start space-x-2">
                        <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-blue-800">
                          <p className="font-medium mb-2">Current Position</p>
                          <div className="space-y-1">
                            <p>• <span className="font-medium">Rows:</span> {selectedSectionData.style.gridRow.split(' / ')[0]} to {selectedSectionData.style.gridRow.split(' / ')[1]}</p>
                            <p>• <span className="font-medium">Columns:</span> {selectedSectionData.style.gridColumn.split(' / ')[0]} to {selectedSectionData.style.gridColumn.split(' / ')[1] === '-1' ? 'End' : selectedSectionData.style.gridColumn.split(' / ')[1]}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>


                </TabsContent>
              </Tabs>
            </div>
          </div>
        )}
      {/* Page Properties Component */}
      <PageProperties
        isOpen={isPagePropertiesOpen}
        onClose={() => setIsPagePropertiesOpen(false)}
        pageSettings={pageSettings}
        onSettingsChange={setPageSettings}
      />
    </div>
  );
});

TemplateBuilder.displayName = 'TemplateBuilder';

export default TemplateBuilder;