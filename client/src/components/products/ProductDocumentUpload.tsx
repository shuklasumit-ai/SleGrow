import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadDocumentDialog } from "@/components/documents/UploadDocumentDialog";
import { Plus, Upload, FileText, LayoutTemplate } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface ProductDocumentUploadProps {
  productId: number;
  productName: string;
  onUploadComplete?: () => void;
  className?: string;
  variant?: "card" | "button" | "inline";
}

export function ProductDocumentUpload({ 
  productId, 
  productName, 
  onUploadComplete,
  className = "",
  variant = "card"
}: ProductDocumentUploadProps) {
  const queryClient = useQueryClient();
  const [showUploadDialog, setShowUploadDialog] = useState(false);

  const handleUploadComplete = () => {
    // Invalidate product documents query
    queryClient.invalidateQueries({ 
      queryKey: ['/api/document-management/documents', 'product', productId] 
    });
    
    onUploadComplete?.();
    setShowUploadDialog(false);
  };

  if (variant === "button") {
    return (
      <>
        <Button 
          type="button"
          onClick={() => setShowUploadDialog(true)} 
          className={className}
          size="sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Documents
        </Button>
        
        <UploadDocumentDialog
          open={showUploadDialog}
          onOpenChange={setShowUploadDialog}
          onUploadComplete={handleUploadComplete}
          entityType="product"
          entityId={productId}
          entityName={productName}
          lockToEntity={true}
        />
      </>
    );
  }

  if (variant === "inline") {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <FileText className="h-4 w-4" />
          <span>Attach documents to this product</span>
        </div>
        <div className="flex gap-2">
          <Button 
            type="button"
            onClick={() => setShowUploadDialog(true)} 
            variant="outline"
            size="sm"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Files
          </Button>
        </div>
        
        <UploadDocumentDialog
          open={showUploadDialog}
          onOpenChange={setShowUploadDialog}
          onUploadComplete={handleUploadComplete}
          entityType="product"
          entityId={productId}
          entityName={productName}
          lockToEntity={true}
        />
      </div>
    );
  }

  // Default card variant
  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-5 w-5" />
          Product Documents
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-600">
          Attach standard documents and specification templates to this product for easy access and organization.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            type="button"
            onClick={() => setShowUploadDialog(true)} 
            className="flex-1"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Documents
          </Button>
        </div>
        
        <div className="text-xs text-gray-500 space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="h-3 w-3" />
            <span><strong>Standard Documents:</strong> PDFs, Word docs, spreadsheets stored in cloud storage</span>
          </div>
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-3 w-3" />
            <span><strong>Specification Templates:</strong> Proposal templates from the template library</span>
          </div>
        </div>
        
        <UploadDocumentDialog
          open={showUploadDialog}
          onOpenChange={setShowUploadDialog}
          onUploadComplete={handleUploadComplete}
          entityType="product"
          entityId={productId}
          entityName={productName}
          lockToEntity={true}
        />
      </CardContent>
    </Card>
  );
}