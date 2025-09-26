import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building, MapPin, Phone, Mail, Edit, Eye, MoreVertical, Trash2, AlertTriangle } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Account } from "@shared/schema";

interface AccountCardProps {
  account: Account;
  onEdit: (account: Account) => void;
  onView: (account: Account) => void;
  onDelete?: (account: Account) => void;
  isDeleting?: boolean;
}

export function AccountCard({ account, onEdit, onView, onDelete, isDeleting = false }: AccountCardProps) {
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

  const getTierColor = (tier: string) => {
    const colors = {
      A: "bg-gold-100 text-gold-800 dark:bg-gold-900 dark:text-gold-200",
      B: "bg-silver-100 text-silver-800 dark:bg-silver-900 dark:text-silver-200", 
      C: "bg-bronze-100 text-bronze-800 dark:bg-bronze-900 dark:text-bronze-200",
      Enterprise: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      Mid: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      SMB: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    };
    return colors[tier as keyof typeof colors] || "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  };

  const formatCurrency = (amount: number | null, currency: string = "USD") => {
    if (!amount) return "Not disclosed";
    
    if (currency) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount);
    } else {
      return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-3">
        {/* Row 1: Header with name, badges, and action menu */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="p-1.5 bg-blue-100 dark:bg-blue-900 rounded-md flex-shrink-0">
              <Building className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 
              className="font-semibold cursor-pointer hover:text-blue-600 transition-colors truncate text-sm"
              onClick={() => onView(account)}
            >
              {account.accountName}
            </h3>
            <div className="flex gap-1 flex-shrink-0">
              <Badge className={`text-xs px-1.5 py-0.5 ${getAccountTypeColor(account.accountType)}`}>
                {account.accountType}
              </Badge>
              {account.accountTier && (
                <Badge className={`text-xs px-1.5 py-0.5 ${getTierColor(account.accountTier)}`}>
                  {['A', 'B', 'C'].includes(account.accountTier) ? `Tier ${account.accountTier}` : account.accountTier}
                </Badge>
              )}
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0">
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onView(account)}>
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(account)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Account
              </DropdownMenuItem>
              {onDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem 
                      className="text-red-600 dark:text-red-400"
                      onSelect={(e) => e.preventDefault()}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Account
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="sm:max-w-md">
                    <AlertDialogHeader>
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <AlertTriangle className="h-6 w-6 text-red-600" />
                        </div>
                        <AlertDialogTitle className="text-red-900">
                          Delete Account?
                        </AlertDialogTitle>
                      </div>
                      <AlertDialogDescription className="space-y-3">
                        <p>
                          Are you sure you want to delete "{account.accountName}"? 
                          This action cannot be undone.
                        </p>
                        <div>
                          <p className="font-medium text-gray-900 mb-2">This action will permanently remove:</p>
                          <ul className="list-disc pl-5 space-y-1">
                            <li className="text-sm text-gray-700">All account information and history</li>
                            <li className="text-sm text-gray-700">Associated contacts and relationships</li>
                            <li className="text-sm text-gray-700">Related opportunities and deals</li>
                            <li className="text-sm text-gray-700">Activity logs and communications</li>
                            <li className="text-sm text-gray-700">Financial data and revenue tracking</li>
                          </ul>
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={isDeleting}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => onDelete(account)}
                        disabled={isDeleting}
                        className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                      >
                        {isDeleting ? "Deleting..." : "Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Row 2: Industry and Location */}
        <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
          <div className="flex items-center gap-4 truncate">
            {account.industry && (
              <span className="truncate">{account.industry}</span>
            )}
            {account.city && account.country && (
              <span className="truncate flex items-center gap-1">
                <MapPin className="h-3 w-3 flex-shrink-0" />
                {account.city}, {account.country}
              </span>
            )}
          </div>
          {account.accountStage && (
            <Badge variant="outline" className="text-xs px-1.5 py-0.5">
              {account.accountStage}
            </Badge>
          )}
        </div>

        {/* Row 3: Key metrics and contact info */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <span className="text-gray-500">Revenue:</span>
              <span className="font-medium truncate">
                {formatCurrency(account.annualRevenue, account.currencyId ? "USD" : undefined)}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Mail className="h-3 w-3 text-gray-400 flex-shrink-0" />
              <span className="truncate">{account.corporateEmail || "Not provided"}</span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <span className="text-gray-500">Size:</span>
              <span className="truncate">{account.companySize || "Not specified"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
              <span className="truncate">{account.headOfficePhone || "Not provided"}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}