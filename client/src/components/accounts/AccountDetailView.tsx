import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContactCard } from "@/components/contacts/ContactCard";
import { CreateContactDialog } from "@/components/contacts/CreateContactDialog";
import { ViewEditContactDialog } from "@/components/contacts/ViewEditContactDialog";
import { ContactActionDialog } from "@/components/contacts/ContactActionDialog";

import { AccountOwnerDialog } from "@/components/accounts/AccountOwnerDialog";
import { 
  Building, 
  MapPin, 
  Phone, 
  Mail, 
  Globe, 
  TrendingUp,
  Calendar,
  Edit,
  Plus,
  PlusCircle,
  Activity,
  User,
  UserCheck
} from "lucide-react";
import type { Account, Contact, Opportunity, AccountActivity, User as UserType } from "@shared/schema";

interface Lead {
  id: number;
  leadId: string;
  leadName: string;
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  status: string;
  value: number;
  source: string;
  assignedTo: number;
  currentStageId: number;
  stageSetAt: string;
  createdAt: string;
}

interface AccountOwner {
  owner: UserType | null;
  ownershipHistory: {
    id: number;
    accountId: number;
    ownerId: number;
    assignedAt: string;
    removedAt: string | null;
    assignedBy: number;
    removedBy: number | null;
    reason: string | null;
    notes: string | null;
    createdAt: string;
  } | null;
}

interface AccountDetailViewProps {
  account: Account;
  contacts: Contact[];
  leads: Lead[];
  activities: AccountActivity[];
  onEdit: (account: Account) => void;
  onAddContact: () => void;
}

export function AccountDetailView({ 
  account,
  contacts,
  leads,
  activities,
  onEdit, 
  onAddContact
}: AccountDetailViewProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [showCreateContact, setShowCreateContact] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showViewEditContact, setShowViewEditContact] = useState(false);
  const [showContactAction, setShowContactAction] = useState(false);
  const [contactAction, setContactAction] = useState<"delete" | "deassociate" | null>(null);
  const [showAccountOwnerDialog, setShowAccountOwnerDialog] = useState(false);

  // Handle lead navigation
  const handleLeadClick = (leadId: number) => {
    navigate(`/leads/${leadId}`);
  };

  // Fetch current account owner information
  const { data: currentOwner } = useQuery<AccountOwner>({
    queryKey: [`/api/accounts/${account.id}/current-owner`],
  });

  // Fetch users for assigned by information
  const { data: users = [] } = useQuery<UserType[]>({
    queryKey: ['/api/users'],
  });

  const getAccountTypeColor = (type: string) => {
    const colors = {
      customer: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      prospect: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      partner: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      competitor: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      reseller: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      vendor: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[type as keyof typeof colors] || colors.prospect;
  };

  const getStageColor = (stage: string) => {
    const colors = {
      prospecting: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      engaged: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      proposal: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      negotiation: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      dormant: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      churned: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[stage as keyof typeof colors] || colors.prospecting;
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return "-";
    // Show plain numbers without currency symbol per currency sanctity rule
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return "-";
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="w-full max-w-full">
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <Building className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {account.accountName}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={getAccountTypeColor(account.accountType)}>
                  {account.accountType}
                </Badge>
                <Badge className={getStageColor(account.accountStage)}>
                  {account.accountStage}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => onEdit(account)}
              className="flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit Account
            </Button>
            <Button 
              onClick={() => setShowAccountOwnerDialog(true)}
              variant="outline"
              className="flex items-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              Manage Owner
            </Button>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
            <TabsTrigger value="opportunities">Leads</TabsTrigger>
            <TabsTrigger value="activities">Activities</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="w-5 h-5" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Website:</span>
                      <span className="text-sm font-medium">
                        {account.website ? (
                          <a 
                            href={account.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {account.website}
                          </a>
                        ) : "-"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Phone:</span>
                      <span className="text-sm font-medium">{account.headOfficePhone || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Email:</span>
                      <span className="text-sm font-medium">{account.corporateEmail || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Location:</span>
                      <span className="text-sm font-medium">
                        {[account.city, account.region, account.country].filter(Boolean).join(", ") || "-"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Financial Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Financial Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Annual Revenue:</span>
                      <span className="text-sm font-medium">{formatCurrency(account.annualRevenue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Company Size:</span>
                      <span className="text-sm font-medium">{account.companySize || "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Industry:</span>
                      <span className="text-sm font-medium">{account.industry || "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Currency:</span>
                      <span className="text-sm font-medium">{account.currency || "USD"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Description - Remove since this field doesn't exist in the current schema */}

            {/* Account Ownership & Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Account Owner Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Account Owner
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentOwner?.owner ? (
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Owner:</span>
                        <span className="text-sm font-medium">
                          {currentOwner.owner.firstName && currentOwner.owner.lastName 
                            ? `${currentOwner.owner.firstName} ${currentOwner.owner.lastName}` 
                            : currentOwner.owner.username}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Email:</span>
                        <span className="text-sm font-medium">{currentOwner.owner.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Role:</span>
                        <span className="text-sm font-medium">
                          {currentOwner.owner.role.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Assigned:</span>
                        <span className="text-sm font-medium">{formatDate(account.ownerAssignedAt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Assigned By:</span>
                        <span className="text-sm font-medium">
                          {users.find(u => u.id === account.ownerAssignedBy)?.username || "-"}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">No owner assigned</div>
                  )}
                </CardContent>
              </Card>

              {/* Metadata */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Account Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Created:</span>
                    <span className="text-sm font-medium">{formatDate(account.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Last Modified:</span>
                    <span className="text-sm font-medium">{formatDate(account.updatedAt)}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="contacts" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Contacts</h3>
                <p className="text-sm text-muted-foreground">
                  {contacts?.length || 0} contacts
                </p>
              </div>
              <Button onClick={() => setShowCreateContact(true)} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Contact
              </Button>
            </div>

            {contacts && contacts.length > 0 ? (
              <div className="space-y-4">
                {contacts.map((contact) => (
                  <ContactCard 
                    key={contact.id} 
                    contact={contact}
                    accountName={account.accountName}
                    onView={(contact) => {
                      setSelectedContact(contact);
                      setShowViewEditContact(true);
                    }}
                    onEdit={(contact) => {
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
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No contacts found for this account
              </div>
            )}
          </TabsContent>

          <TabsContent value="opportunities" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Leads</h3>
                <p className="text-sm text-muted-foreground">
                  {leads?.length || 0} leads
                </p>
              </div>
              <Button onClick={() => navigate('/leads/add')} className="flex items-center gap-2">
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Lead
              </Button>
            </div>

            {leads && leads.length > 0 ? (
              <div className="space-y-4">
                {leads.map((lead) => (
                  <Card key={lead.id} className="cursor-pointer hover:shadow-md transition-shadow duration-200" onClick={() => handleLeadClick(lead.id)}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold text-gray-900 dark:text-white">
                              {lead.leadName || lead.name}
                            </h4>
                            <Badge variant="outline" className="text-xs">
                              {lead.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            {lead.email && (
                              <div className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {lead.email}
                              </div>
                            )}
                            {lead.phone && (
                              <div className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {lead.phone}
                              </div>
                            )}
                            {lead.position && (
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {lead.position}
                              </div>
                            )}
                          </div>
                        </div>
                        {lead.value && lead.value > 0 && (
                          <div className="text-right">
                            <p className="text-sm font-semibold text-green-600">
                              {lead.value.toLocaleString()}
                            </p>
                            <p className="text-xs text-muted-foreground">Lead Value</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No leads found for this account
              </div>
            )}
          </TabsContent>

          <TabsContent value="activities" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Activities</h3>
                <p className="text-sm text-muted-foreground">
                  {activities?.length || 0} activities
                </p>
              </div>
            </div>

            {activities && activities.length > 0 ? (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <Card key={activity.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                            <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {activity.activityType}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(activity.createdAt)}
                            </p>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {activity.subject}
                          </p>
                          {activity.description && (
                            <p className="text-xs text-muted-foreground mt-2">
                              {activity.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No activities found for this account
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
      
      <CreateContactDialog
        open={showCreateContact}
        onOpenChange={setShowCreateContact}
        accountId={account.id}
      />
      
      <ViewEditContactDialog
        open={showViewEditContact}
        onOpenChange={setShowViewEditContact}
        contact={selectedContact}
        accountId={account.id}
      />
      
      <ContactActionDialog
        open={showContactAction}
        onOpenChange={setShowContactAction}
        contact={selectedContact}
        action={contactAction}
        accountId={account.id}
      />
      
      <AccountOwnerDialog
        accountId={account.id}
        accountName={account.accountName}
        isOpen={showAccountOwnerDialog}
        onClose={() => setShowAccountOwnerDialog(false)}
      />
    </div>
  );
}