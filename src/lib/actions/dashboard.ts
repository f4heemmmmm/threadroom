"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
}

const EMPTY_STATS: DashboardStats = {
  totalProducts: 0,
  totalOrders: 0,
  totalCustomers: 0,
  totalRevenue: 0,
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);

  if (!admin) {
    return EMPTY_STATS;
  }

  // Fetch counts in parallel
  const [productsResult, customersResult] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user"),
  ]);

  return {
    totalProducts: productsResult.count ?? 0,
    totalOrders: 0, // No orders table yet
    totalCustomers: customersResult.count ?? 0,
    totalRevenue: 0, // No orders table yet
  };
}
