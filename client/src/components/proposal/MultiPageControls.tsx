import React from 'react';
import { Plus, ChevronLeft, ChevronRight, FileText, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface MultiPageControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onAddPage: () => void;
  onDeletePage: (page: number) => void;
  componentType: string;
}

const MultiPageControls: React.FC<MultiPageControlsProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  onAddPage,
  onDeletePage,
  componentType
}) => {
  const getPageLabel = (pageNum: number) => {
    if (pageNum === 1) return 'Page 1';
    return `Page ${pageNum}`;
  };

  const canDeletePage = totalPages > 1;

  return (
    <Card className="p-4 border-b">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-700">Multi-Page Template</span>
          <Badge variant="outline" className="text-xs">
            {totalPages} page{totalPages !== 1 ? 's' : ''}
          </Badge>
        </div>
        
        <Button 
          onClick={onAddPage}
          size="sm" 
          variant="outline"
          className="flex items-center gap-1 text-xs"
        >
          <Plus className="h-3 w-3" />
          Add Page
        </Button>
      </div>

      {/* Page Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            size="sm"
            variant="outline"
            className="p-2"
          >
            <ChevronLeft className="h-3 w-3" />
          </Button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <Button
                key={pageNum}
                onClick={() => onPageChange(pageNum)}
                size="sm"
                variant={currentPage === pageNum ? "default" : "outline"}
                className={`px-3 py-1 text-xs ${
                  currentPage === pageNum 
                    ? 'bg-blue-600 text-white' 
                    : 'hover:bg-gray-50'
                }`}
              >
                {getPageLabel(pageNum)}
              </Button>
            ))}
          </div>
          
          <Button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            size="sm"
            variant="outline"
            className="p-2"
          >
            <ChevronRight className="h-3 w-3" />
          </Button>
        </div>

        {/* Delete Current Page Button */}
        {canDeletePage && (
          <Button
            onClick={() => onDeletePage(currentPage)}
            size="sm"
            variant="outline"
            className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3 w-3" />
            Delete Page
          </Button>
        )}
      </div>

      {/* Help Text */}
      <div className="mt-3 p-2 bg-blue-50 rounded-md">
        <p className="text-xs text-blue-700">
          <strong>Multi-Page Tips:</strong> Headers and footers are shared across all pages. 
          Content will automatically flow to the next page when it exceeds the current page boundaries.
        </p>
      </div>
    </Card>
  );
};

export default MultiPageControls;