import { EnterpriseEmailInbox as EmailInbox } from '@/components/email/EnterpriseEmailInbox';
import { AppLayout } from '@/components/layout/AppLayout';

export function EmailInboxPage() {
  console.log('EmailInboxPage component rendering...');
  return (
    <AppLayout title="Email Inbox">
      <div className="h-full">
        <EmailInbox />
      </div>
    </AppLayout>
  );
}