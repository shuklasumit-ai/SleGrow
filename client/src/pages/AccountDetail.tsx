import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { AccountDetailView } from "@/components/accounts/AccountDetailView";
import { EditAccountDialog } from "@/components/accounts/forms/EditAccountDialog";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import type { Account } from "@shared/schema";

export default function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const accountId = id ? parseInt(id) : undefined;

  // Use the ultra-fast complete data endpoint
  const { data: completeData, isLoading, error } = useQuery({
    queryKey: [`/api/accounts/${accountId}/complete`],
    enabled: !!accountId && !isNaN(accountId),
  });

  const account = completeData?.account;

  const handleEdit = (accountToEdit: Account) => {
    setEditDialogOpen(true);
  };

  const handleAddContact = () => {
    // TODO: Implement add contact functionality
    console.log("Add contact for account:", id);
  };

  const handleAddOpportunity = () => {
    // TODO: Implement add opportunity functionality
    console.log("Add opportunity for account:", id);
  };

  if (!accountId || isNaN(accountId)) {
    return (
      <AppLayout title="Account Not Found">
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/accounts")}
              className="flex items-center"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Accounts
            </Button>
          </div>
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Invalid Account ID</h2>
            <p className="text-muted-foreground mb-4">
              The account ID provided is not valid.
            </p>
            <Button onClick={() => navigate("/accounts")}>
              Return to Accounts
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (isLoading) {
    return (
      <AppLayout title="Account Details">
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/accounts")}
              className="flex items-center"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Accounts
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
          <div className="h-96 bg-muted animate-pulse rounded-lg" />
        </div>
      </AppLayout>
    );
  }

  if (error || !account) {
    return (
      <AppLayout title="Account Not Found">
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/accounts")}
              className="flex items-center"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Accounts
            </Button>
          </div>
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Account not found</h2>
            <p className="text-muted-foreground mb-4">
              The account you're looking for doesn't exist or you don't have permission to view it.
            </p>
            <Button onClick={() => navigate("/accounts")}>
              Return to Accounts
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={`Account: ${account.accountName}`}>
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/accounts")}
            className="flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Accounts
          </Button>
        </div>

        <AccountDetailView
          account={account}
          contacts={completeData?.contacts || []}
          leads={completeData?.leads || []}
          activities={completeData?.activities || []}
          onEdit={handleEdit}
          onAddContact={handleAddContact}
        />

        <EditAccountDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          account={account}
        />
      </div>
    </AppLayout>
  );
}