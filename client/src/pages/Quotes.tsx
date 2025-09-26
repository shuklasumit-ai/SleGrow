import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  PlusCircle, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Copy, 
  Send, 
  MoreHorizontal,
  Download,
  TrendingUp,
  FileText,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

// Quote status colors
const statusColors: Record<string, string> = {
  "draft": "bg-gray-100 text-gray-800",
  "sent": "bg-blue-100 text-blue-800",
  "viewed": "bg-yellow-100 text-yellow-800",
  "accepted": "bg-green-100 text-green-800",
  "rejected": "bg-red-100 text-red-800",
  "expired": "bg-purple-100 text-purple-800",
  "revised": "bg-orange-100 text-orange-800",
};

export default function Quotes() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const queryClient = useQueryClient();

  // Fetch quotes data
  const { 
    data: quotes = [], 
    isLoading: quotesLoading 
  } = useQuery({
    queryKey: ['/api/quotes'],
    select: (data) => Array.isArray(data) ? data : []
  });

  // Fetch quote statistics
  const { 
    data: statistics,
    isLoading: statsLoading 
  } = useQuery({
    queryKey: ['/api/quotes/statistics']
  });

  // Mutations for quote actions
  const sendQuoteMutation = useMutation({
    mutationFn: async ({ quoteId, sentBy }: { quoteId: number; sentBy: number }) => {
      const response = await fetch(`/api/quotes/${quoteId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentBy })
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
    mutationFn: async ({ quoteId, createdBy }: { quoteId: number; createdBy: number }) => {
      const response = await fetch(`/api/quotes/${quoteId}/duplicate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ createdBy })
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

  // Filter quotes based on search and status
  const filteredQuotes = quotes.filter(quote => {
    const matchesSearch = !search || (
      quote.quote_number?.toLowerCase().includes(search.toLowerCase()) ||
      quote.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      quote.customer_email?.toLowerCase().includes(search.toLowerCase())
    );
    
    const matchesStatus = statusFilter === "all" || quote.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleSendQuote = (quoteId: number) => {
    // In a real app, you'd get the current user ID from context/auth
    const currentUserId = 1;
    sendQuoteMutation.mutate({ quoteId, sentBy: currentUserId });
  };

  const handleDuplicateQuote = (quoteId: number) => {
    // In a real app, you'd get the current user ID from context/auth
    const currentUserId = 1;
    duplicateQuoteMutation.mutate({ quoteId, createdBy: currentUserId });
  };

  return (
    <AppLayout title="Quotes">
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h1 className="text-2xl font-bold">Quotes</h1>
            <p className="text-muted-foreground">
              Manage proposals and track sales opportunities
            </p>
          </div>
          
          <div>
            <Button asChild>
              <Link to="/quotes/new">
                <PlusCircle className="mr-2 h-4 w-4" />
                New Quote
              </Link>
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        {!statsLoading && statistics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="flex items-center p-6">
                <FileText className="h-8 w-8 text-muted-foreground" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Total Quotes</p>
                  <p className="text-2xl font-bold">{statistics.totalQuotes || 0}</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="flex items-center p-6">
                <DollarSign className="h-8 w-8 text-muted-foreground" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Total Value</p>
                  <p className="text-2xl font-bold">{formatCurrency(statistics.totalValue || 0)}</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="flex items-center p-6">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Accepted</p>
                  <p className="text-2xl font-bold">{statistics.acceptedQuotes || 0}</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="flex items-center p-6">
                <TrendingUp className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Conversion Rate</p>
                  <p className="text-2xl font-bold">{statistics.conversionRate || 0}%</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Quotes Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Recent Quotes</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Search and Filter Controls */}
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mb-4">
              <div className="relative flex-grow">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search quotes by number, customer, or email..." 
                  className="pl-8"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="viewed">Viewed</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                  <SelectItem value="revised">Revised</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {quotesLoading ? (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <Clock className="h-8 w-8 animate-spin mx-auto mb-2 text-muted-foreground" />
                  <p className="text-muted-foreground">Loading quotes...</p>
                </div>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Quote #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Lead</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredQuotes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          {search || statusFilter !== "all" ? "No quotes match your search criteria" : "No quotes found"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredQuotes.map((quote) => (
                        <TableRow key={quote.id}>
                          <TableCell className="font-medium">
                            {quote.quote_number || `Q-${quote.id}`}
                          </TableCell>
                          <TableCell>
                            {quote.created_at ? new Date(quote.created_at).toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{quote.customer_name || 'Unknown'}</div>
                              <div className="text-sm text-muted-foreground">{quote.customer_email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {quote.lead_id ? `Lead #${quote.lead_id}` : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(quote.subtotal || 0)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(quote.grand_total || 0)}
                          </TableCell>
                          <TableCell>
                            <Badge className={statusColors[quote.status] || statusColors.draft}>
                              {quote.status?.charAt(0).toUpperCase() + quote.status?.slice(1) || 'Draft'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem asChild>
                                  <Link to={`/quotes/${quote.id}`}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link to={`/quotes/${quote.id}/edit`}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => handleDuplicateQuote(quote.id)}
                                  disabled={duplicateQuoteMutation.isPending}
                                >
                                  <Copy className="mr-2 h-4 w-4" />
                                  Duplicate
                                </DropdownMenuItem>
                                {quote.status === 'draft' && (
                                  <DropdownMenuItem 
                                    onClick={() => handleSendQuote(quote.id)}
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
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
