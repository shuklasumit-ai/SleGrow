
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  entityType: string;
}

export function ImportDialog({ open, onOpenChange, title, entityType }: ImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleImport = () => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a CSV file to import",
        variant: "destructive",
      });
      return;
    }

    // Simulate import process
    setIsImporting(true);
    setTimeout(() => {
      setIsImporting(false);
      onOpenChange(false);
      toast({
        title: "Import successful",
        description: `${file.name} has been imported successfully`,
      });
      setFile(null);
    }, 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Upload a CSV file to import {entityType}. Make sure your CSV file follows the required format.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="file">CSV File</Label>
            <Input 
              id="file" 
              type="file" 
              accept=".csv" 
              onChange={handleFileChange}
            />
          </div>
          <div className="text-xs text-muted-foreground">
            <p>The CSV file should contain the following columns:</p>
            {entityType === "leads" && (
              <ul className="list-disc pl-4 mt-1">
                <li>name</li>
                <li>email</li>
                <li>phone</li>
                <li>company</li>
                <li>position</li>
                <li>status</li>
                <li>value</li>
              </ul>
            )}
            {entityType === "accounts" && (
              <ul className="list-disc pl-4 mt-1">
                <li>name</li>
                <li>type</li>
                <li>industry</li>
                <li>website</li>
                <li>phone</li>
                <li>address</li>
                <li>revenue</li>
              </ul>
            )}
            {entityType === "products" && (
              <ul className="list-disc pl-4 mt-1">
                <li>name</li>
                <li>sku</li>
                <li>price</li>
                <li>category</li>
                <li>description</li>
              </ul>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleImport} disabled={!file || isImporting}>
            {isImporting ? "Importing..." : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
