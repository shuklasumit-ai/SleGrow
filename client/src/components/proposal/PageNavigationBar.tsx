import React, { useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, FileText, Trash2, AlertTriangle, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface PageData {
  id: number;
  title: string;
  elementCount: number;
  hasContent: boolean;
}

interface PageNavigationBarProps {
  currentPage: number;
  pages: PageData[];
  onPageChange: (page: number) => void;
  onAddPage: () => void;
  onDeletePage: (page: number) => void;
  onReorderPage?: (fromIndex: number, toIndex: number) => void;
}

const PageNavigationBar: React.FC<PageNavigationBarProps> = ({
  currentPage,
  pages,
  onPageChange,
  onAddPage,
  onDeletePage,
  onReorderPage
}) => {
  const [deletePageId, setDeletePageId] = useState<number | null>(null);
  
  const currentPageData = pages.find(p => p.id === currentPage);
  const currentPageIndex = pages.findIndex(p => p.id === currentPage);
  const totalPages = pages.length;
  
  const canDeletePage = totalPages > 1;
  const canMovePrevious = currentPageIndex > 0;
  const canMoveNext = currentPageIndex < totalPages - 1;

  const handleDeleteConfirm = () => {
    if (deletePageId) {
      onDeletePage(deletePageId);
      setDeletePageId(null);
    }
  };

  const handleMoveUp = () => {
    if (canMovePrevious && onReorderPage) {
      onReorderPage(currentPageIndex, currentPageIndex - 1);
    }
  };

  const handleMoveDown = () => {
    if (canMoveNext && onReorderPage) {
      onReorderPage(currentPageIndex, currentPageIndex + 1);
    }
  };

  const getPageToDelete = () => pages.find(p => p.id === deletePageId);

  return (
    <>
      <Card className="p-4 border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center justify-between">
          {/* Left: Page Info and Navigation */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-900">Multi-Page Template</span>
              <Badge variant="outline" className="text-xs border-blue-300 text-blue-700">
                {totalPages} page{totalPages !== 1 ? 's' : ''}
              </Badge>
            </div>
            
            {/* Page Navigation Controls */}
            <div className="flex items-center gap-2">
              <Button
                onClick={() => {
                  const prevPageId = pages[currentPageIndex - 1]?.id;
                  if (prevPageId) onPageChange(prevPageId);
                }}
                disabled={!canMovePrevious}
                size="sm"
                variant="outline"
                className="p-2 h-8 w-8"
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              
              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {pages.map((page, index) => (
                  <Button
                    key={page.id}
                    onClick={() => onPageChange(page.id)}
                    size="sm"
                    variant={currentPage === page.id ? "default" : "outline"}
                    className={`px-3 py-1 text-xs h-8 ${
                      currentPage === page.id 
                        ? 'bg-blue-600 text-white border-blue-600' 
                        : 'border-blue-300 text-blue-700 hover:bg-blue-100'
                    }`}
                  >
                    {index + 1}
                  </Button>
                ))}
              </div>
              
              <Button
                onClick={() => {
                  const nextPageId = pages[currentPageIndex + 1]?.id;
                  if (nextPageId) onPageChange(nextPageId);
                }}
                disabled={!canMoveNext}
                size="sm"
                variant="outline"
                className="p-2 h-8 w-8"
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Page Reordering */}
            {onReorderPage && totalPages > 1 && (
              <>
                <Button
                  onClick={handleMoveUp}
                  disabled={!canMovePrevious}
                  size="sm"
                  variant="outline"
                  className="p-2 h-8 w-8"
                  title="Move page up"
                >
                  <ArrowUp className="h-3 w-3" />
                </Button>
                <Button
                  onClick={handleMoveDown}
                  disabled={!canMoveNext}
                  size="sm"
                  variant="outline"
                  className="p-2 h-8 w-8"
                  title="Move page down"
                >
                  <ArrowDown className="h-3 w-3" />
                </Button>
              </>
            )}
            
            {/* Delete Page */}
            {canDeletePage && (
              <Button
                onClick={() => setDeletePageId(currentPage)}
                size="sm"
                variant="outline"
                className="p-2 h-8 w-8 text-red-600 border-red-300 hover:bg-red-50"
                title="Delete current page"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
            
            {/* Add Page */}
            <Button 
              onClick={onAddPage}
              size="sm" 
              variant="default"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="h-3 w-3 mr-1" />
              Add Page
            </Button>
          </div>
        </div>

        {/* Current Page Info */}
        {currentPageData && (
          <div className="mt-3 pt-3 border-t border-blue-200">
            <div className="flex items-center justify-between text-xs">
              <div className="text-blue-700">
                <span className="font-medium">Page {currentPageIndex + 1}:</span> {currentPageData.title}
              </div>
              <div className="text-blue-600">
                {currentPageData.elementCount} element{currentPageData.elementCount !== 1 ? 's' : ''}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deletePageId !== null} onOpenChange={() => setDeletePageId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Delete Page?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {(() => {
                const pageToDelete = getPageToDelete();
                if (!pageToDelete) return null;
                
                const pageNumber = pages.findIndex(p => p.id === deletePageId) + 1;
                const hasContent = pageToDelete.elementCount > 0;
                
                return (
                  <div className="space-y-2">
                    <p>You are about to permanently delete <strong>Page {pageNumber}</strong>.</p>
                    {hasContent && (
                      <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                        <p className="text-red-800 font-medium text-sm">⚠️ This page contains content:</p>
                        <ul className="text-red-700 text-sm mt-1 ml-4 list-disc">
                          <li>{pageToDelete.elementCount} design element{pageToDelete.elementCount !== 1 ? 's' : ''}</li>
                          <li>All content will be permanently lost</li>
                          <li>This action cannot be undone</li>
                        </ul>
                      </div>
                    )}
                    {!hasContent && (
                      <p className="text-gray-600 text-sm">This page is empty and can be safely deleted.</p>
                    )}
                  </div>
                );
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Page
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default PageNavigationBar;