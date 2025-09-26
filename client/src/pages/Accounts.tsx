import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AccountList } from "@/components/accounts/AccountList";
import { AccountDetailView } from "@/components/accounts/AccountDetailView";
import { EditAccountDialog } from "@/components/accounts/forms/EditAccountDialog";
import { useToast } from "@/hooks/use-toast";
import type { Account } from "@shared/schema";

export default function Accounts() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  
  // State-based navigation for content-only updates
  const [currentView, setCurrentView] = useState<'list' | 'detail'>('list');
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);

  const { data: accounts = [], isLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  // Fetch complete account data when an account is selected
  const { data: completeData, isLoading: isLoadingDetails } = useQuery<{
    account: Account;
    contacts: any[];
    opportunities: any[];
    activities: any[];
  }>({
    queryKey: [`/api/accounts/${selectedAccountId}/complete`],
    enabled: !!selectedAccountId && currentView === 'detail',
  });

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async (accountId: number) => {
      const response = await fetch(`/api/accounts/${accountId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      // If we're viewing the deleted account, go back to list
      if (currentView === 'detail') {
        setCurrentView('list');
        setSelectedAccountId(null);
      }
      toast({
        title: "Success",
        description: "Account deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateAccount = () => {
    navigate("/accounts/create");
  };

  const handleEditAccount = (account: Account) => {
    setSelectedAccount(account);
    setEditDialogOpen(true);
  };

  const handleViewAccount = (account: Account) => {
    // CONTENT-ONLY UPDATE - No page refresh, just update the view state
    setSelectedAccountId(account.id);
    setCurrentView('detail');
  };

  const handleBackToList = () => {
    // CONTENT-ONLY UPDATE - Back to list view
    setCurrentView('list');
    setSelectedAccountId(null);
  };

  const handleDeleteAccount = (account: Account) => {
    deleteAccountMutation.mutate(account.id);
  };

  const handleAddContact = () => {
    // TODO: Implement add contact functionality
    console.log('Add contact for account:', selectedAccountId);
  };

  const handleAddOpportunity = () => {
    // TODO: Implement add opportunity functionality
    console.log('Add opportunity for account:', selectedAccountId);
  };

  const handleEditSelectedAccount = (account: Account) => {
    // TODO: Implement edit functionality
    setSelectedAccount(account);
    setEditDialogOpen(true);
  };

  // CONTENT-ONLY RENDERING - Only the content area changes, header/sidebar stay constant
  return (
    <AppLayout title={currentView === 'list' ? "Accounts" : "Account Details"}>
      {currentView === 'list' ? (
        <AccountList
          accounts={accounts}
          onCreateAccount={handleCreateAccount}
          onEditAccount={handleEditAccount}
          onViewAccount={handleViewAccount}
          onDeleteAccount={handleDeleteAccount}
          isLoading={isLoading}
          isDeleting={deleteAccountMutation.isPending}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackToList}
              className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              ← Back to Accounts
            </button>
          </div>

          {isLoadingDetails ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 bg-gray-200 animate-pulse rounded-lg" />
                ))}
              </div>
              <div className="h-96 bg-gray-200 animate-pulse rounded-lg" />
            </div>
          ) : completeData?.account ? (
            <AccountDetailView
              account={completeData.account}
              contacts={completeData.contacts || []}
              leads={completeData.leads || []}
              activities={completeData.activities || []}
              onEdit={handleEditSelectedAccount}
              onAddContact={handleAddContact}
            />
          ) : (
            <div className="text-center py-12">
              <h2 className="text-xl font-semibold mb-2">Account not found</h2>
              <p className="text-gray-600 mb-4">
                The account you're looking for doesn't exist or you don't have permission to view it.
              </p>
              <button
                onClick={handleBackToList}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Return to Accounts
              </button>
            </div>
          )}
        </div>
      )}

      <EditAccountDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        account={selectedAccount}
      />
    </AppLayout>
  );
}