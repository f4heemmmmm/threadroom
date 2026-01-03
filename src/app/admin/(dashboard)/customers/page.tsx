import { Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/admin";

export default function CustomersPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="customers"
        description="view and manage customers"
      />
      <EmptyState
        icon={Users}
        title="no customers yet"
        description="customer management coming soon"
      />
    </div>
  );
}
