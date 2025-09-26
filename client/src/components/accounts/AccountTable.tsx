import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Eye, Edit, MoreVertical, Building, Trash2, AlertTriangle } from "lucide-react";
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

interface AccountTableProps {
  accounts: Account[];
  onEdit: (account: Account) => void;
  onView: (account: Account) => void;
  onDelete?: (account: Account) => void;
  isDeleting?: boolean;
}

export function AccountTable({ accounts, onEdit, onView, onDelete, isDeleting = false }: AccountTableProps) {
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

  const formatCurrency = (amount: number | null, currency: string | null = "USD") => {
    if (!amount) return "-";
    // CURRENCY SANCTITY: Ensure valid currency code or fallback to USD
    const validCurrency = currency && currency.length === 3 ? currency : "USD";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: validCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-0">Account</TableHead>
            <TableHead className="w-20 sm:w-24">Type</TableHead>
            <TableHead className="w-20 sm:w-24">Stage</TableHead>
            <TableHead className="hidden sm:table-cell">Industry</TableHead>
            <TableHead className="hidden md:table-cell">Location</TableHead>
            <TableHead className="w-16 text-center">Contacts</TableHead>
            <TableHead className="w-16 text-center">Opps</TableHead>
            <TableHead className="w-24 text-right">Annual Revenue</TableHead>
            <TableHead className="w-16 text-center">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => (
            <TableRow key={account.id} className="hover:bg-muted/50">
              <TableCell>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <Building className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <div 
                      className="font-medium cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => onView(account)}
                    >
                      {account.accountName}
                    </div>
                    {account.website && (
                      <div className="text-sm text-muted-foreground">
                        {account.website}
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>
              
              <TableCell>
                <Badge className={getAccountTypeColor(account.accountType)}>
                  {account.accountType}
                </Badge>
              </TableCell>
              
              <TableCell>
                <Badge className={getStageColor(account.accountStage || 'prospecting')}>
                  {account.accountStage || 'prospecting'}
                </Badge>
              </TableCell>
              
              <TableCell className="text-sm hidden sm:table-cell">
                {account.industry || "-"}
              </TableCell>
              
              <TableCell className="text-sm hidden md:table-cell">
                {account.city && account.country 
                  ? `${account.city}, ${account.country}`
                  : account.country || "-"
                }
              </TableCell>
              
              <TableCell className="text-center text-sm">
                <span className="font-medium">
                  {account.numberOfContacts || 0}
                </span>
              </TableCell>
              
              <TableCell className="text-center text-sm">
                <span className="font-medium">
                  {account.numberOfOpenOpportunities || 0}
                </span>
              </TableCell>
              
              <TableCell className="text-right font-medium text-sm">
                {formatCurrency(account.annualRevenue, account.currency)}
              </TableCell>
              
              <TableCell>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onView(account)}
                    className="h-8 w-8"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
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
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
    </Table>
  );
}