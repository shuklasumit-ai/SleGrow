
import { ReactNode, useState } from 'react';
import { AppSidebar } from './AppSidebar';
import { Header } from './Header';
import { QuickActionStrip } from './QuickActionStrip';

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
}

export function AppLayout({ children, title = "Dashboard" }: AppLayoutProps) {
  // Start with sidebar expanded on desktop, collapsed on mobile
  const [sidebarCollapsed, setSidebarCollapsed] = useState(window.innerWidth < 1024);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const expandSidebar = () => {
    setSidebarCollapsed(false);
  };

  const collapseSidebar = () => {
    setSidebarCollapsed(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <AppSidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
      <div className={`flex-1 flex flex-col transition-all duration-300 min-w-0 ${sidebarCollapsed ? 'ml-16 lg:ml-20' : 'ml-64'}`}>
        <Header toggleSidebar={toggleSidebar} title={title} />
        <main className="flex-1 p-4 lg:p-8 lg:pr-24 min-h-0 overflow-x-auto">
          {children}
        </main>
      </div>
      <QuickActionStrip />
    </div>
  );
}