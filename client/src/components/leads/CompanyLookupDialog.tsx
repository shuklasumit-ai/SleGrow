import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Plus, Building, MapPin, Globe } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

interface Account {
  id: number;
  accountName: string;
  industry?: string;
  city?: string;
  country?: string;
  website?: string;
  accountType?: string;
}

interface CompanyLookupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (company: { id: number; name: string }) => void;
}

const createAccountSchema = z.object({
  accountName: z.string().min(1, "Company name is required").max(255),
  industry: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  website: z.string().url("Invalid website URL").optional().or(z.literal("")),
});

type CreateAccountData = z.infer<typeof createAccountSchema>;

export function CompanyLookupDialog({ open, onOpenChange, onSelect }: CompanyLookupDialogProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateAccountData>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      accountName: "",
      industry: "",
      city: "",
      country: "",
      website: "",
    },
  });

  // Search accounts
  const { data: accounts = [], isLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts/search", searchTerm],
    queryFn: async () => {
      if (!searchTerm || !searchTerm.trim()) return [];
      const response = await fetch(`/api/accounts?search=${encodeURIComponent(searchTerm.trim())}`);
      if (!response.ok) throw new Error("Failed to search accounts");
      return response.json();
    },
    enabled: Boolean(searchTerm && searchTerm.trim().length > 0),
    staleTime: 30000, // Cache for 30 seconds to prevent duplicate requests
  });

  // Create account mutation
  const createAccountMutation = useMutation({
    mutationFn: async (data: CreateAccountData) => {
      return apiRequest("/api/accounts", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: (newAccount) => {
      toast({
        title: "Success",
        description: "Company created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      onSelect({ id: newAccount.id, name: newAccount.accountName });
      onOpenChange(false);
      setShowCreateForm(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create company",
        variant: "destructive",
      });
    },
  });

  const handleCreateAccount = (data: CreateAccountData) => {
    createAccountMutation.mutate(data);
  };

  const handleSelectAccount = (account: Account) => {
    onSelect({ id: account.id, name: account.accountName });
    onOpenChange(false);
  };

  const handleCreateNew = () => {
    if (searchTerm.trim()) {
      form.setValue("accountName", searchTerm.trim());
    }
    setShowCreateForm(true);
  };

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setSearchTerm("");
      setShowCreateForm(false);
      form.reset();
    }
  }, [open, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Building className="h-5 w-5 mr-2" />
            {showCreateForm ? "Create New Company" : "Select Company"}
          </DialogTitle>
          <DialogDescription>
            {showCreateForm 
              ? "Fill in the required details to create a new company account."
              : "Search for existing companies or create a new one for this lead."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {!showCreateForm ? (
            <>
              {/* Search Section */}
              <div className="space-y-4 pb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search for companies..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                <div className="flex justify-between items-center">
                  <p className="text-sm text-muted-foreground">
                    {searchTerm ? `${accounts.length} results found` : "Type to search for companies"}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCreateNew}
                    className="flex items-center"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Create New
                  </Button>
                </div>
              </div>

              {/* Results Section */}
              <div className="flex-1 overflow-y-auto space-y-3">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-sm text-muted-foreground">Searching...</div>
                  </div>
                ) : accounts.length > 0 ? (
                  accounts.map((account) => (
                    <Card 
                      key={account.id} 
                      className="cursor-pointer hover:shadow-md transition-shadow border-2 hover:border-primary/20"
                      onClick={() => handleSelectAccount(account)}
                    >
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg flex items-center justify-between">
                          <span className="flex items-center">
                            <Building className="h-4 w-4 mr-2" />
                            {account.accountName}
                          </span>
                          {account.accountType && (
                            <Badge variant="secondary">{account.accountType}</Badge>
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="space-y-2 text-sm text-muted-foreground">
                          {account.industry && (
                            <div className="flex items-center">
                              <span className="font-medium mr-2">Industry:</span>
                              {account.industry}
                            </div>
                          )}
                          {(account.city || account.country) && (
                            <div className="flex items-center">
                              <MapPin className="h-3 w-3 mr-1" />
                              {[account.city, account.country].filter(Boolean).join(", ")}
                            </div>
                          )}
                          {account.website && (
                            <div className="flex items-center">
                              <Globe className="h-3 w-3 mr-1" />
                              {account.website}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : searchTerm ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Building className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium text-lg mb-2">No companies found</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      No companies match your search "{searchTerm}"
                    </p>
                    <Button onClick={handleCreateNew} className="flex items-center">
                      <Plus className="h-4 w-4 mr-2" />
                      Create "{searchTerm}"
                    </Button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            /* Create Form Section */
            <div className="flex-1 overflow-y-auto">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleCreateAccount)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="accountName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Acme Corporation" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="industry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Industry</FormLabel>
                          <FormControl>
                            <Input placeholder="Technology" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input placeholder="San Francisco" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country</FormLabel>
                          <FormControl>
                            <Input placeholder="United States" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Website</FormLabel>
                          <FormControl>
                            <Input placeholder="https://www.company.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end space-x-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCreateForm(false)}
                    >
                      Back to Search
                    </Button>
                    <Button
                      type="submit"
                      disabled={createAccountMutation.isPending}
                    >
                      {createAccountMutation.isPending ? "Creating..." : "Create Company"}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}