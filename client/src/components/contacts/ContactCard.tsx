import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { User, Mail, Phone, Trash2, UserMinus, MoreVertical, Building2, Link } from "lucide-react";
import type { Contact } from "@shared/schema";

interface ContactCardProps {
  contact: Contact;
  onEdit: (contact: Contact) => void;
  onView: (contact: Contact) => void;
  onDelete?: (contact: Contact) => void;
  onDeAssociate?: (contact: Contact) => void;
  onAssociate?: (contact: Contact) => void;
  accountName?: string;
  showAccount?: boolean;
}

export function ContactCard({ contact, onEdit, onView, onDelete, onDeAssociate, onAssociate, accountName, showAccount = true }: ContactCardProps) {
  const getContactTypeColor = (type: string) => {
    const colors = {
      business: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      technical: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      financial: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      executive: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    };
    return colors[type as keyof typeof colors] || colors.business;
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4 flex-1">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <h3 
                  className="text-lg font-semibold cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  onClick={() => onView(contact)}
                >
                  {contact.firstName} {contact.lastName}
                </h3>
                {contact.isPrimary && (
                  <Badge variant="secondary">Primary</Badge>
                )}
                {contact.isDecisionMaker && (
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    Decision Maker
                  </Badge>
                )}
                {showAccount && contact.accountId && accountName && (
                  <Badge variant="outline" className="text-xs">
                    <Building2 className="h-3 w-3 mr-1" />
                    {accountName}
                  </Badge>
                )}
                {!showAccount && contact.accountId && accountName && (
                  <Badge variant="outline" className="text-xs">
                    <Building2 className="h-3 w-3 mr-1" />
                    {accountName}
                  </Badge>
                )}
                {showAccount && !contact.accountId && (
                  <Badge variant="outline" className="text-xs text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800">
                    <Building2 className="h-3 w-3 mr-1" />
                    No Association
                  </Badge>
                )}
              </div>
              
              {(contact.title || contact.department || contact.contactType) && (
                <p className="text-sm text-muted-foreground mb-2">
                  {[contact.title, contact.department, contact.contactType && `Type: ${contact.contactType}`].filter(Boolean).join(" • ")}
                </p>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {contact.email && (
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Mail className="h-4 w-4 mr-2 flex-shrink-0" />
                    <a href={`mailto:${contact.email}`} className="hover:text-foreground transition-colors truncate">
                      {contact.email}
                    </a>
                  </div>
                )}
                
                {contact.phone && (
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Phone className="h-4 w-4 mr-2 flex-shrink-0" />
                    <a href={`tel:${contact.phone}`} className="hover:text-foreground transition-colors">
                      {contact.phone}
                    </a>
                  </div>
                )}
              </div>
              
              {contact.preferredContactMethod && (
                <div className="text-sm text-muted-foreground mt-2">
                  <span className="font-medium">Preferred Contact:</span> {contact.preferredContactMethod}
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center ml-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!contact.accountId && onAssociate && (
                  <DropdownMenuItem onClick={() => onAssociate(contact)}>
                    <Link className="h-4 w-4 mr-2" />
                    Associate with Account
                  </DropdownMenuItem>
                )}
                {contact.accountId && onDeAssociate && (
                  <DropdownMenuItem onClick={() => onDeAssociate(contact)}>
                    <UserMinus className="h-4 w-4 mr-2" />
                    De-Associate
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem 
                    onClick={() => onDelete(contact)}
                    className="text-red-600 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Contact
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}