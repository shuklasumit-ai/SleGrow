import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function EditProposal() {
  const { proposalId } = useParams();
  const navigate = useNavigate();

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate('/proposals')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Proposals
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Edit Proposal</h1>
              <p className="text-gray-600">Proposal ID: {proposalId}</p>
            </div>
          </div>
        </div>

        <Card className="p-6">
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Proposal Editor Coming Soon</h3>
            <p className="text-gray-600">
              The proposal editor will be implemented after the complete workflow is established.
            </p>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}