import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Filter, Users, Building2, UserX, Calendar, ChevronDown, ChevronUp } from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

import { Contact, Account } from "@/../../shared/schema";
import { ContactCard } from "@/components/contacts/ContactCard";
import { ViewEditContactDialog } from "@/components/contacts/ViewEditContactDialog";
import { ContactActionDialog } from "@/components/contacts/ContactActionDialog";
import { AssociateContactDialog } from "@/components/contacts/AssociateContactDialog";
import { Pagination } from "@/components/ui/pagination";

export default function Contacts() {
  const navigate = useNavigate();
  const [showViewEditContact, setShowViewEditContact] = useState(false);
  const [showContactAction, setShowContactAction] = useState(false);
  const [showAssociateContact, setShowAssociateContact] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactAction, setContactAction] = useState<"delete" | "deassociate" | null>(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [contactTypeFilter, setContactTypeFilter] = useState<string>("all");
  const [isDecisionMakerFilter, setIsDecisionMakerFilter] = useState<string>("all");
  const [dateRangeFilter, setDateRangeFilter] = useState<string>("all");
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>();
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>();
  const [showFilters, setShowFilters] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Fetch contacts
  const { data: contacts = [], isLoading: contactsLoading } = useQuery({
    queryKey: ['/api/contacts'],
  });

  // Fetch accounts for filter dropdown
  const { data: accounts = [] } = useQuery({
    queryKey: ['/api/accounts'],
  });

  // Helper function to check date range
  const isWithinDateRange = (contactDate: string) => {
    const date = new Date(contactDate);
    const now = new Date();
    
    switch (dateRangeFilter) {
      case "today":
        return date.toDateString() === now.toDateString();
      case "week":
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return date >= weekAgo;
      case "month":
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return date >= monthAgo;
      case "quarter":
        const quarterAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        return date >= quarterAgo;
      case "year":
        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        return date >= yearAgo;
      case "custom":
        if (!customStartDate && !customEndDate) return true;
        if (customStartDate && customEndDate) {
          return date >= customStartDate && date <= customEndDate;
        }
        if (customStartDate) return date >= customStartDate;
        if (customEndDate) return date <= customEndDate;
        return true;
      default:
        return true;
    }
  };

  // Filter contacts based on search and filters
  const filteredContacts = contacts.filter((contact: Contact) => {
    const matchesSearch = 
      contact.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.title?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAccount = 
      accountFilter === "all" || 
      (accountFilter === "no-association" && !contact.accountId) ||
      (contact.accountId && contact.accountId.toString() === accountFilter);

    const matchesContactType = 
      contactTypeFilter === "all" || 
      contact.contactType === contactTypeFilter;

    const matchesDecisionMaker = 
      isDecisionMakerFilter === "all" ||
      (isDecisionMakerFilter === "yes" && contact.isDecisionMaker) ||
      (isDecisionMakerFilter === "no" && !contact.isDecisionMaker);

    const matchesDateRange = 
      dateRangeFilter === "all" || 
      (contact.createdAt && isWithinDateRange(contact.createdAt));

    return matchesSearch && matchesAccount && matchesContactType && matchesDecisionMaker && matchesDateRange;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredContacts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedContacts = filteredContacts.slice(startIndex, endIndex);

  // Reset to first page when filters change
  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Handle items per page change
  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  // Get account name for display
  const getAccountName = (accountId: number | null) => {
    if (!accountId) return "No Association";
    const account = accounts.find((acc: Account) => acc.id === accountId);
    return account?.accountName || "Unknown Account";
  };

  // Statistics
  const totalContacts = contacts.length;
  const associatedContacts = contacts.filter((c: Contact) => c.accountId).length;
  const unassociatedContacts = totalContacts - associatedContacts;
  const decisionMakers = contacts.filter((c: Contact) => c.isDecisionMaker).length;

  return (
    <AppLayout title="Contacts">
      <div className="h-full flex flex-col">
        {/* PART 1: Responsive Header Section */}
        <div className="flex-shrink-0 space-y-4 pb-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Contacts</h1>
              <p className="text-muted-foreground">
                Manage your contact database and associations
              </p>
            </div>
            <Button onClick={() => navigate("/contacts/create")} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Contact
            </Button>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Contacts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  <span className="text-2xl font-bold">{totalContacts}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Associated
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-green-600" />
                  <span className="text-2xl font-bold">{associatedContacts}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Unassociated
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <UserX className="h-5 w-5 text-orange-600" />
                  <span className="text-2xl font-bold">{unassociatedContacts}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Decision Makers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />
                  <span className="text-2xl font-bold">{decisionMakers}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search contacts by name, email, phone, or title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
            >
              <Filter className="h-4 w-4" />
              Filters
              {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Collapsible Filters */}
        <Collapsible open={showFilters} onOpenChange={setShowFilters}>
          <CollapsibleContent className="space-y-4">
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Account</label>
                    <Select value={accountFilter} onValueChange={(value) => { setAccountFilter(value); handleFilterChange(); }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Accounts" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Accounts</SelectItem>
                        <SelectItem value="no-association">No Association</SelectItem>
                        {accounts.map((account: Account) => (
                          <SelectItem key={account.id} value={account.id.toString()}>
                            {account.accountName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Contact Type</label>
                    <Select value={contactTypeFilter} onValueChange={(value) => { setContactTypeFilter(value); handleFilterChange(); }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                        <SelectItem value="personal">Personal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Decision Maker</label>
                    <Select value={isDecisionMakerFilter} onValueChange={(value) => { setIsDecisionMakerFilter(value); handleFilterChange(); }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Contacts" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Contacts</SelectItem>
                        <SelectItem value="yes">Decision Makers</SelectItem>
                        <SelectItem value="no">Non-Decision Makers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Created Date</label>
                    <Select value={dateRangeFilter} onValueChange={(value) => { setDateRangeFilter(value); handleFilterChange(); }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Time" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Time</SelectItem>
                        <SelectItem value="today">Today</SelectItem>
                        <SelectItem value="week">Last 7 Days</SelectItem>
                        <SelectItem value="month">Last 30 Days</SelectItem>
                        <SelectItem value="quarter">Last 90 Days</SelectItem>
                        <SelectItem value="year">Last Year</SelectItem>
                        <SelectItem value="custom">Custom Range</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Custom Date Range */}
                {dateRangeFilter === "custom" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Start Date</label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {customStartDate ? format(customStartDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <input
                            type="date"
                            className="p-3 border-0 outline-0"
                            onChange={(e) => { setCustomStartDate(e.target.value ? new Date(e.target.value) : undefined); handleFilterChange(); }}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">End Date</label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {customEndDate ? format(customEndDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <input
                            type="date"
                            className="p-3 border-0 outline-0"
                            onChange={(e) => { setCustomEndDate(e.target.value ? new Date(e.target.value) : undefined); handleFilterChange(); }}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center mt-4 pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    {filteredContacts.length !== totalContacts 
                      ? `${filteredContacts.length} of ${totalContacts} contacts found`
                      : `${totalContacts} total contacts`
                    }
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchTerm("");
                      setAccountFilter("all");
                      setContactTypeFilter("all");
                      setIsDecisionMakerFilter("all");
                      setDateRangeFilter("all");
                      setCustomStartDate(undefined);
                      setCustomEndDate(undefined);
                      handleFilterChange();
                    }}
                    className="gap-2"
                  >
                    <Filter className="h-4 w-4" />
                    Clear All Filters
                  </Button>
                </div>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>



        {/* Contacts List */}
        {contactsLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredContacts.length > 0 ? (
          <div className="space-y-6">
            {/* Top Pagination */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredContacts.length}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              onItemsPerPageChange={handleItemsPerPageChange}
            />

            <div className="space-y-4">
              {paginatedContacts.map((contact: Contact) => (
                <ContactCard
                  key={contact.id}
                  contact={contact}
                  accountName={getAccountName(contact.accountId)}
                  onView={(contact) => {
                    console.log("View contact:", contact);
                    setSelectedContact(contact);
                    setShowViewEditContact(true);
                  }}
                  onEdit={(contact) => {
                    console.log("Edit contact:", contact);
                    setSelectedContact(contact);
                    setShowViewEditContact(true);
                  }}
                  onDelete={(contact) => {
                    setSelectedContact(contact);
                    setContactAction("delete");
                    setShowContactAction(true);
                  }}
                  onDeAssociate={(contact) => {
                    setSelectedContact(contact);
                    setContactAction("deassociate");
                    setShowContactAction(true);
                  }}
                  onAssociate={(contact) => {
                    setSelectedContact(contact);
                    setShowAssociateContact(true);
                  }}
                />
              ))}
            </div>

            {/* Bottom Pagination - only show if there are many items */}
            {totalPages > 3 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredContacts.length}
                itemsPerPage={itemsPerPage}
                onPageChange={handlePageChange}
                onItemsPerPageChange={handleItemsPerPageChange}
                showItemsPerPage={false}
              />
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No contacts found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  {searchTerm || accountFilter !== "all" || contactTypeFilter !== "all" || isDecisionMakerFilter !== "all"
                    ? "Try adjusting your search criteria or filters."
                    : "Get started by creating your first contact."}
                </p>
                <Button onClick={() => navigate("/contacts/create")} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Contact
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dialogs */}
        <ViewEditContactDialog
          open={showViewEditContact}
          onOpenChange={setShowViewEditContact}
          contact={selectedContact}
          accountId={selectedContact?.accountId || null}
        />

        <ContactActionDialog
          open={showContactAction}
          onOpenChange={setShowContactAction}
          contact={selectedContact}
          action={contactAction}
          accountId={selectedContact?.accountId || null}
        />

        <AssociateContactDialog
          open={showAssociateContact}
          onOpenChange={setShowAssociateContact}
          contact={selectedContact}
        />
      </div>
    </AppLayout>
  );
}