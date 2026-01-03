import { Suspense } from "react";
import { Package } from "lucide-react";
import { EmptyState, Skeleton } from "@/components/ui";
import { ProductCard } from "@/components/products";
import { ProductFilters } from "@/components/shop";
import { Chatbot } from "@/components/chatbot";
import {
  getFilteredProducts,
  getFilterOptions,
  type ProductFilters as Filters,
} from "@/lib/actions/products";

export const metadata = {
  title: "shop | threadroom",
  description: "browse our curated collection of clothing",
};

interface ShopPageProps {
  searchParams: Promise<{
    categories?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;

  // Parse filters from URL search params
  const filters: Filters = {
    categories: params.categories?.split(",").filter(Boolean),
    minPrice: params.minPrice ? Number(params.minPrice) : undefined,
    maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
    sort: (params.sort as Filters["sort"]) || "newest",
  };

  // Fetch filter options and filtered products in parallel
  const [filterOptions, products] = await Promise.all([
    getFilterOptions(),
    getFilteredProducts(filters),
  ]);

  // Check if any filters are active
  const hasActiveFilters =
    filters.categories?.length ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-light tracking-tight md:text-3xl">
          all products
        </h1>
        <p className="mt-2 text-muted-foreground">
          {products.length} {products.length === 1 ? "item" : "items"}
          {hasActiveFilters && " matching your filters"}
        </p>
      </div>

      {/* Filters */}
      <Suspense fallback={<FiltersSkeleton />}>
        <ProductFilters options={filterOptions} className="mb-8" />
      </Suspense>

      {/* Products grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 sm:gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-10 lg:grid-cols-4 lg:gap-x-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} className="!w-full flex-shrink" />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title={hasActiveFilters ? "no matching products" : "no products available"}
          description={
            hasActiveFilters
              ? "try adjusting your filters to find what you're looking for"
              : "check back soon for new arrivals"
          }
        />
      )}

      <Chatbot />
    </div>
  );
}

function FiltersSkeleton() {
  return (
    <div className="mb-8 space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-40" />
      </div>
      <div className="hidden gap-12 lg:flex">
        <div className="space-y-3">
          <Skeleton className="h-5 w-16" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-20 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="h-10 w-16 rounded-full" />
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-5 w-20" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
      </div>
    </div>
  );
}
