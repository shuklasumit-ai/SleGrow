import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Search, Filter, Plus, Grid, List, Building, ChevronDown, ChevronUp, X, Calendar } from "lucide-react";
import { AccountCard } from "./AccountCard";
import { AccountTable } from "./AccountTable";
import type { Account } from "@shared/schema";

interface AccountListProps {
  accounts: Account[];
  onCreateAccount: () => void;
  onEditAccount: (account: Account) => void;
  onViewAccount: (account: Account) => void;
  onDeleteAccount?: (account: Account) => void;
  isLoading?: boolean;
  isDeleting?: boolean;
}

export function AccountList({ 
  accounts, 
  onCreateAccount, 
  onEditAccount, 
  onViewAccount, 
  onDeleteAccount,
  isLoading = false,
  isDeleting = false 
}: AccountListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterTier, setFilterTier] = useState<string>("all");
  const [filterCountry, setFilterCountry] = useState<string>("all");
  const [filterCurrency, setFilterCurrency] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState<string>("");
  const [filterDateTo, setFilterDateTo] = useState<string>("");
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");

  const filteredAccounts = accounts.filter(account => {
    const matchesSearch = account.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         account.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         account.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         account.corporateEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === "all" || account.accountType === filterType;
    const matchesTier = filterTier === "all" || account.accountTier === filterTier;
    const matchesCountry = filterCountry === "all" || account.country === filterCountry;
    const matchesCurrency = filterCurrency === "all" || account.currency === filterCurrency;
    
    let matchesDateRange = true;
    if (filterDateFrom || filterDateTo) {
      const accountDate = new Date(account.createdAt);
      if (filterDateFrom) {
        const fromDate = new Date(filterDateFrom);
        matchesDateRange = matchesDateRange && accountDate >= fromDate;
      }
      if (filterDateTo) {
        const toDate = new Date(filterDateTo);
        toDate.setHours(23, 59, 59, 999); // Include the entire day
        matchesDateRange = matchesDateRange && accountDate <= toDate;
      }
    }
    
    return matchesSearch && matchesType && matchesTier && matchesCountry && matchesCurrency && matchesDateRange;
  });

  const accountTypes = Array.from(new Set(accounts.map(a => a.accountType))).filter(Boolean);
  const accountTiers = Array.from(new Set(accounts.map(a => a.accountTier))).filter(Boolean);
  const countries = Array.from(new Set(accounts.map(a => a.country))).filter(Boolean).sort();
  const currencies = Array.from(new Set(accounts.map(a => a.currency))).filter(Boolean).sort();

  // Active filters count for badge
  const activeFiltersCount = [
    filterType !== "all",
    filterTier !== "all", 
    filterCountry !== "all",
    filterCurrency !== "all",
    filterDateFrom !== "",
    filterDateTo !== ""
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    setFilterType("all");
    setFilterTier("all");
    setFilterCountry("all");
    setFilterCurrency("all");
    setFilterDateFrom("");
    setFilterDateTo("");
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Accounts</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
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
            <p className="text-muted-foreground">
              Manage your business accounts and relationships
            </p>
          </div>
          <Button onClick={onCreateAccount}>
            <Plus className="h-4 w-4 mr-2" />
            Create Account
          </Button>
        </div>

        {/* Search and Basic Filters */}
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex flex-1 gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search accounts by name, industry, city, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Account Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {accountTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterTier} onValueChange={setFilterTier}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                {accountTiers.map(tier => (
                  <SelectItem key={tier} value={tier}>
                    Tier {tier}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Advanced Search Toggle */}
            <Collapsible open={advancedSearchOpen} onOpenChange={setAdvancedSearchOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Advanced
                  {activeFiltersCount > 0 && (
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0.5 text-xs">
                      {activeFiltersCount}
                    </Badge>
                  )}
                  {advancedSearchOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
            </Collapsible>
          </div>

          {/* View Mode Toggle - Right Side */}
          <div className="flex gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="px-3"
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "table" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="px-3"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Advanced Search Panel */}
        <Collapsible open={advancedSearchOpen} onOpenChange={setAdvancedSearchOpen}>
          <CollapsibleContent className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-sm">Advanced Search</h3>
                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAllFilters}
                    className="text-xs h-auto p-1"
                  >
                    <X className="h-3 w-3 mr-1" />
                    Clear All
                  </Button>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Country Filter */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Country</label>
                  <Select value={filterCountry} onValueChange={setFilterCountry}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Countries" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Countries</SelectItem>
                      {countries.map(country => (
                        <SelectItem key={country} value={country}>
                          {country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Currency Filter */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Currency</label>
                  <Select value={filterCurrency} onValueChange={setFilterCurrency}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Currencies" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Currencies</SelectItem>
                      {currencies.map(currency => (
                        <SelectItem key={currency} value={currency}>
                          {currency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Date From */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Created From</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="date"
                      value={filterDateFrom}
                      onChange={(e) => setFilterDateFrom(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Date To */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Created To</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="date"
                      value={filterDateTo}
                      onChange={(e) => setFilterDateTo(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              {/* Active Filters Summary */}
              {activeFiltersCount > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs text-muted-foreground mr-2">Active filters:</span>
                    {filterType !== "all" && (
                      <Badge variant="outline" className="text-xs">
                        Type: {filterType}
                        <button
                          onClick={() => setFilterType("all")}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )}
                    {filterTier !== "all" && (
                      <Badge variant="outline" className="text-xs">
                        Tier: {filterTier}
                        <button
                          onClick={() => setFilterTier("all")}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )}
                    {filterCountry !== "all" && (
                      <Badge variant="outline" className="text-xs">
                        Country: {filterCountry}
                        <button
                          onClick={() => setFilterCountry("all")}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )}
                    {filterCurrency !== "all" && (
                      <Badge variant="outline" className="text-xs">
                        Currency: {filterCurrency}
                        <button
                          onClick={() => setFilterCurrency("all")}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )}
                    {filterDateFrom !== "" && (
                      <Badge variant="outline" className="text-xs">
                        From: {new Date(filterDateFrom).toLocaleDateString()}
                        <button
                          onClick={() => setFilterDateFrom("")}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )}
                    {filterDateTo !== "" && (
                      <Badge variant="outline" className="text-xs">
                        To: {new Date(filterDateTo).toLocaleDateString()}
                        <button
                          onClick={() => setFilterDateTo("")}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Results Count */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {filteredAccounts.length} of {accounts.length} accounts
            {activeFiltersCount > 0 && (
              <span className="ml-2 text-blue-600">
                ({activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} applied)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* PART 2: Excel-like Content Container */}
      <div className="flex-1 min-h-0">
        {filteredAccounts.length === 0 ? (
          <div className="text-center py-12">
            <Building className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No accounts found</h3>
            <p className="text-muted-foreground mb-6">
              {searchTerm || filterType !== "all" || filterTier !== "all" 
                ? "Try adjusting your search or filters"
                : "Get started by creating your first account"
              }
            </p>
            {(!searchTerm && filterType === "all" && filterTier === "all") && (
              <Button onClick={onCreateAccount}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Account
              </Button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="space-y-4">
            {filteredAccounts.map(account => (
              <AccountCard
                key={account.id}
                account={account}
                onEdit={onEditAccount}
                onView={onViewAccount}
                onDelete={onDeleteAccount}
                isDeleting={isDeleting}
              />
            ))}
          </div>
        ) : (
          <div className="h-full overflow-y-auto">
            <AccountTable
              accounts={filteredAccounts}
              onEdit={onEditAccount}
              onView={onViewAccount}
              onDelete={onDeleteAccount}
              isDeleting={isDeleting}
            />
          </div>
        )}
      </div>
    </div>
  );
}