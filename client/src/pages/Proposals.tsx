import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, BarChart3, Settings, Edit, Eye, History, Download, MoreHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { AppLayout } from '@/components/layout/AppLayout';

// ProposalCard Component - Single Card Per Row Layout
interface ProposalCardProps {
  title: string;
  leadName: string;
  accountName: string;
  version: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  lastModified: string;
  potentialValue: number;
  currency: string;
  onEdit: () => void;
  onPreview: () => void;
  onHistory: () => void;
  onGeneratePDF: () => void;
}

function ProposalCard({ 
  title, 
  leadName, 
  accountName, 
  version, 
  status, 
  lastModified, 
  potentialValue, 
  currency, 
  onEdit, 
  onPreview, 
  onHistory, 
  onGeneratePDF 
}: ProposalCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-orange-100 text-orange-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        {/* Row 1: Main Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-4 mb-2">
            <h3 className="text-lg font-semibold text-gray-900 truncate">{title}</h3>
            <Badge variant="outline" className={getStatusColor(status)}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
            <span className="text-sm text-gray-500">v{version}</span>
          </div>
          
          {/* Row 2: Lead & Account Info */}
          <div className="flex items-center gap-6 text-sm text-gray-600">
            <span className="flex items-center">
              <FileText className="h-4 w-4 mr-1" />
              {leadName}
            </span>
            <span>{currency}{potentialValue.toLocaleString()}</span>
            <span>Modified {lastModified}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 ml-4">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={onPreview}>
            <Eye className="h-4 w-4 mr-1" />
            Preview
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={onHistory}>
                <History className="h-4 w-4 mr-2" />
                View History
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onGeneratePDF}>
                <Download className="h-4 w-4 mr-2" />
                Generate PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Card>
  );
}

export default function Proposals() {
  // Fetch proposal statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/proposals/statistics'],
    queryFn: async () => {
      const response = await fetch('/api/proposals/statistics');
      if (!response.ok) throw new Error('Failed to fetch statistics');
      return response.json();
    }
  });

  return (
    <AppLayout title="Proposals">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Proposal System</h1>
            <p className="text-gray-600">Create, manage, and track professional proposals</p>
          </div>
          <div className="flex gap-3 mt-4 md:mt-0">
            <Button asChild>
              <Link to="/proposal-templates">
                <Settings className="h-4 w-4 mr-2" />
                Manage Templates
              </Link>
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <Link to="/proposals/create">
                <Plus className="h-4 w-4 mr-2" />
                Create Proposal
              </Link>
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Proposals</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.total || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Draft</p>
                <p className="text-2xl font-bold text-orange-600">{stats?.draft || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-orange-600" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Sent</p>
                <p className="text-2xl font-bold text-blue-600">{stats?.sent || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Accepted</p>
                <p className="text-2xl font-bold text-green-600">{stats?.accepted || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-green-600" />
            </div>
          </Card>
        </div>

        {/* Proposals Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Recent Proposals</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                View All
              </Button>
            </div>
          </div>

          {/* Proposals List - Single Card Per Row Layout */}
          <div className="space-y-4">
            {/* Empty State for when no proposals exist */}
            <Card className="p-12 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No proposals yet</h3>
              <p className="text-gray-600 mb-6">Create your first proposal to get started with the system</p>
              <Button asChild>
                <Link to="/proposals/create">
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Proposal
                </Link>
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}