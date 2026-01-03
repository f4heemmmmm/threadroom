"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, X, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { FilterOptions, ProductFilters as Filters } from "@/lib/actions/products";

interface ProductFiltersProps {
  options: FilterOptions;
  className?: string;
}

const SORT_OPTIONS = [
  { value: "newest", label: "newest" },
  { value: "price-asc", label: "price: low to high" },
  { value: "price-desc", label: "price: high to low" },
] as const;

export function ProductFilters({ options, className }: ProductFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = React.useState(false);

  // Parse current filters from URL
  const currentFilters: Filters = React.useMemo(() => {
    const categories = searchParams.get("categories")?.split(",").filter(Boolean) || [];
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const sort = searchParams.get("sort") as Filters["sort"] || "newest";

    return {
      categories: categories.length > 0 ? categories : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort,
    };
  }, [searchParams]);

  // Count active filters
  const activeFilterCount = React.useMemo(() => {
    let count = 0;
    if (currentFilters.categories?.length) count += currentFilters.categories.length;
    if (currentFilters.minPrice !== undefined) count++;
    if (currentFilters.maxPrice !== undefined) count++;
    return count;
  }, [currentFilters]);

  // Update URL with new filters
  const updateFilters = React.useCallback(
    (updates: Partial<Filters>) => {
      const params = new URLSearchParams(searchParams.toString());

      // Handle categories
      if ("categories" in updates) {
        const value = updates.categories;
        if (value && value.length > 0) {
          params.set("categories", value.join(","));
        } else {
          params.delete("categories");
        }
      }

      // Handle price filters
      if ("minPrice" in updates) {
        if (updates.minPrice !== undefined) {
          params.set("minPrice", String(updates.minPrice));
        } else {
          params.delete("minPrice");
        }
      }
      if ("maxPrice" in updates) {
        if (updates.maxPrice !== undefined) {
          params.set("maxPrice", String(updates.maxPrice));
        } else {
          params.delete("maxPrice");
        }
      }

      // Handle sort
      if ("sort" in updates) {
        if (updates.sort && updates.sort !== "newest") {
          params.set("sort", updates.sort);
        } else {
          params.delete("sort");
        }
      }

      router.push(`/shop?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  // Toggle category filter
  const toggleCategory = React.useCallback(
    (category: string) => {
      const current = currentFilters.categories || [];
      const updated = current.includes(category)
        ? current.filter((v) => v !== category)
        : [...current, category];
      updateFilters({ categories: updated });
    },
    [currentFilters.categories, updateFilters]
  );

  // Clear all filters
  const clearFilters = React.useCallback(() => {
    router.push("/shop", { scroll: false });
  }, [router]);

  // Price input refs
  const minPriceRef = React.useRef<HTMLInputElement>(null);
  const maxPriceRef = React.useRef<HTMLInputElement>(null);

  // Handle price range update with validation
  const handlePriceUpdate = React.useCallback(() => {
    const minPrice = minPriceRef.current?.value
      ? Number(minPriceRef.current.value)
      : undefined;
    let maxPrice = maxPriceRef.current?.value
      ? Number(maxPriceRef.current.value)
      : undefined;

    // Ensure max price is not below min price
    if (minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice) {
      maxPrice = minPrice;
      if (maxPriceRef.current) {
        maxPriceRef.current.value = String(maxPrice);
      }
    }

    updateFilters({ minPrice, maxPrice });
  }, [updateFilters]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Mobile toggle & Sort */}
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
        >
          <SlidersHorizontal className="mr-2 h-4 w-4" />
          filters
          {activeFilterCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
          <ChevronDown
            className={cn(
              "ml-2 h-4 w-4 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </Button>

        {/* Sort dropdown */}
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">sort:</span>
          <select
            value={currentFilters.sort || "newest"}
            onChange={(e) => updateFilters({ sort: e.target.value as Filters["sort"] })}
            aria-label="Sort products"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-ring"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active filter pills */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {currentFilters.categories?.map((cat) => (
            <FilterPill
              key={`cat-${cat}`}
              label={cat}
              onRemove={() => toggleCategory(cat)}
            />
          ))}
          {(currentFilters.minPrice !== undefined ||
            currentFilters.maxPrice !== undefined) && (
            <FilterPill
              label={`$${currentFilters.minPrice ?? options.priceRange.min} - $${currentFilters.maxPrice ?? options.priceRange.max}`}
              onRemove={() => updateFilters({ minPrice: undefined, maxPrice: undefined })}
            />
          )}
          <button
            onClick={clearFilters}
            className="rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-ring"
          >
            clear all
          </button>
        </div>
      )}

      {/* Filter panels - collapsible on all screen sizes */}
      {isOpen && (
        <div className="space-y-6 border-t border-border pt-6 lg:flex lg:items-start lg:gap-12 lg:space-y-0 lg:border-t-0 lg:pt-0">

        {/* Category filter */}
        <FilterSection title="category">
          <div className="flex flex-wrap gap-2">
            {options.categories.map((category) => (
              <button
                key={category}
                onClick={() => toggleCategory(category)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm transition-colors focus-ring",
                  currentFilters.categories?.includes(category)
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border hover:border-foreground"
                )}
              >
                {category}
              </button>
            ))}
          </div>
        </FilterSection>

        {/* Price filter */}
        <FilterSection title="price range">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <input
                ref={minPriceRef}
                type="number"
                placeholder={String(options.priceRange.min)}
                defaultValue={currentFilters.minPrice ?? ""}
                min={0}
                aria-label="Minimum price"
                className="h-10 w-24 rounded-md border border-input bg-background pl-7 pr-3 text-sm focus-ring"
                onBlur={handlePriceUpdate}
                onKeyDown={(e) => e.key === "Enter" && handlePriceUpdate()}
              />
            </div>
            <span className="text-muted-foreground">to</span>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <input
                ref={maxPriceRef}
                type="number"
                placeholder={String(options.priceRange.max)}
                defaultValue={currentFilters.maxPrice ?? ""}
                min={currentFilters.minPrice ?? 0}
                aria-label="Maximum price"
                className="h-10 w-24 rounded-md border border-input bg-background pl-7 pr-3 text-sm focus-ring"
                onBlur={handlePriceUpdate}
                onKeyDown={(e) => e.key === "Enter" && handlePriceUpdate()}
              />
            </div>
          </div>
        </FilterSection>
        </div>
      )}
    </div>
  );
}

// Filter section wrapper
function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [isExpanded, setIsExpanded] = React.useState(true);

  return (
    <div className="flex-shrink-0">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="mb-4 flex w-full items-center justify-between rounded-md text-sm font-medium focus-ring lg:mb-3 lg:cursor-default lg:pointer-events-none"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform lg:hidden",
            isExpanded && "rotate-180"
          )}
        />
      </button>
      <div className={cn(isExpanded ? "block" : "hidden lg:block")}>
        {children}
      </div>
    </div>
  );
}

// Active filter pill
function FilterPill({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1.5 text-sm">
      {label}
      <button
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="ml-1 rounded-full p-1 transition-colors hover:bg-background focus-ring"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
