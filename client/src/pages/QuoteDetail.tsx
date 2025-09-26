import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  ArrowLeft, 
  Edit, 
  Copy, 
  Send, 
  Download, 
  MoreHorizontal,
  Calendar,
  User,
  Mail,
  Phone,
  MapPin,
  Package,
  FileText,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { ApprovalStatus } from "@/components/quotes/ApprovalStatus";

const statusColors: Record<string, string> = {
  "draft": "bg-gray-100 text-gray-800",
  "sent": "bg-blue-100 text-blue-800",
  "viewed": "bg-yellow-100 text-yellow-800",
  "accepted": "bg-green-100 text-green-800",
  "rejected": "bg-red-100 text-red-800",
  "expired": "bg-purple-100 text-purple-800",
  "revised": "bg-orange-100 text-orange-800",
};

const statusIcons: Record<string, any> = {
  "draft": FileText,
  "sent": Send,
  "viewed": Clock,
  "accepted": CheckCircle,
  "rejected": XCircle,
  "expired": AlertCircle,
  "revised": Edit,
};

export default function QuoteDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const quoteId = parseInt(id || '0');

  // Fetch complete quote data
  const { data: quote, isLoading } = useQuery({
    queryKey: ['/api/quotes', quoteId, 'complete'],
    queryFn: async () => {
      const response = await fetch(`/api/quotes/${quoteId}/complete`);
      if (!response.ok) throw new Error('Failed to fetch quote');
      return response.json();
    },
    enabled: !!quoteId,
  });

  // Mutations for quote actions
  const sendQuoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/quotes/${quoteId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentBy: 1 }) // In real app, get from auth context
      });
      if (!response.ok) throw new Error('Failed to send quote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      toast.success('Quote sent successfully');
    },
    onError: () => {
      toast.error('Failed to send quote');
    }
  });

  const duplicateQuoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/quotes/${quoteId}/duplicate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ createdBy: 1 }) // In real app, get from auth context
      });
      if (!response.ok) throw new Error('Failed to duplicate quote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotes'] });
      toast.success('Quote duplicated successfully');
    },
    onError: () => {
      toast.error('Failed to duplicate quote');
    }
  });

  if (isLoading) {
    return (
      <AppLayout title="Quote Detail">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <Clock className="h-8 w-8 animate-spin mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">Loading quote...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!quote) {
    return (
      <AppLayout title="Quote Not Found">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">Quote not found</p>
            <Button asChild className="mt-4">
              <Link to="/quotes">Back to Quotes</Link>
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const StatusIcon = statusIcons[quote.status] || FileText;

  return (
    <AppLayout title={`Quote ${quote.quoteNumber}`}>
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link to="/quotes">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Quotes
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center">
                {quote.quoteNumber}
                <StatusIcon className="ml-2 h-5 w-5" />
              </h1>
              <div className="flex items-center space-x-4 mt-1">
                <Badge className={statusColors[quote.status] || statusColors.draft}>
                  {quote.status?.charAt(0).toUpperCase() + quote.status?.slice(1) || 'Draft'}
                </Badge>
                {quote.leadId && (
                  <span className="text-sm text-muted-foreground">
                    Lead #{quote.leadId}
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <Button variant="outline" asChild>
              <Link to={`/quotes/${quote.id}/edit`}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem 
                  onClick={() => duplicateQuoteMutation.mutate()}
                  disabled={duplicateQuoteMutation.isPending}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Duplicate
                </DropdownMenuItem>
                {quote.status === 'draft' && (
                  <DropdownMenuItem 
                    onClick={() => sendQuoteMutation.mutate()}
                    disabled={sendQuoteMutation.isPending}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Send
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Download className="mr-2 h-4 w-4" />
                  Download PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="mr-2 h-5 w-5" />
                  Customer Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Name</label>
                    <p className="font-medium">{quote.customerName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="flex items-center">
                      <Mail className="mr-2 h-4 w-4" />
                      {quote.customerEmail}
                    </p>
                  </div>
                  {quote.customerPhone && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Phone</label>
                      <p className="flex items-center">
                        <Phone className="mr-2 h-4 w-4" />
                        {quote.customerPhone}
                      </p>
                    </div>
                  )}
                  {quote.customerAddress && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Address</label>
                      <p className="flex items-start">
                        <MapPin className="mr-2 h-4 w-4 mt-0.5" />
                        {quote.customerAddress}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Line Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="mr-2 h-5 w-5" />
                  Line Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product/Service</TableHead>
                        <TableHead className="text-center">Qty</TableHead>
                        <TableHead className="text-right">Unit Price</TableHead>
                        <TableHead className="text-right">Discount</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {quote.lineItems?.map((item: any, index: number) => {
                        const itemTotal = (item.quantity || 0) * (item.unitPrice || 0);
                        const discountAmount = itemTotal * ((item.discount || 0) / 100);
                        const finalTotal = itemTotal - discountAmount;
                        
                        return (
                          <TableRow key={index}>
                            <TableCell>
                              <div>
                                <div className="font-medium">
                                  {item.customProductName || item.productName || 'Product'}
                                </div>
                                {item.customProductDescription && (
                                  <div className="text-sm text-muted-foreground">
                                    {item.customProductDescription}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-center">{item.quantity}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                            <TableCell className="text-right">
                              {item.discount > 0 ? `${item.discount}%` : '-'}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(finalTotal)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Quote Adjustments */}
            {(quote.discounts?.length > 0 || quote.taxes?.length > 0 || quote.fees?.length > 0) && (
              <Card>
                <CardHeader>
                  <CardTitle>Quote Adjustments</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {quote.discounts?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Discounts</h4>
                      <div className="space-y-2">
                        {quote.discounts.map((discount: any, index: number) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-red-600">
                              {discount.name} ({discount.type === 'percentage' ? `${discount.value}%` : formatCurrency(discount.value)})
                            </span>
                            <span className="text-red-600">
                              -{discount.type === 'percentage' 
                                ? formatCurrency((quote.subtotal || 0) * (discount.value / 100))
                                : formatCurrency(discount.value)
                              }
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {quote.taxes?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Taxes</h4>
                      <div className="space-y-2">
                        {quote.taxes.map((tax: any, index: number) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-blue-600">{tax.name} ({tax.rate}%)</span>
                            <span className="text-blue-600">
                              +{formatCurrency((quote.subtotal || 0) * (tax.rate / 100))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {quote.fees?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Fees</h4>
                      <div className="space-y-2">
                        {quote.fees.map((fee: any, index: number) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-green-600">
                              {fee.name} ({fee.type === 'percentage' ? `${fee.value}%` : formatCurrency(fee.value)})
                            </span>
                            <span className="text-green-600">
                              +{fee.type === 'percentage' 
                                ? formatCurrency((quote.subtotal || 0) * (fee.value / 100))
                                : formatCurrency(fee.value)
                              }
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Terms and Notes */}
            {(quote.terms || quote.notes) && (
              <Card>
                <CardHeader>
                  <CardTitle>Additional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {quote.terms && (
                    <div>
                      <h4 className="font-medium mb-2">Terms & Conditions</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {quote.terms}
                      </p>
                    </div>
                  )}
                  {quote.notes && (
                    <div>
                      <h4 className="font-medium mb-2">Internal Notes</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {quote.notes}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quote Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="mr-2 h-5 w-5" />
                  Quote Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(quote.subtotal || 0)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span className="text-primary">{formatCurrency(quote.total || 0)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Quote Details */}
            <Card>
              <CardHeader>
                <CardTitle>Quote Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Created:</span>
                  <div className="flex items-center text-sm">
                    <Calendar className="mr-1 h-3 w-3" />
                    {quote.quoteDate ? new Date(quote.quoteDate).toLocaleDateString() : '-'}
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Valid Until:</span>
                  <div className="flex items-center text-sm">
                    <Calendar className="mr-1 h-3 w-3" />
                    {quote.validUntil ? new Date(quote.validUntil).toLocaleDateString() : '-'}
                  </div>
                </div>

                {quote.sentAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Sent:</span>
                    <div className="flex items-center text-sm">
                      <Send className="mr-1 h-3 w-3" />
                      {new Date(quote.sentAt).toLocaleDateString()}
                    </div>
                  </div>
                )}

                {quote.viewedAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Viewed:</span>
                    <div className="flex items-center text-sm">
                      <Clock className="mr-1 h-3 w-3" />
                      {new Date(quote.viewedAt).toLocaleDateString()}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Discount Approval Status */}
            <ApprovalStatus 
              quoteId={quoteId}
              currencySymbol={quote.lead?.account?.currency?.symbol || '$'}
            />

            {/* Activity Log */}
            {quote.activityLog && quote.activityLog.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {quote.activityLog.slice(0, 5).map((activity: any, index: number) => (
                      <div key={index} className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                        <div className="flex-1">
                          <p className="text-sm">{activity.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(activity.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}