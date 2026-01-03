import Link from "next/link";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants";
import { ArrowRight, Package } from "lucide-react";
import { ProductCard } from "@/components/products";
import { getFeaturedProducts } from "@/lib/actions/products";
import { Carousel, EmptyState, buttonVariants } from "@/components/ui";

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <div className="flex flex-col">

      {/* hero section */}
      <section className="flex flex-col items-center justify-center px-4 pt-24 pb-14 text-center">
        <h1 className="text-5xl font-light tracking-tight md:text-6xl">
          things from my closet, for your closet.
        </h1>
        <p className="mt-4 max-w-md text-muted-foreground text-lg italics">
          (my pathetic attempt to clear out my closet)
        </p>
        <Link
          href={ROUTES.SHOP}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-8 gap-2"
          )}
        >
          browse my collection
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* carousel of featured items */}
      <section className="px-4 pb-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-4 text-2xl font-light tracking-tight">
            featured items
          </h2>
          {featuredProducts.length > 0 ? (
            <Carousel>
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </Carousel>
          ) : (
            <EmptyState
              icon={Package}
              title="no featured items"
              description="check back soon for new arrivals"
            />
          )}
        </div>
      </section>
    </div>
  );
}
