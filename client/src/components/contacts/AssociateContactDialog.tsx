import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Search } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

import { Contact, Account } from "@/../../shared/schema";

interface AssociateContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: Contact | null;
}

export function AssociateContactDialog({
  open,
  onOpenChange,
  contact,
}: AssociateContactDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

  // Fetch accounts
  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ['/api/accounts'],
    enabled: open,
  });

  // Filter accounts based on search
  const filteredAccounts = accounts.filter((account: Account) =>
    account.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.accountType?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const associateContactMutation = useMutation({
    mutationFn: async (accountId: number) => {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/contacts/${contact?.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ accountId }),
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || error.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/contacts'] });
      if (selectedAccount) {
        queryClient.invalidateQueries({ queryKey: [`/api/accounts/${selectedAccount.id}/complete`] });
      }
      toast({
        title: "Success",
        description: `Contact associated with ${selectedAccount?.accountName}`,
      });
      onOpenChange(false);
      setSelectedAccount(null);
      setSearchTerm("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to associate contact",
        variant: "destructive",
      });
    },
  });

  const handleAssociate = () => {
    if (selectedAccount && contact) {
      associateContactMutation.mutate(selectedAccount.id);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setSelectedAccount(null);
    setSearchTerm("");
  };

  if (!contact) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Associate Contact with Account
          </DialogTitle>
          <DialogDescription>
            Select an account to associate with {contact.firstName} {contact.lastName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search accounts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Account Selection */}
          <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
            {accountsLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
            ) : filteredAccounts.length > 0 ? (
              filteredAccounts.map((account: Account) => (
                <Card
                  key={account.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedAccount?.id === account.id
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                  onClick={() => setSelectedAccount(account)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {account.accountName}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {account.industry || "No industry specified"}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={account.accountType === "customer" ? "default" : "secondary"}>
                          {account.accountType}
                        </Badge>
                        {account.accountStage && (
                          <p className="text-xs text-gray-500 mt-1">
                            {account.accountStage}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-8">
                <Building2 className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600 dark:text-gray-400">
                  {searchTerm ? "No accounts found matching your search." : "No accounts available."}
                </p>
              </div>
            )}
          </div>

          {/* Selected Account Preview */}
          {selectedAccount && (
            <Card className="border-primary bg-primary/5">
              <CardContent className="p-4">
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                  Selected Account:
                </h4>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{selectedAccount.accountName}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {selectedAccount.industry || "No industry specified"}
                    </p>
                  </div>
                  <Badge variant={selectedAccount.accountType === "customer" ? "default" : "secondary"}>
                    {selectedAccount.accountType}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleAssociate}
            disabled={!selectedAccount || associateContactMutation.isPending}
          >
            {associateContactMutation.isPending ? "Associating..." : "Associate Contact"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}