import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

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

export interface LayoutSettings {
  totalRows: number;
  totalCols: number;
  headerEnabled: boolean;
  footerEnabled: boolean;
}

export interface AdjustedGridSection extends GridSection {
  originalGridRow: string;
  adjustedGridRow: string;
  hasOverlap: boolean;
  overlapDetails?: string;
}

export interface LayoutResult {
  adjustedSections: AdjustedGridSection[];
  warnings: string[];
  availableContentRows: number;
  contentStartRow: number;
  contentEndRow: number;
}

export class GridLayoutManager {
  static calculateLayout(sections: GridSection[], settings: LayoutSettings): LayoutResult {
    const { totalRows, headerEnabled, footerEnabled } = settings;
    
    // Calculate available content area
    const headerRows = headerEnabled ? 1 : 0;
    const footerRows = footerEnabled ? 1 : 0;
    const availableContentRows = totalRows - headerRows - footerRows;
    const contentStartRow = headerEnabled ? 2 : 1;
    const contentEndRow = totalRows - (footerEnabled ? 1 : 0);
    
    const adjustedSections: AdjustedGridSection[] = [];
    const warnings: string[] = [];
    
    // Process each section
    sections.forEach(section => {
      const originalGridRow = section.style.gridRow;
      const [startRowStr, endRowStr] = originalGridRow.split(' / ');
      const originalStartRow = parseInt(startRowStr);
      const originalEndRow = endRowStr === '-1' ? totalRows + 1 : parseInt(endRowStr);
      
      // Calculate proportional adjustment
      const originalSpan = originalEndRow - originalStartRow;
      const originalPosition = (originalStartRow - 1) / totalRows; // 0-1 ratio
      
      // Map to new content area
      const newStartRow = Math.max(contentStartRow, 
        Math.round(contentStartRow + (originalPosition * availableContentRows))
      );
      const newEndRow = Math.min(contentEndRow + 1, newStartRow + originalSpan);
      
      // Check for overlaps and issues
      let hasOverlap = false;
      let overlapDetails = '';
      
      // Check if element extends beyond available content area
      if (newEndRow > contentEndRow + 1) {
        hasOverlap = true;
        overlapDetails = `Element extends beyond available content area (row ${contentEndRow})`;
        warnings.push(`Element ${section.id}: ${overlapDetails}`);
      }
      
      // Check if element is too compressed
      const newSpan = newEndRow - newStartRow;
      if (newSpan < Math.max(1, Math.floor(originalSpan / 2))) {
        hasOverlap = true;
        overlapDetails = `Element compressed too much due to header/footer constraints`;
        warnings.push(`Element ${section.id}: ${overlapDetails}`);
      }
      
      const adjustedGridRow = `${newStartRow} / ${newEndRow === totalRows + 1 ? '-1' : newEndRow}`;
      
      adjustedSections.push({
        ...section,
        originalGridRow,
        adjustedGridRow,
        hasOverlap,
        overlapDetails,
        style: {
          ...section.style,
          gridRow: adjustedGridRow
        }
      });
    });
    
    return {
      adjustedSections,
      warnings,
      availableContentRows,
      contentStartRow,
      contentEndRow
    };
  }
  
  static renderWarnings(warnings: string[]): React.ReactNode {
    if (warnings.length === 0) return null;
    
    return (
      <Alert className="mb-4 border-orange-300 bg-orange-50">
        <AlertTriangle className="h-4 w-4 text-orange-600" />
        <AlertDescription>
          <div className="font-medium text-orange-800 mb-2">Layout Adjustment Warnings:</div>
          <ul className="text-sm text-orange-700 space-y-1">
            {warnings.map((warning, index) => (
              <li key={index} className="flex items-start">
                <span className="mr-2">•</span>
                <span>{warning}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 text-xs text-orange-600">
            Consider adjusting element positions or disabling header/footer to resolve conflicts.
          </div>
        </AlertDescription>
      </Alert>
    );
  }
}

// Hook for using the layout manager in React components
export function useGridLayout(sections: GridSection[], settings: LayoutSettings) {
  return React.useMemo(() => {
    return GridLayoutManager.calculateLayout(sections, settings);
  }, [sections, settings.totalRows, settings.totalCols, settings.headerEnabled, settings.footerEnabled]);
}

export default GridLayoutManager;