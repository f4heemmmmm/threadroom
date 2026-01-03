import { Settings } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/admin";

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="settings"
        description="manage your store settings"
      />
      <EmptyState
        icon={Settings}
        title="settings"
        description="store configuration coming soon"
      />
    </div>
  );
}
