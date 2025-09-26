import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Plus, Grid, List, Building } from "lucide-react";
import { AccountCard } from "./AccountCard";
import { AccountTable } from "./AccountTable";
import type { Account } from "@shared/schema";

interface AccountListSPAProps {
  onAccountClick: (accountId: number) => void;
}

export default function AccountListSPA({ onAccountClick }: AccountListSPAProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterTier, setFilterTier] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");

  // Fetch accounts data
  const { data: accounts = [], isLoading, error } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const filteredAccounts = accounts.filter(account => {
    const matchesSearch = account.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         account.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         account.city?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === "all" || account.accountType === filterType;
    const matchesTier = filterTier === "all" || account.accountTier === filterTier;
    
    return matchesSearch && matchesType && matchesTier;
  });

  const accountTypes = Array.from(new Set(accounts.map(a => a.accountType))).filter(Boolean);
  const accountTiers = Array.from(new Set(accounts.map(a => a.accountTier))).filter(Boolean);

  const handleCreateAccount = () => {
    // TODO: Implement create account functionality
    console.log('Create account');
  };

  const handleEditAccount = (account: Account) => {
    // TODO: Implement edit account functionality
    console.log('Edit account:', account);
  };

  const handleViewAccount = (account: Account) => {
    onAccountClick(account.id);
  };

  const handleDeleteAccount = (account: Account) => {
    // TODO: Implement delete account functionality
    console.log('Delete account:', account);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Accounts</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-gray-200 animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-2">Error loading accounts</h2>
        <p className="text-gray-600 mb-4">
          There was an error loading your accounts. Please try again.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* PART 1: Responsive Header Section */}
      <div className="flex-shrink-0 space-y-4 pb-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Accounts</h1>
            <p className="text-gray-600">
              Manage your business accounts and relationships
            </p>
          </div>
          <Button onClick={handleCreateAccount}>
            <Plus className="h-4 w-4 mr-2" />
            Create Account
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search accounts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Account Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {accountTypes.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterTier} onValueChange={setFilterTier}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Account Tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                {accountTiers.map(tier => (
                  <SelectItem key={tier} value={tier}>{tier}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex border rounded-lg">
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-r-none"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-l-none border-l"
              >
                <Grid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* PART 2: Content Area - Responsive without horizontal scroll */}
      <div className="flex-1 min-h-0">
        {filteredAccounts.length === 0 ? (
          <div className="text-center py-12">
            <Building className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No accounts found</h2>
            <p className="text-gray-600 mb-4">
              {searchTerm || filterType !== "all" || filterTier !== "all" 
                ? "Try adjusting your search or filters"
                : "Get started by creating your first account"
              }
            </p>
            <Button onClick={handleCreateAccount}>
              <Plus className="h-4 w-4 mr-2" />
              Create Account
            </Button>
          </div>
        ) : (
          <>
            {viewMode === "table" ? (
              <div className="bg-white rounded-lg shadow">
                <AccountTable
                  accounts={filteredAccounts}
                  onEditAccount={handleEditAccount}
                  onViewAccount={handleViewAccount}
                  onDeleteAccount={handleDeleteAccount}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAccounts.map((account) => (
                  <AccountCard
                    key={account.id}
                    account={account}
                    onEdit={handleEditAccount}
                    onView={handleViewAccount}
                    onDelete={handleDeleteAccount}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}