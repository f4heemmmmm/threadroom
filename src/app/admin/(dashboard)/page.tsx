import { StatsCard, PageHeader } from "@/components/admin";
import { getDashboardStats } from "@/lib/actions/dashboard";
import { Package, ShoppingCart, Users, DollarSign } from "lucide-react";

export default async function AdminDashboard() {
  const stats = await getDashboardStats();

  const statCards = [
    { title: "total products", value: stats.totalProducts.toString(), icon: Package },
    { title: "total orders", value: stats.totalOrders.toString(), icon: ShoppingCart },
    { title: "total customers", value: stats.totalCustomers.toString(), icon: Users },
    { title: "revenue", value: `$${stats.totalRevenue.toLocaleString()}`, icon: DollarSign },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="dashboard"
        description="welcome back to threadroom"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <StatsCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
          />
        ))}
      </div>
    </div>
  );
}
