import { AppLayout } from "@/components/layout/AppLayout";
import { CustomFieldManager } from "@/components/custom-fields/CustomFieldManager";

export default function CustomFields() {
  return (
    <AppLayout title="Custom Fields">
      <CustomFieldManager />
    </AppLayout>
  );
}