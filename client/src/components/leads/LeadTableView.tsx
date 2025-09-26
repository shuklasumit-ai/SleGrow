import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Lead } from "./LeadCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Download,
  ArrowUpDown,
  Filter,
  Mail,
  Copy,
  Play,
  Target,
  TrendingUp
} from "lucide-react";
import { LeadActions } from "./LeadActions";
import { useToast } from "@/hooks/use-toast";
import { formatLeadCurrency } from "@/lib/utils";
import { StartProgressionDialog } from "./StartProgressionDialog";

interface LeadTableViewProps {
  leads: Lead[];
  onStageChange?: (id: string, stageId: number) => void;
}

type SortField = 'name' | 'company' | 'currentStage' | 'value' | 'lastContact';
type SortOrder = 'asc' | 'desc';

// Helper function to get stage styling based on color
const getStageStyle = (color?: string) => {
  if (!color) return "bg-gray-100 text-gray-800";
  
  // Convert hex color to appropriate background and text classes
  const colorMap: Record<string, string> = {
    '#10b981': 'bg-green-100 text-green-800', // green
    '#3b82f6': 'bg-blue-100 text-blue-800',   // blue  
    '#f59e0b': 'bg-yellow-100 text-yellow-800', // yellow/orange
    '#ef4444': 'bg-red-100 text-red-800',     // red
    '#8b5cf6': 'bg-purple-100 text-purple-800', // purple
    '#6b7280': 'bg-gray-100 text-gray-800',   // gray
  };
  
  return colorMap[color] || 'bg-gray-100 text-gray-800';
};

export function LeadTableView({ leads, onStageChange }: LeadTableViewProps) {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [startProgressionLeadId, setStartProgressionLeadId] = useState<string | null>(null);
  const { toast } = useToast();

  // Fetch account currencies for proper currency display
  const accountIds = Array.from(new Set(leads.map(lead => lead.companyId).filter(Boolean)));
  const { data: accountCurrencies = {} } = useQuery({
    queryKey: ['/api/accounts/currencies', accountIds],
    queryFn: async () => {
      if (accountIds.length === 0) return {};
      
      const promises = accountIds.map(async (accountId) => {
        const response = await fetch(`/api/accounts/${accountId}`);
        if (!response.ok) return null;
        const account = await response.json();
        return { [accountId]: account.currency };
      });
      
      const results = await Promise.all(promises);
      return results.reduce((acc, curr) => ({ ...acc, ...(curr || {}) }), {} as Record<number, string>);
    },
    enabled: accountIds.length > 0,
  });

  // Sorting functionality
  const sortedLeads = [...leads].sort((a, b) => {
    let aValue: any;
    let bValue: any;
    
    if (sortField === 'currentStage') {
      aValue = a.currentStage?.name || '';
      bValue = b.currentStage?.name || '';
    } else if (sortField === 'value') {
      aValue = a.value || 0;
      bValue = b.value || 0;
    } else if (sortField === 'lastContact') {
      aValue = a.lastContact ? new Date(a.lastContact) : new Date(0);
      bValue = b.lastContact ? new Date(b.lastContact) : new Date(0);
    } else {
      aValue = a[sortField as keyof Lead];
      bValue = b[sortField as keyof Lead];
    }
    
    if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = bValue?.toLowerCase();
    }
    
    if (sortOrder === 'asc') {
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    } else {
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    }
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedLeads(leads.map(lead => lead.id));
    } else {
      setSelectedLeads([]);
    }
  };

  const handleSelectLead = (leadId: string, checked: boolean) => {
    if (checked) {
      setSelectedLeads([...selectedLeads, leadId]);
    } else {
      setSelectedLeads(selectedLeads.filter(id => id !== leadId));
    }
  };

  // Currency formatter that respects currency sanctity rule
  const formatCurrencyForLead = (lead: Lead) => {
    if (!lead.value) return "-";
    
    // Get currency from associated account
    const accountCurrency = lead.companyId && accountCurrencies ? accountCurrencies[lead.companyId] : undefined;
    
    // Use formatLeadCurrency utility with account's currency
    return formatLeadCurrency(lead.value, accountCurrency);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const SortableHeader = ({ field, children, width }: { field: SortField; children: React.ReactNode; width: string }) => (
    <TableHead className={`cursor-pointer hover:bg-gray-50 ${width}`} onClick={() => handleSort(field)}>
      <div className="flex items-center space-x-1">
        <span>{children}</span>
        <ArrowUpDown className="h-3 w-3 text-gray-400" />
      </div>
    </TableHead>
  );

  // Text truncation utility
  const truncateText = (text: string, maxLength: number = 50) => {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  // Copy to clipboard function
  const copyToClipboard = async (text: string, type: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        description: `${type === 'email' ? 'Email' : 'Phone'} copied to clipboard!`,
      });
    } catch (error) {
      toast({
        description: `Failed to copy ${type}`,
        variant: "destructive",
      });
    }
  };

  // Copyable cell component
  const CopyableCell = ({ 
    text, 
    type, 
    maxLength,
    className = "" 
  }: { 
    text: string; 
    type: 'email' | 'phone'; 
    maxLength: number;
    className?: string;
  }) => {
    const [isHovered, setIsHovered] = useState(false);
    
    return (
      <div 
        className={`relative group ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div 
          className="truncate pr-2 cursor-pointer"
          title={text}
        >
          {truncateText(text, maxLength)}
        </div>
        {isHovered && (
          <Button
            size="sm"
            variant="ghost"
            className="absolute right-0 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-white shadow-sm border"
            onClick={() => copyToClipboard(text, type)}
          >
            <Copy className="h-3 w-3" />
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Table Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {selectedLeads.length > 0 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-muted-foreground">
                {selectedLeads.length} selected
              </span>
              <Button variant="outline" size="sm">
                <Mail className="h-4 w-4 mr-1" />
                Bulk Email
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            </div>
          )}
        </div>
        <Button variant="outline" size="sm">
          <Filter className="h-4 w-4 mr-1" />
          Filters
        </Button>
      </div>

      {/* Table - Fixed Width with Horizontal Scroll */}
      <div className="border rounded-lg overflow-x-auto">
        <div className="min-w-[1400px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-12 sticky left-0 bg-gray-50 z-10 border-r">
                  <Checkbox 
                    checked={selectedLeads.length === leads.length && leads.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-36">Progression</TableHead>
                <SortableHeader field="name" width="w-40">Name</SortableHeader>
                <SortableHeader field="company" width="w-48">Company</SortableHeader>
                <TableHead className="w-40">Position</TableHead>
                <TableHead className="w-60">Email</TableHead>
                <TableHead className="w-36">Phone</TableHead>
                <SortableHeader field="currentStage" width="w-28">Stage</SortableHeader>
                <SortableHeader field="value" width="w-28">Value</SortableHeader>
                <SortableHeader field="lastContact" width="w-32">Last Contact</SortableHeader>
                <TableHead className="w-32">Next Follow-up</TableHead>
                <TableHead className="w-16">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedLeads.map((lead) => (
                <TableRow key={lead.id} className="hover:bg-gray-50">
                  <TableCell className="sticky left-0 bg-white hover:bg-gray-50 z-10 border-r">
                    <Checkbox 
                      checked={selectedLeads.includes(lead.id)}
                      onCheckedChange={(checked) => handleSelectLead(lead.id, checked as boolean)}
                    />
                  </TableCell>
                  <TableCell className="w-36">
                    {!lead.progressionStarted ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setStartProgressionLeadId(lead.id)}
                        className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800 transition-colors text-xs"
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Start
                      </Button>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {lead.currentPhase && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                            <Target className="h-3 w-3 mr-1" />
                            {lead.currentPhase}
                          </Badge>
                        )}
                        {lead.currentStage && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            {typeof lead.currentStage === 'string' ? lead.currentStage : (lead.currentStage as any)?.name}
                          </Badge>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium w-40">
                    <div 
                      className="truncate pr-2"
                      title={lead.name}
                    >
                      {truncateText(lead.name, 25)}
                    </div>
                  </TableCell>
                  <TableCell className="w-48">
                    <div 
                      className="truncate pr-2"
                      title={lead.company || ''}
                    >
                      {truncateText(lead.company || '', 30)}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground w-40">
                    <div 
                      className="truncate pr-2"
                      title={lead.position || ''}
                    >
                      {truncateText(lead.position || '', 25)}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm w-60">
                    <CopyableCell 
                      text={lead.email || ''} 
                      type="email" 
                      maxLength={40}
                    />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground w-36">
                    <CopyableCell 
                      text={lead.phone || ''} 
                      type="phone" 
                      maxLength={20}
                    />
                  </TableCell>
                  <TableCell className="w-28">
                    {lead.currentStage && (
                      <Badge 
                        variant="secondary" 
                        className={getStageStyle(lead.currentStage.color)}
                      >
                        {lead.currentStage.name}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-medium w-28 text-right">
                    {formatCurrencyForLead(lead)}
                  </TableCell>
                  <TableCell className="text-muted-foreground w-32">
                    {formatDate(lead.lastContact)}
                  </TableCell>
                  <TableCell className="text-muted-foreground w-32">
                    {formatDate(lead.nextFollowUp)}
                  </TableCell>
                  <TableCell className="w-16">
                    <LeadActions lead={lead} triggerVariant="icon" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Table Footer */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          Showing {sortedLeads.length} of {leads.length} leads
        </div>
        <div>
          Total Value: {formatLeadCurrency(leads.reduce((sum, lead) => sum + (lead.value || 0), 0))}
        </div>
      </div>

      {/* Start Progression Dialog */}
      {startProgressionLeadId && (
        <StartProgressionDialog
          open={!!startProgressionLeadId}
          onOpenChange={(open) => !open && setStartProgressionLeadId(null)}
          leadId={startProgressionLeadId}
          leadName={leads.find(l => l.id === startProgressionLeadId)?.name || 'Unknown Lead'}
        />
      )}
    </div>
  );
}