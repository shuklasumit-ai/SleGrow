import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, UserMinus, AlertTriangle } from "lucide-react";
import type { Contact } from "@shared/schema";

interface ContactActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: Contact | null;
  action: "delete" | "deassociate" | null;
  accountId: number | null;
}

export function ContactActionDialog({ 
  open, 
  onOpenChange, 
  contact, 
  action, 
  accountId 
}: ContactActionDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteContactMutation = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/contacts/${contact?.id}`, {
        method: "DELETE",
        headers,
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || error.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/contacts'] });
      if (accountId) {
        queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/complete`] });
      }
      toast({
        title: "Success",
        description: "Contact deleted successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete contact",
        variant: "destructive",
      });
    },
  });

  const deassociateContactMutation = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/contacts/${contact?.id}/deassociate`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ accountId: null }),
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || error.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/contacts'] });
      if (accountId) {
        queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/complete`] });
      }
      toast({
        title: "Success",
        description: "Contact de-associated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to de-associate contact",
        variant: "destructive",
      });
    },
  });

  const handleConfirm = () => {
    if (action === "delete") {
      deleteContactMutation.mutate();
    } else if (action === "deassociate") {
      deassociateContactMutation.mutate();
    }
  };

  if (!contact || !action) return null;

  const isLoading = deleteContactMutation.isPending || deassociateContactMutation.isPending;

  const getActionConfig = () => {
    if (action === "delete") {
      return {
        title: "Delete Contact",
        description: "Are you sure you want to permanently delete this contact from the system? This action cannot be undone.",
        icon: <Trash2 className="h-5 w-5 text-red-600" />,
        buttonText: "Delete Contact",
        buttonVariant: "destructive" as const,
        loadingText: "Deleting..."
      };
    } else {
      return {
        title: "De-Associate Contact",
        description: "This will remove the contact from this account but keep them in the system. They can be re-associated with other accounts later.",
        icon: <UserMinus className="h-5 w-5 text-orange-600" />,
        buttonText: "De-Associate",
        buttonVariant: "default" as const,
        loadingText: "De-associating..."
      };
    }
  };

  const config = getActionConfig();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {config.icon}
            {config.title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-900 dark:text-gray-100">
                {config.description}
              </p>
            </div>
          </div>
          
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <UserMinus className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">
                  {contact.firstName} {contact.lastName}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {contact.email || contact.phone || "No contact information"}
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={config.buttonVariant}
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? config.loadingText : config.buttonText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}