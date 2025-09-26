import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, FileText, Filter, Search, Users, Eye, Settings, RefreshCw, DollarSign, Calendar } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

interface LeadData {
  id: number;
  lead_id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: string;
  value: number;
  source: string;
  created_at: string;
  assigned_to: number;
  assigned_rep_name: string;
  company_name: string;
  industry_id: number;
  industry_name: string;
  currency_code: string;
  currency_symbol: string;
  custom_fields: Record<string, any>;
}

interface CustomField {
  id: number;
  name: string;
  label: string;
  field_type: string;
  field_group_id: number;
  field_group_name: string;
}

interface Industry {
  id: number;
  name: string;
  code: string;
}

// Standard lead columns
const STANDARD_COLUMNS = [
  { key: 'lead_id', label: 'Lead ID', type: 'text', always_visible: true },
  { key: 'name', label: 'Lead Name', type: 'text', default_visible: true },
  { key: 'company', label: 'Company', type: 'text', default_visible: true },
  { key: 'email', label: 'Email', type: 'text', default_visible: true },
  { key: 'phone', label: 'Phone', type: 'text', default_visible: true },
  { key: 'status', label: 'Status', type: 'badge', default_visible: true },
  { key: 'value', label: 'Value', type: 'currency', default_visible: true },
  { key: 'source', label: 'Source', type: 'text', default_visible: true },
  { key: 'assigned_rep_name', label: 'Assigned Rep', type: 'text', default_visible: false },
  { key: 'industry_name', label: 'Industry', type: 'text', default_visible: false },
  { key: 'created_at', label: 'Created Date', type: 'date', default_visible: true }
];

// Pre-defined date ranges
const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'last_quarter', label: 'Last Quarter' },
  { value: 'this_year', label: 'This Year' },
  { value: 'last_year', label: 'Last Year' },
  { value: 'custom', label: 'Custom Range' }
];

// Helper function to get date range
const getDateRange = (range: string) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  switch (range) {
    case 'today':
      return { start: today.toISOString().split('T')[0], end: today.toISOString().split('T')[0] };
    case 'yesterday':
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return { start: yesterday.toISOString().split('T')[0], end: yesterday.toISOString().split('T')[0] };
    case 'this_week':
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return { start: startOfWeek.toISOString().split('T')[0], end: endOfWeek.toISOString().split('T')[0] };
    case 'last_week':
      const lastWeekStart = new Date(today);
      lastWeekStart.setDate(today.getDate() - today.getDay() - 7);
      const lastWeekEnd = new Date(lastWeekStart);
      lastWeekEnd.setDate(lastWeekStart.getDate() + 6);
      return { start: lastWeekStart.toISOString().split('T')[0], end: lastWeekEnd.toISOString().split('T')[0] };
    case 'this_month':
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { start: startOfMonth.toISOString().split('T')[0], end: endOfMonth.toISOString().split('T')[0] };
    case 'last_month':
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: lastMonthStart.toISOString().split('T')[0], end: lastMonthEnd.toISOString().split('T')[0] };
    case 'this_quarter':
      const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      const quarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0);
      return { start: quarterStart.toISOString().split('T')[0], end: quarterEnd.toISOString().split('T')[0] };
    case 'last_quarter':
      const lastQuarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1);
      const lastQuarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 0);
      return { start: lastQuarterStart.toISOString().split('T')[0], end: lastQuarterEnd.toISOString().split('T')[0] };
    case 'this_year':
      const yearStart = new Date(now.getFullYear(), 0, 1);
      const yearEnd = new Date(now.getFullYear(), 11, 31);
      return { start: yearStart.toISOString().split('T')[0], end: yearEnd.toISOString().split('T')[0] };
    case 'last_year':
      const lastYearStart = new Date(now.getFullYear() - 1, 0, 1);
      const lastYearEnd = new Date(now.getFullYear() - 1, 11, 31);
      return { start: lastYearStart.toISOString().split('T')[0], end: lastYearEnd.toISOString().split('T')[0] };
    default:
      return { start: '', end: '' };
  }
};

export function LeadListReport() {
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('');
  const [dateRange, setDateRange] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('');
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    STANDARD_COLUMNS.filter(col => col.always_visible || col.default_visible).map(col => col.key)
  );
  const [availableCustomFields, setAvailableCustomFields] = useState<CustomField[]>([]);
  
  // Currency conversion state
  const [selectedCurrency, setSelectedCurrency] = useState<string>('USD');
  const [convertedValues, setConvertedValues] = useState<Record<number, number>>({});
  const [currencySymbol, setCurrencySymbol] = useState<string>('$');
  const [isConverting, setIsConverting] = useState(false);
  const [totalValueData, setTotalValueData] = useState<number>(0);

  // Fetch leads data
  const { data: reportResult, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/reports/execute', 23, filters, searchTerm, selectedIndustry, startDate, endDate, selectedSalesRep, selectedTeam],
    queryFn: async () => {
      const response = await fetch('/api/reports/23/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          filters: { 
            ...filters, 
            search: searchTerm,
            industry_id: selectedIndustry || undefined,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
            assigned_to: selectedSalesRep || undefined,
            team: selectedTeam || undefined
          }
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to execute Lead List report');
      }
      
      return response.json();
    }
  });

  // Fetch industries
  const { data: industries = [] } = useQuery({
    queryKey: ['/api/industries'],
    queryFn: async () => {
      const response = await fetch('/api/industries');
      if (!response.ok) throw new Error('Failed to fetch industries');
      return response.json();
    }
  });

  // Fetch active currencies
  const { data: currencies = [] } = useQuery({
    queryKey: ['/api/currencies/active'],
    queryFn: async () => {
      const response = await fetch('/api/currencies/active');
      if (!response.ok) throw new Error('Failed to fetch currencies');
      return response.json();
    }
  });

  // Fetch users (sales reps)
  const { data: users = [] } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await fetch('/api/users');
      if (!response.ok) throw new Error('Failed to fetch users');
      return response.json();
    }
  });

  // Fetch teams
  const { data: teams = [] } = useQuery({
    queryKey: ['/api/teams'],
    queryFn: async () => {
      const response = await fetch('/api/teams');
      if (!response.ok) throw new Error('Failed to fetch teams');
      return response.json();
    }
  });

  // Fetch custom fields for selected industry
  const { data: customFields = [] } = useQuery({
    queryKey: ['/api/custom-fields/leads', selectedIndustry],
    queryFn: async () => {
      if (!selectedIndustry) return [];
      
      const response = await fetch(`/api/custom-fields/leads?industry_id=${selectedIndustry}`);
      if (!response.ok) return [];
      
      return response.json();
    },
    enabled: !!selectedIndustry
  });

  const data: LeadData[] = reportResult?.data || [];

  // Handle pre-defined date range changes
  useEffect(() => {
    if (dateRange && dateRange !== 'custom') {
      const range = getDateRange(dateRange);
      setStartDate(range.start);
      setEndDate(range.end);
    }
  }, [dateRange]);

  // Handle industry change - add/remove custom field columns
  useEffect(() => {
    if (selectedIndustry && customFields.length > 0) {
      // Remove duplicate fields by name, keeping the first occurrence
      const uniqueFields = customFields.filter((field, index, self) => 
        index === self.findIndex(f => f.name === field.name)
      );
      
      const newCustomFieldKeys = uniqueFields.map(field => `custom_${field.name}`);
      setVisibleColumns(prev => {
        const standardCols = prev.filter(col => !col.startsWith('custom_'));
        return [...standardCols, ...newCustomFieldKeys.slice(0, 3)]; // Add first 3 custom fields by default
      });
      setAvailableCustomFields(uniqueFields);
    } else {
      // Remove custom field columns when no industry is selected
      setVisibleColumns(prev => prev.filter(col => !col.startsWith('custom_')));
      setAvailableCustomFields([]);
    }
  }, [selectedIndustry, customFields.length]); // Only depend on selectedIndustry and length

  // Calculate total on data or currency changes
  useEffect(() => {
    const calculateTotalValue = async () => {
      console.log('DEBUG: calculateTotalValue called');
      console.log('DEBUG: selectedCurrency =', selectedCurrency);
      console.log('DEBUG: convertedValues =', convertedValues);

      // If conversion is active, sum converted values with 2 decimals
      if (selectedCurrency && Object.keys(convertedValues).length > 0) {
        console.log('DEBUG: Using converted values');
        const total = data.reduce((sum, lead) => {
          const convertedValue = convertedValues[lead.id];
          console.log(`DEBUG: Lead ${lead.lead_id} - original: ${lead.value}, converted: ${convertedValue}`);
          return sum + (convertedValue !== undefined ? convertedValue : 0);
        }, 0);
        console.log('DEBUG: Total converted value =', total);
        return Math.round(total * 100) / 100; // Round to 2 decimals
      } else {
        console.log('DEBUG: Using USD fallback conversion for mixed currencies');
        
        // Convert all values to USD for consistent total display
        let usdTotal = 0;
        
        for (const lead of data) {
          if (lead.value && lead.value > 0) {
            const leadCurrency = lead.currency_code || 'USD';
            
            if (leadCurrency === 'USD') {
              // Already USD, add directly
              usdTotal += lead.value;
              console.log(`DEBUG: Lead ${lead.lead_id} - USD ${lead.value}, running total: ${usdTotal}`);
            } else {
              // Convert to USD for fallback calculation
              try {
                const response = await fetch('/api/currencies/convert', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    amount: lead.value,
                    fromCurrency: leadCurrency,
                    toCurrency: 'USD'
                  })
                });
                
                if (response.ok) {
                  const result = await response.json();
                  usdTotal += result.convertedAmount;
                  console.log(`DEBUG: Lead ${lead.lead_id} - ${leadCurrency} ${lead.value} → USD ${result.convertedAmount}, running total: ${usdTotal}`);
                }
              } catch (error) {
                console.error(`DEBUG: Failed to convert ${lead.lead_id} to USD fallback`);
              }
            }
          }
        }
        
        console.log('DEBUG: Final USD fallback total =', usdTotal);
        return Math.round(usdTotal * 100) / 100; // Round to 2 decimals
      }
    };

    const updateTotal = async () => {
      const total = await calculateTotalValue();
      setTotalValueData(total);
    };
    updateTotal();
  }, [selectedCurrency, convertedValues, data]);

  // Currency conversion function
  const convertCurrency = async (currencyCode: string) => {
    console.log(`DEBUG: convertCurrency called with: ${currencyCode}`);
    console.log(`DEBUG: Current selectedCurrency: ${selectedCurrency}`);
    console.log(`DEBUG: Data length: ${data.length}`);
    
    if (currencyCode === selectedCurrency || !data.length) return;
    
    setIsConverting(true);
    
    try {
      // Find the currency symbol
      const currency = currencies.find((c: any) => c.code === currencyCode);
      if (currency) {
        setCurrencySymbol(currency.symbol);
        console.log(`DEBUG: Set currency symbol to: ${currency.symbol}`);
      }
      
      const conversions: Record<number, number> = {};
      
      // Convert each lead's value 
      for (const lead of data) {
        console.log(`DEBUG: Processing lead ${lead.lead_id}:`, {
          value: lead.value,
          currency_code: lead.currency_code,
          currency_symbol: lead.currency_symbol
        });
        
        if (lead.value && lead.value > 0) {
          // Use actual lead's account currency, not hardcoded USD
          const originalCurrency = lead.currency_code || 'USD';
          
          console.log(`DEBUG: Converting ${lead.value} from ${originalCurrency} to ${currencyCode}`);
          
          // Skip conversion if same currency
          if (originalCurrency === currencyCode) {
            console.log(`DEBUG: Same currency, using original value: ${lead.value}`);
            conversions[lead.id] = lead.value;
            continue;
          }
          
          const response = await fetch('/api/currencies/convert', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: lead.value,
              fromCurrency: originalCurrency,
              toCurrency: currencyCode
            })
          });
          
          if (response.ok) {
            const result = await response.json();
            console.log(`DEBUG: Conversion result for lead ${lead.lead_id}:`, result);
            conversions[lead.id] = result.convertedAmount;
          } else {
            console.error(`DEBUG: Conversion failed for lead ${lead.lead_id}`);
          }
        }
      }
      
      console.log('DEBUG: Final conversions:', conversions);
      setConvertedValues(conversions);
      setSelectedCurrency(currencyCode);
    } catch (error) {
      console.error('Error converting currency:', error);
    } finally {
      setIsConverting(false);
    }
  };

  const handleColumnToggle = (columnKey: string, checked: boolean) => {
    setVisibleColumns(prev => {
      if (checked) {
        return [...prev, columnKey];
      } else {
        // Don't allow removing always_visible columns
        const column = STANDARD_COLUMNS.find(col => col.key === columnKey);
        if (column?.always_visible) return prev;
        return prev.filter(col => col !== columnKey);
      }
    });
  };

  const exportToCSV = () => {
    const headers = [
      'Lead ID', 'Lead Name', 'Company', 'Email', 'Phone', 'Status', 'Value', 'Source', 
      'Assigned Rep', 'Industry', 'Created Date'
    ];

    // Add custom field headers if industry is selected
    if (selectedIndustry && availableCustomFields.length > 0) {
      headers.push(...availableCustomFields.map(field => field.label));
    }

    const csvContent = [
      ['LeadNexus CRM - Lead List Report'],
      [`Generated: ${new Date().toLocaleString()}`],
      [`Industry Filter: ${selectedIndustry ? industries.find(i => i.id.toString() === selectedIndustry)?.name || 'All' : 'All'}`],
      [''],
      headers,
      ...data.map(row => [
        row.lead_id,
        row.name,
        row.company || row.company_name || '',
        row.email,
        row.phone,
        row.status,
        Number(row.value || 0).toLocaleString(), // Currency sanctity - plain numbers
        row.source,
        row.assigned_rep_name || '',
        row.industry_name || '',
        new Date(row.created_at).toLocaleDateString(),
        // Add custom field values
        ...(selectedIndustry && availableCustomFields.length > 0 
          ? availableCustomFields.map(field => row.custom_fields?.[field.name] || '')
          : [])
      ])
    ];

    const csv = csvContent
      .map(row => row.map(cell => `"${String(cell)}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Lead_List_Report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'new': 'default',
      'contacted': 'secondary',
      'qualified': 'default',
      'nurturing': 'outline',
      'closed': 'destructive'
    };
    return <Badge variant={statusColors[status] || 'outline'}>{status}</Badge>;
  };

  const formatCellValue = (value: any, type: string, leadId?: number, lead?: LeadData) => {
    if (value === null || value === undefined) return '-';
    
    switch (type) {
      case 'currency':
        // If currency conversion is active and we have converted values
        if (selectedCurrency !== 'USD' && convertedValues[leadId]) {
          return `${currencySymbol}${convertedValues[leadId].toLocaleString()}`;
        }
        // Otherwise, show the original currency from the lead's account
        const originalSymbol = lead?.currency_symbol || '$';
        return `${originalSymbol}${Number(value).toLocaleString()}`;
      case 'date':
        return value ? new Date(value).toLocaleDateString() : '-';
      case 'badge':
        return getStatusBadge(value);
      default:
        return String(value);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 animate-pulse rounded"></div>
        <div className="h-64 bg-gray-100 animate-pulse rounded"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-2">Failed to load Lead List Report</div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const totalLeads = data.length;
  const newLeads = data.filter(lead => lead.status === 'new').length;
  const qualifiedLeads = data.filter(lead => lead.status === 'qualified').length;
  


  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-blue-600 mr-2" />
              <div>
                <div className="text-2xl font-bold text-blue-600">{totalLeads}</div>
                <div className="text-sm text-gray-600">Total Leads</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{newLeads}</div>
            <div className="text-sm text-gray-600">New Leads</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{qualifiedLeads}</div>
            <div className="text-sm text-gray-600">Qualified</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {selectedCurrency && Object.keys(convertedValues).length > 0 
                    ? `${currencySymbol}${totalValueData.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : `$${totalValueData.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  }
                </div>
                <div className="text-sm text-gray-600">
                  {selectedCurrency && Object.keys(convertedValues).length > 0 
                    ? `Total Value (Converted to ${selectedCurrency})` 
                    : 'Total Value (USD Equivalent)'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Select value={selectedCurrency} onValueChange={convertCurrency} disabled={isConverting}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {currencies.map((currency: any) => (
                      <SelectItem key={currency.code} value={currency.code}>
                        {currency.symbol} {currency.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isConverting && <RefreshCw className="h-4 w-4 animate-spin" />}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Report Filters & Column Selection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search Leads</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search by name, company, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Industry Filter</Label>
              <Select value={selectedIndustry} onValueChange={(value) => setSelectedIndustry(value === '__all__' ? '' : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Industries" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Industries</SelectItem>
                  {industries.map((industry: Industry) => (
                    <SelectItem key={industry.id} value={industry.id.toString()}>
                      {industry.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date Range</Label>
              <Select value={dateRange} onValueChange={(value) => setDateRange(value === '__all__' ? '' : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Time</SelectItem>
                  {DATE_RANGES.map((range) => (
                    <SelectItem key={range.value} value={range.value}>
                      {range.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Date range display */}
          {dateRange && dateRange !== 'custom' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center text-blue-700 text-sm">
                <Calendar className="h-4 w-4 mr-2" />
                Showing leads from: {startDate} to {endDate}
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Lead Status</Label>
              <Select
                value={filters.status || ''}
                onValueChange={(value) => setFilters(prev => ({
                  ...prev,
                  status: value === '__all__' ? '' : value
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Statuses</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                  <SelectItem value="nurturing">Nurturing</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Sales Person</Label>
              <Select
                value={selectedSalesRep}
                onValueChange={(value) => setSelectedSalesRep(value === '__all__' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Sales Reps" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Sales Reps</SelectItem>
                  {users.map((user: any) => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.email || user.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Team</Label>
              <Select
                value={selectedTeam}
                onValueChange={(value) => setSelectedTeam(value === '__all__' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Teams" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Teams</SelectItem>
                  {teams.map((team: any) => (
                    <SelectItem key={team.id} value={team.id.toString()}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Custom date range inputs (show only when "Custom Range" is selected) */}
          {dateRange === 'custom' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-date">
                  <Calendar className="inline h-4 w-4 mr-1" />
                  Start Date
                </Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="Select start date"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="end-date">
                  <Calendar className="inline h-4 w-4 mr-1" />
                  End Date
                </Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="Select end date"
                />
              </div>
            </div>
          )}

          {/* Column Selection */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-4">
              <Label className="text-base font-medium">Column Selection</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Settings className="h-4 w-4 mr-2" />
                    Customize Columns ({visibleColumns.length})
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 max-h-80 overflow-y-auto" align="end">
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-3">Standard Columns</h4>
                      <div className="space-y-2">
                        {STANDARD_COLUMNS.map(column => (
                          <div key={column.key} className="flex items-center space-x-2">
                            <Checkbox
                              id={column.key}
                              checked={visibleColumns.includes(column.key)}
                              onCheckedChange={(checked) => handleColumnToggle(column.key, !!checked)}
                              disabled={column.always_visible}
                            />
                            <Label 
                              htmlFor={column.key} 
                              className={`text-sm ${column.always_visible ? 'text-gray-500' : ''}`}
                            >
                              {column.label}
                              {column.always_visible && <span className="text-xs ml-1">(Required)</span>}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedIndustry && availableCustomFields.length > 0 && (
                      <>
                        <Separator />
                        <div>
                          <h4 className="font-medium mb-3">
                            Industry-Specific Fields
                            <Badge variant="secondary" className="ml-2 text-xs">
                              {industries.find(i => i.id.toString() === selectedIndustry)?.name}
                            </Badge>
                          </h4>
                          <div className="space-y-2">
                            {availableCustomFields.map(field => {
                              const customKey = `custom_${field.name}`;
                              return (
                                <div key={field.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={customKey}
                                    checked={visibleColumns.includes(customKey)}
                                    onCheckedChange={(checked) => handleColumnToggle(customKey, !!checked)}
                                  />
                                  <Label htmlFor={customKey} className="text-sm">
                                    {field.label}
                                    <span className="text-xs text-gray-500 ml-1">({field.field_type})</span>
                                  </Label>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={() => refetch()} className="w-full md:w-auto">
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold">Lead List Report</h3>
            <p className="text-sm text-gray-600">
              {totalLeads} leads • {selectedIndustry ? `${industries.find(i => i.id.toString() === selectedIndustry)?.name} industry` : 'All industries'} • Generated {new Date().toLocaleString()}
            </p>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={exportToCSV}>
                <FileText className="h-4 w-4 mr-2" />
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                {STANDARD_COLUMNS
                  .filter(col => visibleColumns.includes(col.key))
                  .map(column => (
                    <TableHead key={column.key} className="font-semibold">
                      {column.label}
                    </TableHead>
                  ))}
                {selectedIndustry && availableCustomFields
                  .filter(field => visibleColumns.includes(`custom_${field.name}`))
                  .map(field => (
                    <TableHead key={field.id} className="font-semibold text-blue-600">
                      {field.label}
                      <Badge variant="outline" className="ml-1 text-xs">Custom</Badge>
                    </TableHead>
                  ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={visibleColumns.length} className="text-center py-8 text-gray-500">
                    No leads found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                data.map((lead) => (
                  <TableRow key={lead.id}>
                    {STANDARD_COLUMNS
                      .filter(col => visibleColumns.includes(col.key))
                      .map(column => (
                        <TableCell key={column.key} className={column.key === 'lead_id' ? 'font-medium' : ''}>
                          {formatCellValue(lead[column.key], column.type, lead.id, lead)}
                        </TableCell>
                      ))}
                    {selectedIndustry && availableCustomFields
                      .filter(field => visibleColumns.includes(`custom_${field.name}`))
                      .map(field => (
                        <TableCell key={field.id} className="text-blue-600">
                          {lead.custom_fields?.[field.name] || '-'}
                        </TableCell>
                      ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}