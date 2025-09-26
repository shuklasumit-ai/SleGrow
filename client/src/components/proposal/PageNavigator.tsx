import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Eye, Grid3X3 } from 'lucide-react';

interface PageNavigatorProps {
  pages: Array<{
    id: number;
    title: string;
    elementCount: number;
    hasHeader: boolean;
    hasFooter: boolean;
  }>;
  currentPageId: number;
  onPageSelect: (pageId: number) => void;
  showGrid: boolean;
}

const PageNavigator: React.FC<PageNavigatorProps> = ({
  pages,
  currentPageId,
  onPageSelect,
  showGrid
}) => {
  return (
    <Card className="p-3 border-t">
      <div className="flex items-center gap-2 mb-3">
        <Eye className="h-4 w-4 text-gray-600" />
        <span className="text-sm font-medium text-gray-700">Page Navigator</span>
        <Badge variant="outline" className="text-xs">
          {pages.length} page{pages.length !== 1 ? 's' : ''}
        </Badge>
      </div>

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {pages.map((page) => (
          <Button
            key={page.id}
            onClick={() => onPageSelect(page.id)}
            variant={currentPageId === page.id ? "default" : "outline"}
            className={`w-full justify-start p-3 h-auto ${
              currentPageId === page.id ? 'bg-blue-600 text-white' : 'hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center w-full">
              <FileText className="h-4 w-4 mr-2 flex-shrink-0" />
              <div className="flex-1 text-left">
                <div className="text-sm font-medium">{page.title}</div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs opacity-75">
                    {page.elementCount} element{page.elementCount !== 1 ? 's' : ''}
                  </span>
                  {page.hasHeader && (
                    <Badge variant="secondary" className="text-xs px-1 py-0">
                      H
                    </Badge>
                  )}
                  {page.hasFooter && (
                    <Badge variant="secondary" className="text-xs px-1 py-0">
                      F
                    </Badge>
                  )}
                  {showGrid && (
                    <Grid3X3 className="h-3 w-3 opacity-50" />
                  )}
                </div>
              </div>
            </div>
          </Button>
        ))}
      </div>

      {pages.length === 0 && (
        <div className="text-center py-4 text-gray-500">
          <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No pages created yet</p>
        </div>
      )}
    </Card>
  );
};

export default PageNavigator;