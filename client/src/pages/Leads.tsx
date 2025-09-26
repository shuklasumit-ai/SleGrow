import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { LeadCard } from "@/components/leads/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  PlusCircle, 
  Search, 
  Filter, 
  ListFilter, 
  Grid, 
  List as ListIcon,
  Table as TableIcon,
  Loader2,
  FilterX,
  AlertCircle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { ImportDialog } from "@/components/common/ImportDialog";
import { LeadKanbanView } from "@/components/leads/LeadKanbanView";
import { LeadTableView } from "@/components/leads/LeadTableView";

// Database Lead type
export interface Lead {
  id: number;
  leadId?: string; // Custom lead ID
  leadName?: string; // Lead name (different from contact name)
  name: string; // Contact name
  company?: string;
  companyId?: number; // Account/Company ID for currency lookup
  position?: string;
  email: string;
  phone?: string;
  currentStageId?: number;
  currentStage?: {
    id: number;
    name: string;
    code: string;
    color: string;
    isEndStage: boolean;
  };
  value?: number;
  source?: string;
  referrer?: string;
  formData?: any;
  lastContact?: string;
  nextFollowUp?: string;
  createdAt: string;
  // Lead progression fields
  currentPhase?: string | null;
  progressionScore?: number | null;
  progressionStarted?: boolean; // Independent progression status flag
}

interface LeadStage {
  id: number;
  name: string;
  code: string;
  description: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
  isBeginStage: boolean;
  isEndStage: boolean;
}

// Lead stages will be fetched dynamically from the database

const sourceFilters = [
  { value: 'manual', label: 'Manual Entry' },
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'email_campaign', label: 'Email Campaign' },
  { value: 'trade_show', label: 'Trade Show' },
  { value: 'cold_call', label: 'Cold Call' },
  { value: 'lead_form', label: 'Lead Form' }
];

// Lead stages will be fetched from the database

const viewModes = [
  { value: 'grid', label: 'Grid View', icon: Grid },
  { value: 'table', label: 'Table View', icon: TableIcon },
  { value: 'kanban', label: 'Kanban Board', icon: ListIcon },
];

export default function Leads() {
  const navigate = useNavigate();
  const location = useLocation();
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'kanban'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState<string[]>([]);
  const [sourceFilter, setSourceFilter] = useState<string[]>([]);
  const [showImportDialog, setShowImportDialog] = useState(false);
  
  // Advanced Find Results state
  const [advancedFindResults, setAdvancedFindResults] = useState<Lead[] | null>(null);
  const [advancedFindInfo, setAdvancedFindInfo] = useState<any>(null);

  // Fetch leads from database
  const { data: leads = [], isLoading, error } = useQuery<Lead[]>({
    queryKey: ["/api/leads/with-progression"],
    queryFn: async () => {
      const response = await fetch("/api/leads/with-progression");
      if (!response.ok) {
        throw new Error("Failed to fetch leads");
      }
      return response.json();
    },
  });

  // Fetch lead stages from database
  const { data: leadStages = [] } = useQuery<LeadStage[]>({
    queryKey: ["/api/lead-stages"],
    queryFn: async () => {
      const response = await fetch("/api/lead-stages");
      if (!response.ok) {
        throw new Error("Failed to fetch lead stages");
      }
      return response.json();
    },
  });

  // Check for advanced find results on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    if (urlParams.get('advanced-find') === 'true') {
      const storedResults = sessionStorage.getItem('advancedFindResults');
      if (storedResults) {
        try {
          const parsedResults = JSON.parse(storedResults);
          // Check if results are still fresh (within 5 minutes)
          if (Date.now() - parsedResults.timestamp < 5 * 60 * 1000) {
            setAdvancedFindResults(parsedResults.results);
            setAdvancedFindInfo({
              entityType: parsedResults.entityType,
              totalResults: parsedResults.totalResults,
              groups: parsedResults.groups
            });
            // Clear URL parameter by navigating to clean URL
            window.history.replaceState({}, document.title, '/leads');
          } else {
            sessionStorage.removeItem('advancedFindResults');
          }
        } catch (error) {
          console.error('Error parsing advanced find results:', error);
          sessionStorage.removeItem('advancedFindResults');
        }
      }
    }
  }, [location]);

  // Clear advanced find results
  const clearAdvancedFindResults = () => {
    setAdvancedFindResults(null);
    setAdvancedFindInfo(null);
    sessionStorage.removeItem('advancedFindResults');
  };

  // Determine which leads to display (advanced find results or filtered leads)
  const leadsToDisplay = advancedFindResults !== null ? advancedFindResults : leads;

  // Filter leads based on search and filters
  const filteredLeads = leadsToDisplay.filter(lead => {
    // Search filter
    if (searchTerm && !lead.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !lead.company?.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !lead.email.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }

    // Stage filter
    if (stageFilter.length > 0 && lead.currentStage) {
      if (!stageFilter.includes(lead.currentStage.name)) {
        return false;
      }
    }

    // Source filter
    if (sourceFilter.length > 0 && !sourceFilter.includes(lead.source || 'manual')) {
      return false;
    }

    return true;
  });

  const handleStageFilterChange = (stageName: string, checked: boolean) => {
    if (checked) {
      setStageFilter(prev => [...prev, stageName]);
    } else {
      setStageFilter(prev => prev.filter(s => s !== stageName));
    }
  };

  const handleSourceFilterChange = (source: string, checked: boolean) => {
    if (checked) {
      setSourceFilter(prev => [...prev, source]);
    } else {
      setSourceFilter(prev => prev.filter(s => s !== source));
    }
  };

  const clearAllFilters = () => {
    setStageFilter([]);
    setSourceFilter([]);
    setSearchTerm('');
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2 text-muted-foreground">Loading leads...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-64 text-destructive">
          <p>Error loading leads. Please try again.</p>
        </div>
      );
    }



    if (filteredLeads.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <p className="text-xl font-semibold text-muted-foreground mb-2">No leads found</p>
          <p className="text-muted-foreground mb-4">
            {leads.length === 0 
              ? "Get started by creating your first lead"
              : "Try adjusting your search or filters"}
          </p>
          {leads.length === 0 && (
            <Button onClick={() => navigate('/leads/add')}>
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Your First Lead
            </Button>
          )}
        </div>
      );
    }

    switch (viewMode) {
      case 'table':
        return (
          <LeadTableView 
            leads={filteredLeads.map(lead => ({
              ...lead,
              id: lead.id.toString(),
              status: (lead.status || 'new') as any,
            }))}
          />
        );
      case 'kanban':
        return (
          <LeadKanbanView 
            leads={filteredLeads.map(lead => ({
              ...lead,
              id: lead.id.toString(),
              status: (lead.status || 'new') as any,
            }))}
            stages={leadStages}
          />
        );
      default:
        return (
          <div className="grid gap-6 grid-cols-1">
            {filteredLeads.map(lead => (
              <LeadCard 
                key={lead.id}
                lead={{
                  ...lead,
                  id: lead.id.toString(),
                  status: 'active' as any,
                  company: lead.company || '',
                  position: lead.position || '',
                  phone: lead.phone || '',
                  value: lead.value || 0,
                }}
              />
            ))}
          </div>
        );
    }
  };

  return (
    <AppLayout title="Leads">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Leads</h1>
            <p className="text-muted-foreground">
              Manage and track your sales leads
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => setShowImportDialog(true)}>
              Import
            </Button>
            <Button onClick={() => navigate('/leads/add')}>
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Lead
            </Button>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:space-x-4 lg:space-y-0">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search leads..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Stage
                  {stageFilter.length > 0 && (
                    <span className="ml-2 bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs">
                      {stageFilter.length}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Filter by Stage</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {leadStages.map((stage) => (
                  <DropdownMenuCheckboxItem
                    key={stage.id}
                    checked={stageFilter.includes(stage.name)}
                    onCheckedChange={(checked) => handleStageFilterChange(stage.name, checked)}
                  >
                    {stage.name}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Source Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <ListFilter className="h-4 w-4 mr-2" />
                  Source
                  {sourceFilter.length > 0 && (
                    <span className="ml-2 bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs">
                      {sourceFilter.length}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Filter by Source</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {sourceFilters.map((source) => (
                  <DropdownMenuCheckboxItem
                    key={source.value}
                    checked={sourceFilter.includes(source.value)}
                    onCheckedChange={(checked) => handleSourceFilterChange(source.value, checked)}
                  >
                    {source.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* View Mode Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {viewMode === 'grid' && <Grid className="h-4 w-4 mr-2" />}
                  {viewMode === 'table' && <TableIcon className="h-4 w-4 mr-2" />}
                  {viewMode === 'kanban' && <ListIcon className="h-4 w-4 mr-2" />}
                  View
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>View Mode</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {viewModes.map((mode) => (
                  <DropdownMenuCheckboxItem
                    key={mode.value}
                    checked={viewMode === mode.value}
                    onCheckedChange={() => setViewMode(mode.value as any)}
                  >
                    <mode.icon className="h-4 w-4 mr-2" />
                    {mode.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Clear Filters */}
            {(stageFilter.length > 0 || sourceFilter.length > 0 || searchTerm) && (
              <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                Clear All
              </Button>
            )}
          </div>
        </div>

        {/* Advanced Find Results Alert */}
        {advancedFindInfo && (
          <Alert className="bg-blue-50 border-blue-200">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-blue-800">Advanced Search Results</AlertTitle>
            <AlertDescription className="text-blue-700">
              <div className="flex items-center justify-between">
                <div>
                  Showing <strong>{advancedFindInfo.totalResults}</strong> leads matching your advanced search criteria
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearAdvancedFindResults}
                  className="text-blue-600 border-blue-300 hover:bg-blue-100"
                >
                  <FilterX className="h-4 w-4 mr-1" />
                  Clear Search
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Results Summary */}
        <div className="text-sm text-muted-foreground">
          Showing {filteredLeads.length} of {advancedFindResults !== null ? advancedFindResults.length : leads.length} leads
          {advancedFindInfo && (
            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
              Advanced Search Active
            </span>
          )}
        </div>

        {/* Content */}
        {renderContent()}

        {/* Dialogs */}
        <ImportDialog
          open={showImportDialog}
          onOpenChange={setShowImportDialog}
          title="Import Leads"
          description="Import leads from a CSV file"
          onImport={() => {
            // Handle import logic here
            setShowImportDialog(false);
          }}
        />
      </div>
    </AppLayout>
  );
}