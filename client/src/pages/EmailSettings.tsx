import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Mail, Server, AlertTriangle, CheckCircle, Plus, Settings } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { DomainManagement } from '@/components/email/DomainManagement';
import { EmailProviderSetup } from '@/components/email/EmailProviderSetup';
import EmailProviderManagement from '@/components/email/EmailProviderManagement';
import EmailAccountManagement from '@/components/email/EmailAccountManagement';
import AuditLogConsole from '@/components/audit/AuditLogConsole';
import EmailWhitelistSettings from '@/components/settings/EmailWhitelistSettings';

export default function EmailSettings() {
  return (
    <AppLayout title="Email Settings">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Email Settings</h1>
            <p className="text-muted-foreground">
              Manage email providers, domains, and deliverability settings
            </p>
          </div>
        </div>

        <Tabs defaultValue="domains" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="domains" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Domains
            </TabsTrigger>
            <TabsTrigger value="providers" className="flex items-center gap-2">
              <Server className="w-4 h-4" />
              Providers
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Accounts
            </TabsTrigger>
            <TabsTrigger value="whitelist" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Whitelist
            </TabsTrigger>
            <TabsTrigger value="management" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Management
            </TabsTrigger>
            <TabsTrigger value="audit" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Audit Logs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="domains" className="space-y-6">
            <DomainManagement />
          </TabsContent>

          <TabsContent value="providers" className="space-y-6">
            <EmailProviderSetup />
          </TabsContent>

          <TabsContent value="accounts" className="space-y-6">
            <EmailAccountManagement />
          </TabsContent>

          <TabsContent value="whitelist" className="space-y-6">
            <EmailWhitelistSettings />
          </TabsContent>

          <TabsContent value="management" className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div>
                <EmailProviderManagement />
              </div>
              <div>
                <EmailAccountManagement />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="audit" className="space-y-6">
            <AuditLogConsole />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}