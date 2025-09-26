import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Edit, Eye, EyeOff, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { AppLayout } from '@/components/layout/AppLayout';
import TemplatePreview from '@/components/proposal/TemplatePreview';

interface TemplateComponent {
  id: number;
  componentType: string;
  name: string;
  description: string;
  templateData: any;
  isRequired: boolean;
  sortOrder: number;
}

interface ProposalTemplate {
  id: number;
  name: string;
  description: string;
  templateType: string;
  industry: string;
  isActive: boolean;
  stylingConfig: any;
  gridConfiguration: any;
  gridSections: any[];
  pageSettings?: any;
  sharedHeaderFooter?: any;
  version: string;
  createdAt: string;
  updatedAt: string;
}

export default function PreviewProposalTemplate() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [fullscreen, setFullscreen] = useState(false);
  const [showMergeFields, setShowMergeFields] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState<string>('all');
  const [showPreview, setShowPreview] = useState(false);

  // Fetch template details
  const { data: template, isLoading: templateLoading } = useQuery({
    queryKey: ['/api/proposals/templates', id],
    queryFn: async () => {
      const response = await fetch(`/api/proposals/templates/${id}`);
      if (!response.ok) throw new Error('Failed to fetch template');
      return response.json() as ProposalTemplate;
    },
    enabled: !!id
  });

  // Fetch template components
  const { data: components, isLoading: componentsLoading } = useQuery({
    queryKey: ['/api/proposals/templates', id, 'components'],
    queryFn: async () => {
      const response = await fetch(`/api/proposals/templates/${id}/components`);
      if (!response.ok) throw new Error('Failed to fetch components');
      return response.json() as TemplateComponent[];
    },
    enabled: !!id
  });

  const componentTypes = [
    { type: 'cover_page', label: 'Cover Page', color: 'bg-blue-100 text-blue-800' },
    { type: 'executive_summary', label: 'Executive Summary', color: 'bg-green-100 text-green-800' },
    { type: 'product_specification', label: 'Product Specification', color: 'bg-purple-100 text-purple-800' },
    { type: 'financial_quote', label: 'Financial Quote', color: 'bg-yellow-100 text-yellow-800' },
    { type: 'special_conditions', label: 'Special Conditions', color: 'bg-orange-100 text-orange-800' },
    { type: 'conclusion_page', label: 'Conclusion Page', color: 'bg-teal-100 text-teal-800' }
  ];

  const getComponentTypeInfo = (type: string) => {
    return componentTypes.find(ct => ct.type === type) || 
           { type, label: type, color: 'bg-gray-100 text-gray-800' };
  };

  const renderGridSection = (section: any) => {
    const baseStyle = {
      gridColumn: section.style?.gridColumn || 'auto',
      gridRow: section.style?.gridRow || 'auto',
      backgroundColor: section.style?.backgroundColor || 'transparent',
      textAlign: (section.style?.textAlign || 'left') as 'left' | 'center' | 'right',
      fontSize: section.style?.fontSize || '12pt',
      fontWeight: section.style?.fontWeight || 'normal',
      color: section.style?.color || '#000000',
      padding: section.style?.padding || '4px',
      position: 'relative' as const,
      border: '1px solid rgba(239, 68, 68, 0.5)', // Red border to see boundaries
      zIndex: 100
    };

    // Add border styling if showBorder is enabled
    const borderStyle = section.content?.showBorder ? {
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
              textAlign: section.content?.alignment || 'left',
              overflow: 'auto',
              height: '100%',
              width: '100%',
              boxSizing: 'border-box'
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
              height: '100%',
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxSizing: 'border-box'
            }}
          >
            {section.content?.src ? (
              <img
                src={section.content.src}
                alt={section.content.alt || 'Image'}
                style={{
                  width: `${section.content.width || 80}%`,
                  height: `${section.content.height || 80}%`,
                  objectFit: section.content.objectFit || 'contain',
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
      case 'table':
        const tableData = section.content?.data || [['Header 1', 'Header 2'], ['Cell 1', 'Cell 2']];
        const hasHeader = section.content?.hasHeader || false;
        return (
          <div
            key={section.id}
            className="p-1 overflow-auto"
            style={{
              ...baseStyle,
              ...borderStyle,
              height: '100%',
              width: '100%',
              boxSizing: 'border-box'
            }}
          >
            <table className="w-full h-full border-collapse text-sm">
              <tbody>
                {tableData.map((row: any[], rowIndex: number) => (
                  <tr key={rowIndex}>
                    {row.map((cell: string, colIndex: number) => {
                      const isHeaderRow = hasHeader && rowIndex === 0;
                      return isHeaderRow ? (
                        <th
                          key={colIndex}
                          className="border border-gray-300 p-1 font-medium"
                          style={{
                            backgroundColor: section.content?.headerBgColor || '#f3f4f6',
                            color: section.content?.headerTextColor || '#374151',
                            fontSize: `${section.content?.fontSize || 12}px`,
                            textAlign: section.content?.textAlign || 'left',
                            wordBreak: 'break-word'
                          }}
                        >
                          {cell || `Header ${colIndex + 1}`}
                        </th>
                      ) : (
                        <td
                          key={colIndex}
                          className="border border-gray-300 p-1"
                          style={{
                            backgroundColor: section.content?.cellBgColor || '#ffffff',
                            color: section.content?.cellTextColor || '#374151',
                            fontSize: `${section.content?.fontSize || 12}px`,
                            textAlign: section.content?.textAlign || 'left',
                            wordBreak: 'break-word'
                          }}
                        >
                          {cell || `Cell ${rowIndex + 1},${colIndex + 1}`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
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
            {showMergeFields ? `{{${section.content?.fieldName || 'FIELD_NAME'}}}` : section.content?.sampleValue || 'Sample Value'}
          </div>
        );
      default:
        return (
          <div
            key={section.id}
            className="p-2 text-gray-500 text-sm italic"
            style={baseStyle}
          >
            Unknown element type: {section.type}
          </div>
        );
    }
  };

  const renderComponentPreview = (component: TemplateComponent) => {
    const typeInfo = getComponentTypeInfo(component.componentType);
    
    return (
      <Card key={component.id} className="p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Badge className={typeInfo.color}>
              {typeInfo.label}
            </Badge>
            <h3 className="text-lg font-semibold">{component.name}</h3>
            {component.isRequired && (
              <Badge variant="outline" className="text-red-600 border-red-200">
                Required
              </Badge>
            )}
          </div>
          <div className="text-sm text-gray-500">
            Order: {component.sortOrder}
          </div>
        </div>
        
        {component.description && (
          <p className="text-gray-600 mb-4">{component.description}</p>
        )}

        {/* Template Data Preview */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">Template Content</span>
            {showMergeFields && (
              <Badge variant="outline" className="text-xs">
                Merge fields visible
              </Badge>
            )}
          </div>
          
          {component.templateData ? (
            <div className="space-y-3">
              {/* Render template content based on type */}
              {component.componentType === 'cover_page' && (
                <div className="text-center p-8 border-2 border-dashed border-gray-300 rounded">
                  <h1 className="text-3xl font-bold mb-4">
                    {showMergeFields ? '{{PROPOSAL_TITLE}}' : 'Professional Proposal'}
                  </h1>
                  <h2 className="text-xl text-gray-600 mb-6">
                    {showMergeFields ? '{{CLIENT_COMPANY}}' : 'Client Company Name'}
                  </h2>
                  <div className="space-y-2 text-gray-500">
                    <p>Prepared by: {showMergeFields ? '{{COMPANY_NAME}}' : 'Your Company'}</p>
                    <p>Date: {showMergeFields ? '{{PROPOSAL_DATE}}' : new Date().toLocaleDateString()}</p>
                  </div>
                </div>
              )}
              
              {component.componentType === 'executive_summary' && (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold">Executive Summary</h3>
                  <div className="prose prose-sm">
                    <p>
                      This proposal outlines our comprehensive solution for{' '}
                      {showMergeFields ? '{{CLIENT_COMPANY}}' : 'your organization'}'s needs.
                      Our approach combines industry expertise with innovative technology
                      to deliver measurable results.
                    </p>
                    <p>
                      Key benefits include improved efficiency, cost savings, and
                      enhanced {showMergeFields ? '{{INDUSTRY}}' : 'business'} outcomes.
                    </p>
                  </div>
                </div>
              )}
              
              {component.componentType === 'product_specification' && (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold">Product Specifications</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border rounded p-3">
                      <h4 className="font-medium">Product/Service Details</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {showMergeFields ? '{{PRODUCT_SPECIFICATIONS}}' : 'Detailed specifications will be listed here'}
                      </p>
                    </div>
                    <div className="border rounded p-3">
                      <h4 className="font-medium">Implementation Timeline</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {showMergeFields ? '{{TIMELINE}}' : 'Project timeline and milestones'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {component.componentType === 'financial_quote' && (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold">Financial Summary</h3>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left">Item</th>
                          <th className="px-4 py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-t">
                          <td className="px-4 py-2">{showMergeFields ? '{{QUOTE_ITEMS}}' : 'Professional Services'}</td>
                          <td className="px-4 py-2 text-right">{showMergeFields ? '{{QUOTE_TOTAL}}' : '$50,000'}</td>
                        </tr>
                        <tr className="border-t bg-gray-50 font-semibold">
                          <td className="px-4 py-2">Total Investment</td>
                          <td className="px-4 py-2 text-right">{showMergeFields ? '{{FINAL_TOTAL}}' : '$50,000'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              
              {component.componentType === 'special_conditions' && (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold">Terms & Conditions</h3>
                  <div className="prose prose-sm">
                    <ul>
                      <li>Payment terms: {showMergeFields ? '{{PAYMENT_TERMS}}' : '30 days net'}</li>
                      <li>Proposal validity: {showMergeFields ? '{{VALIDITY_PERIOD}}' : '30 days'}</li>
                      <li>Delivery timeline: {showMergeFields ? '{{DELIVERY_DATE}}' : 'As per schedule'}</li>
                    </ul>
                  </div>
                </div>
              )}
              
              {component.componentType === 'conclusion_page' && (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold">Next Steps</h3>
                  <div className="prose prose-sm">
                    <p>
                      We look forward to partnering with{' '}
                      {showMergeFields ? '{{CLIENT_COMPANY}}' : 'your organization'} on this initiative.
                    </p>
                    <p>
                      Contact {showMergeFields ? '{{CONTACT_NAME}}' : 'our team'} to proceed with the next steps.
                    </p>
                  </div>
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <p className="text-blue-800 font-medium">Ready to get started?</p>
                    <p className="text-blue-600">Contact us at {showMergeFields ? '{{CONTACT_EMAIL}}' : 'contact@company.com'}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Eye className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No template content available</p>
            </div>
          )}
        </div>
      </Card>
    );
  };

  if (templateLoading || componentsLoading) {
    return (
      <AppLayout title="Loading Template Preview">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading template preview...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!template) {
    return (
      <AppLayout title="Template Not Found">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Template Not Found</h1>
          <p className="text-gray-600 mb-6">The requested template could not be found.</p>
          <Button onClick={() => navigate('/proposal-templates')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
        </div>
      </AppLayout>
    );
  }

  const sortedComponents = components?.sort((a, b) => a.sortOrder - b.sortOrder) || [];

  return (
    <AppLayout title={`Preview: ${template.name}`}>
      <div className={`${fullscreen ? 'fixed inset-0 z-50 bg-white' : ''}`}>
        <div className={`${fullscreen ? 'h-full flex flex-col' : ''}`}>
          {/* Header */}
          <div className={`${fullscreen ? 'p-4 border-b' : 'mb-6'}`}>
            <div className="flex items-center justify-between mb-4">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate('/proposal-templates')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Templates
              </Button>
              
              <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(true)}
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview Template
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowMergeFields(!showMergeFields)}
              >
                {showMergeFields ? (
                  <>
                    <EyeOff className="h-4 w-4 mr-2" />
                    Hide Fields
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 mr-2" />
                    Show Merge Fields
                  </>
                )}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFullscreen(!fullscreen)}
              >
                {fullscreen ? (
                  <>
                    <Minimize2 className="h-4 w-4 mr-2" />
                    Exit Fullscreen
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4 mr-2" />
                    Fullscreen
                  </>
                )}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/proposal-templates/${id}/edit`)}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Template
              </Button>
              
              <Button size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
              </div>
            </div>
            
            {/* Template title row */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{template.name}</h1>
              <p className="text-gray-600">Template Preview - Version {template.version}</p>
            </div>
          </div>

          {/* Template Info */}
          {!fullscreen && (
            <div className="mb-6">
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Badge className="bg-blue-100 text-blue-800">
                      {template.templateType}
                    </Badge>
                    {template.industry && (
                      <Badge variant="outline">
                        {template.industry}
                      </Badge>
                    )}
                    <Badge className={template.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                      {template.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="text-sm text-gray-500">
                    {sortedComponents.length} component{sortedComponents.length !== 1 ? 's' : ''}
                  </div>
                </div>
                {template.description && (
                  <p className="text-gray-600 mt-2">{template.description}</p>
                )}
              </Card>
            </div>
          )}

          {/* Preview Content */}
          <div className={`${fullscreen ? 'flex-1 overflow-auto p-4' : ''}`}>
            <Tabs value={selectedComponent} onValueChange={setSelectedComponent}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">All Components</TabsTrigger>
                {sortedComponents.map((component) => (
                  <TabsTrigger key={component.id} value={component.componentType}>
                    {getComponentTypeInfo(component.componentType).label}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="all">
                <div className="space-y-4">
                  {template.gridSections && template.gridSections.length > 0 ? (
                    <Card className="p-8 bg-white shadow-sm">
                      <div className="space-y-6">
                        <div className="text-center border-b pb-4">
                          <h2 className="text-2xl font-bold text-gray-900">{template.name}</h2>
                          <p className="text-gray-600 mt-2">{template.description}</p>
                        </div>
                        
                        {/* A4 Preview Container */}
                        <div className="mx-auto bg-white shadow-lg" style={{
                          width: '794px',
                          minHeight: '1123px',
                          border: '1px solid #e5e7eb',
                          boxSizing: 'border-box',
                          display: 'flex',
                          flexDirection: 'column'
                        }}>
                          {/* Header Section */}
                          {((template.sharedHeaderFooter?.header?.enabled && template.sharedHeaderFooter?.header?.content) || 
                           (template.pageSettings?.[1]?.header?.enabled && template.pageSettings?.[1]?.header?.content) ||
                           (template.pageSettings?.["1"]?.header?.enabled && template.pageSettings?.["1"]?.header?.content)) && (
                            <div 
                              className="border-b bg-gray-50 p-4 text-center"
                              style={{ minHeight: '60px' }}
                            >
                              <div 
                                className="text-sm"
                                dangerouslySetInnerHTML={{ 
                                  __html: template.sharedHeaderFooter?.header?.content || 
                                          template.pageSettings?.[1]?.header?.content || 
                                          template.pageSettings?.["1"]?.header?.content || '' 
                                }}
                              />
                            </div>
                          )}
                          
                          {/* Grid Layout with Visual Debug */}
                          <div 
                            className="w-full relative flex-1"
                            style={{
                              display: 'grid',
                              gridTemplateColumns: `repeat(${template.gridConfiguration?.columns || 12}, 1fr)`,
                              gridTemplateRows: `repeat(${template.gridConfiguration?.rows || 12}, 1fr)`,
                              gap: '1px', // Force 1px gap
                              height: '1051px', // A4 content height
                              position: 'relative',
                              padding: '36px'
                            }}
                          >
                            {/* Grid Debug Lines */}
                            {Array.from({ length: (template.gridConfiguration?.rows || 12) + 1 }).map((_, rowIndex) => (
                              <div
                                key={`debug-row-${rowIndex}`}
                                style={{
                                  position: 'absolute',
                                  top: `${(rowIndex / (template.gridConfiguration?.rows || 12)) * 100}%`,
                                  left: '0',
                                  right: '0',
                                  height: '1px',
                                  borderTop: '1px dotted #d1d5db',
                                  pointerEvents: 'none',
                                  zIndex: 1000
                                }}
                              >
                                <span 
                                  style={{
                                    position: 'absolute',
                                    left: '-30px',
                                    top: '-8px',
                                    fontSize: '10px',
                                    color: '#ef4444',
                                    backgroundColor: 'white',
                                    padding: '0 2px',
                                    fontWeight: 'bold'
                                  }}
                                >
                                  {rowIndex === 0 ? 'START' : rowIndex === 6 ? 'SPLIT' : rowIndex === 16 ? 'END' : `R${rowIndex + 1}`}
                                </span>
                              </div>
                            ))}
                            
                            {template.gridSections.map((section: any) => renderGridSection(section))}
                          </div>
                          
                          {/* Footer Section */}
                          {((template.sharedHeaderFooter?.footer?.enabled && template.sharedHeaderFooter?.footer?.content) || 
                           (template.pageSettings?.[1]?.footer?.enabled && template.pageSettings?.[1]?.footer?.content) ||
                           (template.pageSettings?.["1"]?.footer?.enabled && template.pageSettings?.["1"]?.footer?.content)) && (
                            <div 
                              className="border-t bg-gray-50 p-4 text-center"
                              style={{ minHeight: '50px' }}
                            >
                              <div 
                                className="text-sm"
                                dangerouslySetInnerHTML={{ 
                                  __html: template.sharedHeaderFooter?.footer?.content || 
                                          template.pageSettings?.[1]?.footer?.content || 
                                          template.pageSettings?.["1"]?.footer?.content || '' 
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ) : (
                    <Card className="p-12 text-center">
                      <div className="text-gray-500">
                        <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium mb-2">No Template Content</h3>
                        <p>This template doesn't have any content yet.</p>
                        <Button 
                          className="mt-4" 
                          onClick={() => navigate(`/proposal-templates/${id}/edit`)}
                        >
                          Edit Template
                        </Button>
                      </div>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {sortedComponents.map((component) => (
                <TabsContent key={component.id} value={component.componentType}>
                  {renderComponentPreview(component)}
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>
      </div>

      {/* Template Preview Modal */}
      <TemplatePreview
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        templateName={template.name}
        componentType={template.templateType}
        industry={template.industry}
        pages={[
          {
            id: 1,
            title: template.name,
            gridSections: template.gridSections || [],
            settings: {
              margins: { top: 'normal', left: 'normal', right: 'normal', bottom: 'normal' },
              background: { type: 'solid', color: '#ffffff', opacity: 1 },
              header: { enabled: false, content: '' },
              footer: { enabled: false, content: '' }
            }
          }
        ]}
        gridCols={template.gridConfiguration?.cols || 12}
        gridRows={template.gridConfiguration?.rows || 20}
        isMultiPage={false}
      />
    </AppLayout>
  );
}