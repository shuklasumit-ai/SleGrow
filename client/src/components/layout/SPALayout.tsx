import { ReactNode, useState, useEffect } from 'react';
import { AppSidebar } from './AppSidebar';
import { Header } from './Header';
import { QuickActionStrip } from './QuickActionStrip';

// Content management for SPA navigation
import AccountListSPA from '../accounts/AccountListSPA';
import { AccountDetailView } from '../accounts/AccountDetailView';
import { useQuery } from '@tanstack/react-query';
import type { Account } from '@shared/schema';

interface SPALayoutProps {
  children?: ReactNode;
}

// Navigation state management
interface NavigationState {
  currentView: string;
  params?: Record<string, string>;
  title: string;
}

export function SPALayout({ children }: SPALayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(window.innerWidth < 1024);
  const [navigation, setNavigation] = useState<NavigationState>({
    currentView: 'accounts',
    title: 'Account Management'
  });

  // Global navigation function - only updates content area
  const navigateToContent = (view: string, params?: Record<string, string>, title?: string) => {
    setNavigation({
      currentView: view,
      params,
      title: title || view
    });
  };

  // Make navigation function available globally
  useEffect(() => {
    (window as any).navigateToContent = navigateToContent;
    return () => {
      delete (window as any).navigateToContent;
    };
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  // Determine page title based on current route or content
  const getPageTitle = () => {
    if (children) {
      // Check if we're on a GrowAI page by inspecting window location
      if (typeof window !== 'undefined' && window.location.pathname.includes('/growai')) {
        return 'GrowAI System';
      }
      return 'LeadNexus CRM';
    }
    return navigation.title;
  };

  // Render different content based on current view
  const renderContent = () => {
    // If children are provided, render them directly (for pages like GrowAI)
    if (children) {
      return children;
    }
    
    // Otherwise, use the SPA navigation system (for Account Management)
    switch (navigation.currentView) {
      case 'accounts':
        return <AccountListSPA onAccountClick={(accountId) => 
          navigateToContent('account-detail', { id: accountId.toString() }, 'Account Details')
        } />;
      
      case 'account-detail':
        if (!navigation.params?.id) return <div>Account not found</div>;
        return <AccountDetailContent 
          accountId={parseInt(navigation.params.id)} 
          onBack={() => navigateToContent('accounts', undefined, 'Account Management')}
        />;
      
      default:
        return <div>Content not found</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        setCollapsed={setSidebarCollapsed}
        onNavigate={navigateToContent}
      />
      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'ml-16 lg:ml-20' : 'ml-64'} lg:mr-16`}>
        <Header toggleSidebar={toggleSidebar} title={getPageTitle()} />
        <main className="flex-1 p-4 lg:p-8 min-h-0">
          {renderContent()}
        </main>
      </div>
      <QuickActionStrip />
    </div>
  );
}

// Account detail content component with ultra-fast loading
interface AccountDetailContentProps {
  accountId: number;
  onBack: () => void;
}

function AccountDetailContent({ accountId, onBack }: AccountDetailContentProps) {
  const { data: completeData, isLoading, error } = useQuery({
    queryKey: [`/api/accounts/${accountId}/complete`],
    enabled: !!accountId,
  });

  const account = completeData?.account;

  const handleEdit = (accountToEdit: Account) => {
    // TODO: Implement edit functionality
    console.log('Edit account:', accountToEdit);
  };

  const handleAddContact = () => {
    // TODO: Implement add contact functionality
    console.log('Add contact for account:', accountId);
  };

  const handleAddOpportunity = () => {
    // TODO: Implement add opportunity functionality
    console.log('Add opportunity for account:', accountId);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            ← Back to Accounts
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 animate-pulse rounded-lg" />
          ))}
        </div>
        <div className="h-96 bg-gray-200 animate-pulse rounded-lg" />
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            ← Back to Accounts
          </button>
        </div>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold mb-2">Account not found</h2>
          <p className="text-gray-600 mb-4">
            The account you're looking for doesn't exist or you don't have permission to view it.
          </p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Return to Accounts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <button
          onClick={onBack}
          className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ← Back to Accounts
        </button>
      </div>

      <AccountDetailView
        account={account}
        contacts={completeData?.contacts || []}
        leads={completeData?.leads || []}
        activities={completeData?.activities || []}
        onEdit={handleEdit}
        onAddContact={handleAddContact}
      />
    </div>
  );
}