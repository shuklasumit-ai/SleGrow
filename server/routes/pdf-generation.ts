import express from 'express';
import { storage } from '../storage/index';

const router = express.Router();

// Generate PDF from template (HTML version for browser PDF printing)
router.post('/templates/generate-pdf', async (req, res) => {
  try {
    const { templateId, templateData } = req.body;
    
    if (!templateId || !templateData) {
      return res.status(400).json({ message: 'Template ID and data are required' });
    }

    console.log('Generating HTML for PDF conversion:', templateData.name);
    
    // Generate comprehensive HTML that can be printed to PDF
    const html = generateTemplateHTML(templateData);
    
    // Set headers for HTML response that browser can print to PDF
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `inline; filename="${(templateData.name || 'template').replace(/[^a-zA-Z0-9]/g, '_')}.html"`);
    
    console.log(`Generated HTML for template: ${templateData.name}`);
    res.send(html);
    
  } catch (error) {
    console.error('Error generating HTML for PDF:', error);
    res.status(500).json({ message: 'Failed to generate HTML for PDF', error: error.message });
  }
});


function generateTemplateHTML(templateData: any): string {
  const gridSections = templateData.gridSections || [];
  const pageCount = templateData.pageCount || 1;
  const gridCols = templateData.gridCols || templateData.gridConfiguration?.columns || 12;
  const gridRows = templateData.gridRows || templateData.gridConfiguration?.rows || 8;
  
  console.log('PDF Generation - Template Data:', {
    name: templateData.name,
    gridCols,
    gridRows,
    pageCount,
    sectionsCount: gridSections.length,
    hasGridConfiguration: !!templateData.gridConfiguration
  });
  
  const renderElement = (section: any) => {
    const baseStyle = `grid-column: ${section.style?.gridColumn || '1'}; grid-row: ${section.style?.gridRow || '1'}; background-color: ${section.style?.backgroundColor || 'transparent'}; text-align: ${section.style?.textAlign || 'left'}; font-size: ${section.style?.fontSize || '14px'}; font-weight: ${section.style?.fontWeight || 'normal'}; color: ${section.style?.color || '#000000'}; padding: ${section.style?.padding || '8px'};`;

    switch (section.type) {
      case 'text':
        return `<div style="${baseStyle}">${section.content?.content || ''}</div>`;
      case 'image':
        return section.content?.src ? `<div style="${baseStyle}"><img src="${section.content.src}" style="max-width: 100%; height: auto;"/></div>` : '';
      case 'merge_field':
        return `<div style="${baseStyle}">{{${section.content?.fieldName || 'merge_field'}}}</div>`;
      case 'table':
        if (section.content?.data) {
          const tableRows = section.content.data.map((row: string[]) => 
            `<tr>${row.map((cell: string) => `<td>${cell}</td>`).join('')}</tr>`
          ).join('');
          return `<div style="${baseStyle}"><table>${tableRows}</table></div>`;
        }
        return '';
      default:
        return '';
    }
  };

  const renderPage = (pageIndex: number) => {
    const pageSections = pageCount > 1 
      ? gridSections.filter((section: any) => section.pageIndex === pageIndex || section.pageIndex === undefined)
      : gridSections;

    return `
      <div class="page" style="display: grid; grid-template-columns: repeat(${gridCols}, 1fr); grid-template-rows: repeat(${gridRows}, 1fr); width: 100%; height: 100vh;">
        ${pageSections.map(renderElement).join('')}
      </div>
    `;
  };

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Template</title>
        <style>
          body { margin: 0; padding: 0; }
          .page { width: 100%; min-height: 100vh; }
        </style>
      </head>
      <body>
        ${Array.from({ length: pageCount }, (_, index) => renderPage(index)).join('')}
      </body>
    </html>
  `;
}

export default router;