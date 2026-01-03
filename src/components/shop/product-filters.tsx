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
    const brands = searchParams.get("brands")?.split(",").filter(Boolean) || [];
    const colors = searchParams.get("colors")?.split(",").filter(Boolean) || [];
    const sizes = searchParams.get("sizes")?.split(",").filter(Boolean) || [];
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const sort = searchParams.get("sort") as Filters["sort"] || "newest";

    return {
      categories: categories.length > 0 ? categories : undefined,
      brands: brands.length > 0 ? brands : undefined,
      colors: colors.length > 0 ? colors : undefined,
      sizes: sizes.length > 0 ? sizes : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort,
    };
  }, [searchParams]);

  // Count active filters
  const activeFilterCount = React.useMemo(() => {
    let count = 0;
    if (currentFilters.categories?.length) count += currentFilters.categories.length;
    if (currentFilters.brands?.length) count += currentFilters.brands.length;
    if (currentFilters.colors?.length) count += currentFilters.colors.length;
    if (currentFilters.sizes?.length) count += currentFilters.sizes.length;
    if (currentFilters.minPrice !== undefined) count++;
    if (currentFilters.maxPrice !== undefined) count++;
    return count;
  }, [currentFilters]);

  // Update URL with new filters
  const updateFilters = React.useCallback(
    (updates: Partial<Filters>) => {
      const params = new URLSearchParams(searchParams.toString());

      // Handle array filters
      const arrayFilters = ["categories", "brands", "colors", "sizes"] as const;
      arrayFilters.forEach((key) => {
        if (key in updates) {
          const value = updates[key];
          if (value && value.length > 0) {
            params.set(key, value.join(","));
          } else {
            params.delete(key);
          }
        }
      });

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

  // Toggle a value in an array filter
  const toggleArrayFilter = React.useCallback(
    (key: "categories" | "brands" | "colors" | "sizes", value: string) => {
      const current = currentFilters[key] || [];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      updateFilters({ [key]: updated });
    },
    [currentFilters, updateFilters]
  );

  // Clear all filters
  const clearFilters = React.useCallback(() => {
    router.push("/shop", { scroll: false });
  }, [router]);

  // Price input refs
  const minPriceRef = React.useRef<HTMLInputElement>(null);
  const maxPriceRef = React.useRef<HTMLInputElement>(null);

  // Handle price range update
  const handlePriceUpdate = React.useCallback(() => {
    const minPrice = minPriceRef.current?.value
      ? Number(minPriceRef.current.value)
      : undefined;
    const maxPrice = maxPriceRef.current?.value
      ? Number(maxPriceRef.current.value)
      : undefined;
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
          className="lg:hidden"
        >
          <SlidersHorizontal className="mr-2 h-4 w-4" />
          filters
          {activeFilterCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
        </Button>

        {/* Sort dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">sort:</span>
          <select
            value={currentFilters.sort || "newest"}
            onChange={(e) => updateFilters({ sort: e.target.value as Filters["sort"] })}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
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
              onRemove={() => toggleArrayFilter("categories", cat)}
            />
          ))}
          {currentFilters.brands?.map((brand) => (
            <FilterPill
              key={`brand-${brand}`}
              label={brand}
              onRemove={() => toggleArrayFilter("brands", brand)}
            />
          ))}
          {currentFilters.colors?.map((color) => (
            <FilterPill
              key={`color-${color}`}
              label={color}
              onRemove={() => toggleArrayFilter("colors", color)}
            />
          ))}
          {currentFilters.sizes?.map((size) => (
            <FilterPill
              key={`size-${size}`}
              label={`size ${size}`}
              onRemove={() => toggleArrayFilter("sizes", size)}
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
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            clear all
          </button>
        </div>
      )}

      {/* Filter panels - desktop always visible, mobile collapsible */}
      <div
        className={cn(
          "grid gap-6 border-t border-border pt-4 lg:grid-cols-5 lg:border-t-0 lg:pt-0",
          isOpen ? "block" : "hidden lg:grid"
        )}
      >
        {/* Category filter */}
        <FilterSection title="category">
          <div className="space-y-2">
            {options.categories.map((category) => (
              <FilterCheckbox
                key={category}
                label={category}
                checked={currentFilters.categories?.includes(category) ?? false}
                onChange={() => toggleArrayFilter("categories", category)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Brand filter */}
        <FilterSection title="brand">
          <div className="space-y-2">
            {options.brands.map((brand) => (
              <FilterCheckbox
                key={brand}
                label={brand}
                checked={currentFilters.brands?.includes(brand) ?? false}
                onChange={() => toggleArrayFilter("brands", brand)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Color filter */}
        <FilterSection title="color">
          <div className="space-y-2">
            {options.colors.map((color) => (
              <FilterCheckbox
                key={color}
                label={color}
                checked={currentFilters.colors?.includes(color) ?? false}
                onChange={() => toggleArrayFilter("colors", color)}
              />
            ))}
          </div>
        </FilterSection>

        {/* Size filter */}
        <FilterSection title="size">
          <div className="flex flex-wrap gap-2">
            {options.sizes.map((size) => (
              <button
                key={size}
                onClick={() => toggleArrayFilter("sizes", size)}
                className={cn(
                  "flex h-9 min-w-[2.5rem] items-center justify-center rounded-md border px-2 text-sm transition-colors",
                  currentFilters.sizes?.includes(size)
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input hover:border-foreground"
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </FilterSection>

        {/* Price filter */}
        <FilterSection title="price">
          <div className="flex items-center gap-2">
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
                className="h-9 w-20 rounded-md border border-input bg-background pl-6 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                onBlur={handlePriceUpdate}
                onKeyDown={(e) => e.key === "Enter" && handlePriceUpdate()}
              />
            </div>
            <span className="text-muted-foreground">-</span>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <input
                ref={maxPriceRef}
                type="number"
                placeholder={String(options.priceRange.max)}
                defaultValue={currentFilters.maxPrice ?? ""}
                min={0}
                className="h-9 w-20 rounded-md border border-input bg-background pl-6 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                onBlur={handlePriceUpdate}
                onKeyDown={(e) => e.key === "Enter" && handlePriceUpdate()}
              />
            </div>
          </div>
        </FilterSection>
      </div>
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
    <div>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="mb-3 flex w-full items-center justify-between text-sm font-medium lg:cursor-default lg:pointer-events-none"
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

// Checkbox filter option
function FilterCheckbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <div
        className={cn(
          "flex h-4 w-4 items-center justify-center rounded border transition-colors",
          checked
            ? "border-primary bg-primary"
            : "border-input hover:border-foreground"
        )}
      >
        {checked && (
          <svg
            className="h-3 w-3 text-primary-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
        )}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span className="text-muted-foreground hover:text-foreground">{label}</span>
    </label>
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
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1 text-sm">
      {label}
      <button
        onClick={onRemove}
        className="ml-1 rounded-full p-0.5 hover:bg-background"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
