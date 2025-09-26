import { AppLayout } from '@/components/layout/AppLayout';
import { ActivityTemplateBuilder } from '@/components/activity-templates/ActivityTemplateBuilder';

export function CreateActivityTemplate() {
  return (
    <AppLayout title="Create Activity Template">
      <ActivityTemplateBuilder mode="create" />
    </AppLayout>
  );
}