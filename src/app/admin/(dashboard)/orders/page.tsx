import { ShoppingCart } from "lucide-react";
import { PageHeader } from "@/components/admin";
import { EmptyState } from "@/components/ui";

export default function OrdersPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="orders"
        description="view and manage orders"
      />
      <EmptyState
        icon={ShoppingCart}
        title="no orders yet"
        description="order management coming soon"
      />
    </div>
  );
}
