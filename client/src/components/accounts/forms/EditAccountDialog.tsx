import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AccountFormFields } from "./AccountFormFields";
import { updateAccountSchema, type UpdateAccount, type Account } from "@shared/schema";

// API helper function
const apiRequest = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
};

interface EditAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: Account | null;
}

export function EditAccountDialog({ open, onOpenChange, account }: EditAccountDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<UpdateAccount>({
    resolver: zodResolver(updateAccountSchema),
    defaultValues: {
      accountName: "",
      accountType: "prospect",
      accountTier: "C",
      accountStage: "prospecting",
      engagementScore: 0,
      currencyId: 1, // Default to first currency (USD)
    },
  });

  // Fetch users for account manager selection
  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
    enabled: open,
  });

  // Update form when account changes
  useEffect(() => {
    if (account && open) {
      // Transform account data to match form structure
      const formData = {
        ...account,
        // Remove fields that shouldn't be updated
        id: undefined,
        createdAt: undefined,
        updatedAt: undefined,
        createdBy: undefined,
      };
      form.reset(formData);
    }
  }, [account, open, form]);

  const updateAccountMutation = useMutation({
    mutationFn: async (data: UpdateAccount) => {
      if (!account) throw new Error("No account selected");
      return apiRequest(`/api/accounts/${account.id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      if (account) {
        queryClient.invalidateQueries({ queryKey: ["/api/accounts", account.id] });
      }
      toast({
        title: "Success",
        description: "Account updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update account",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: UpdateAccount) => {
    updateAccountMutation.mutate(data);
  };

  if (!account) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Account: {account.accountName}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <AccountFormFields form={form} users={users} />
            
            <div className="flex justify-end space-x-2 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={updateAccountMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateAccountMutation.isPending}
              >
                {updateAccountMutation.isPending ? "Updating..." : "Update Account"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}