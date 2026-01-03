import { ShoppingCart } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/admin";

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
