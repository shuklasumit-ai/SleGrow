import { AppLayout } from "@/components/layout/AppLayout";
import { NotificationList } from "@/components/notifications/NotificationList";

export function NotificationsPage() {
  return (
    <AppLayout>
      <NotificationList />
    </AppLayout>
  );
}