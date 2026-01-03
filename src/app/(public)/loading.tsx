import { ProductCardSkeleton } from "@/components/ui";

export default function PublicLoading() {
  return (
    <div className="flex flex-col">
      {/* Hero skeleton */}
      <section className="flex flex-col items-center justify-center px-4 py-24 text-center">
        <div className="h-12 w-64 animate-pulse rounded-md bg-muted" />
        <div className="mt-4 h-5 w-80 animate-pulse rounded-md bg-muted" />
      </section>

      {/* Carousel skeleton */}
      <section className="px-4 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 h-6 w-32 animate-pulse rounded-md bg-muted" />
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
