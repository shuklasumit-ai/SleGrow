import React from 'react';
import { useLocation } from 'react-router-dom';
import { useRBACPermissions } from '@/hooks/useRBACPermissions';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldX, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface PagePermissionWrapperProps {
  children: React.ReactNode;
  requiredPermission?: 'create' | 'read' | 'update' | 'delete';
  customPath?: string;
}

export function PagePermissionWrapper({ 
  children, 
  requiredPermission = 'read',
  customPath
}: PagePermissionWrapperProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { getPermissionDetails, isLoading } = useRBACPermissions();

  const path = customPath || location.pathname;
  const permissionDetails = getPermissionDetails(path, requiredPermission);

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue mx-auto mb-2"></div>
          <p className="text-gray-500">Checking permissions...</p>
        </div>
      </div>
    );
  }

  // If no permission, show access denied message
  if (!permissionDetails.hasPermission) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="p-8 text-center">
            <div className="flex justify-center mb-4">
              <ShieldX className="h-16 w-16 text-red-500" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Insufficient Permissions
            </h2>
            <p className="text-gray-600 mb-2">
              Please contact your administrator for access.
            </p>
            {permissionDetails.reason && (
              <p className="text-sm text-gray-500 mb-6 bg-gray-50 p-2 rounded">
                {permissionDetails.reason}
              </p>
            )}
            <div className="space-y-2">
              <Button 
                onClick={() => navigate('/dashboard')}
                className="w-full"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go to Dashboard
              </Button>
              <p className="text-xs text-gray-400">
                Contact your administrator if you need access to this page.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If has permission, render the page content
  return <>{children}</>;
}