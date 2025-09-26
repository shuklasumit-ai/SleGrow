import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Building, CheckCircle, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface Lead {
  id: number;
  leadName: string;
  contactName: string;
  accountName: string;
  status: string;
  potentialValue: number;
  currency: string;
}

interface ProposalOrganization {
  leadId: number;
  hasOrganization: boolean;
  components?: {
    coverPage: boolean;
    executiveSummary: boolean;
    productSpecification: boolean;
    quote: boolean; // Always true
    specialConditions: boolean;
    conclusions: boolean;
  };
  latestVersion?: string;
  totalVersions?: number;
}

export default function CreateProposal() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [step, setStep] = useState<'select' | 'organize' | 'create'>('select');
  const [components, setComponents] = useState({
    coverPage: false,
    executiveSummary: false,
    productSpecification: false,
    quote: true, // Always true and disabled
    specialConditions: false,
    conclusions: false
  });

  // Fetch leads for proposal creation
  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ['/api/proposals/leads-for-proposals'],
    queryFn: async () => {
      const response = await fetch('/api/proposals/leads-for-proposals');
      if (!response.ok) throw new Error('Failed to fetch leads');
      return response.json();
    }
  });

  // Check proposal organization for selected lead
  const { data: organization, isLoading: orgLoading } = useQuery({
    queryKey: ['/api/proposals/organization', selectedLead?.id],
    queryFn: async () => {
      const response = await fetch(`/api/proposals/organization/${selectedLead?.id}`);
      if (!response.ok) throw new Error('Failed to check organization');
      return response.json();
    },
    enabled: !!selectedLead
  });

  // Save proposal organization
  const saveOrganization = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/proposals/organize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to save organization');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Organization Saved",
        description: "Proposal organization has been configured successfully"
      });
      setStep('create');
    }
  });

  // Create proposal version
  const createVersion = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/proposals/create-version', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create proposal version');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Proposal Created",
        description: `Proposal version ${data.version} created successfully`
      });
      navigate(`/proposals/edit/${data.proposalId}`);
    }
  });

  // Filter leads based on search
  const filteredLeads = leads.filter((lead: Lead) => 
    lead.leadName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.accountName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle lead selection
  const handleLeadSelect = (lead: Lead) => {
    setSelectedLead(lead);
  };

  // Handle organization save
  const handleSaveOrganization = () => {
    if (!selectedLead) return;
    
    saveOrganization.mutate({
      leadId: selectedLead.id,
      components
    });
  };

  // Handle version creation
  const handleCreateVersion = () => {
    if (!selectedLead) return;
    
    createVersion.mutate({
      leadId: selectedLead.id
    });
  };

  // Component selection options
  const componentOptions = [
    {
      key: 'coverPage',
      name: 'Cover Page',
      description: 'Professional cover page with branding and proposal details',
      required: false
    },
    {
      key: 'executiveSummary',
      name: 'Executive Summary',
      description: 'Compelling summary with key proposal highlights',
      required: false
    },
    {
      key: 'productSpecification',
      name: 'Product/Project Specifications',
      description: 'Detailed specifications for quoted products and services',
      required: false
    },
    {
      key: 'quote',
      name: 'Quote',
      description: 'Financial quotation with pricing and terms',
      required: true
    },
    {
      key: 'specialConditions',
      name: 'General Terms & Conditions',
      description: 'Legal terms, conditions, and requirements',
      required: false
    },
    {
      key: 'conclusions',
      name: 'Conclusions',
      description: 'Next steps, call-to-action, and closing information',
      required: false
    }
  ];

  useEffect(() => {
    if (organization && selectedLead) {
      if (organization.hasOrganization) {
        setStep('create');
      } else {
        setStep('organize');
      }
    }
  }, [organization, selectedLead]);

  return (
    <AppLayout title="Create Proposal">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate('/proposals')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Proposals
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Create Proposal</h1>
              <p className="text-gray-600">
                {step === 'select' && 'Select a lead to create proposal for'}
                {step === 'organize' && 'Configure proposal components'}
                {step === 'create' && 'Create new proposal version'}
              </p>
            </div>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 ${step === 'select' ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'select' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>1</div>
            <span className="font-medium">Select Lead</span>
          </div>
          <ArrowRight className="h-4 w-4 text-gray-400" />
          <div className={`flex items-center space-x-2 ${step === 'organize' ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'organize' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>2</div>
            <span className="font-medium">Configure Components</span>
          </div>
          <ArrowRight className="h-4 w-4 text-gray-400" />
          <div className={`flex items-center space-x-2 ${step === 'create' ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'create' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>3</div>
            <span className="font-medium">Create Version</span>
          </div>
        </div>

        {/* Step 1: Lead Selection */}
        {step === 'select' && (
          <div className="space-y-6">
            {/* Search */}
            <Card className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search leads by name, contact, or account..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </Card>

            {/* Lead List */}
            <div className="space-y-4">
              {leadsLoading ? (
                <Card className="p-6">
                  <p className="text-center text-gray-500">Loading leads...</p>
                </Card>
              ) : filteredLeads.length === 0 ? (
                <Card className="p-6">
                  <p className="text-center text-gray-500">No leads found matching your search</p>
                </Card>
              ) : (
                filteredLeads.map((lead: Lead) => (
                  <Card key={lead.id} className={`p-4 cursor-pointer transition-all hover:shadow-md ${selectedLead?.id === lead.id ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`} onClick={() => handleLeadSelect(lead)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                          <User className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{lead.leadName} - {lead.contactName}</h3>
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <Building className="h-4 w-4" />
                            <span>{lead.accountName}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={lead.status === 'active' ? 'default' : 'secondary'}>
                          {lead.status}
                        </Badge>
                        <p className="text-sm text-gray-600 mt-1">
                          {lead.currency} {lead.potentialValue?.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>

            {/* Continue Button */}
            {selectedLead && (
              <div className="flex justify-end">
                <Button onClick={() => setStep('organize')} disabled={orgLoading}>
                  {orgLoading ? 'Checking...' : 'Continue'}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Component Organization */}
        {step === 'organize' && selectedLead && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <User className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedLead.leadName} - {selectedLead.contactName}</h3>
                  <p className="text-sm text-gray-600">{selectedLead.accountName}</p>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex items-center space-x-2 mb-4">
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                  <h4 className="text-lg font-medium text-gray-900">Configure Proposal Components</h4>
                </div>
                <p className="text-sm text-gray-600">
                  Select the components to include in proposals for this lead. This configuration cannot be changed after creation.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {componentOptions.map((option) => (
                  <Card key={option.key} className="p-4">
                    <div className="flex items-start space-x-3">
                      <input
                        type="checkbox"
                        checked={components[option.key as keyof typeof components]}
                        onChange={(e) => setComponents(prev => ({ ...prev, [option.key]: e.target.checked }))}
                        disabled={option.required}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h5 className="font-medium text-gray-900">{option.name}</h5>
                          {option.required && (
                            <Badge variant="default" className="text-xs">Required</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <div className="flex justify-between mt-6">
                <Button variant="outline" onClick={() => setStep('select')}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleSaveOrganization} disabled={saveOrganization.isPending}>
                  {saveOrganization.isPending ? 'Saving...' : 'Save Organization'}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Step 3: Create Version */}
        {step === 'create' && selectedLead && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedLead.leadName} - {selectedLead.contactName}</h3>
                  <p className="text-sm text-gray-600">{selectedLead.accountName}</p>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-lg font-medium text-gray-900 mb-2">Ready to Create Proposal</h4>
                {organization?.hasOrganization ? (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      This lead already has proposal organization configured.
                    </p>
                    <p className="text-sm text-gray-600">
                      Latest Version: <strong>{organization.latestVersion || 'None'}</strong> | 
                      Total Versions: <strong>{organization.totalVersions || 0}</strong>
                    </p>
                    <p className="text-sm text-gray-600">
                      A new version will be created automatically.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">
                    First proposal version will be created for this lead.
                  </p>
                )}
              </div>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep('select')}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleCreateVersion} disabled={createVersion.isPending}>
                  {createVersion.isPending ? 'Creating...' : 'Create Proposal'}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}