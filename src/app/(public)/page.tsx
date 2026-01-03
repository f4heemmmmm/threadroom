import Link from "next/link";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants";
import { ArrowRight, Package } from "lucide-react";
import { ProductCard } from "@/components/products";
import { Chatbot } from "@/components/chatbot";
import { getFeaturedProducts } from "@/lib/actions/products";
import { Carousel, EmptyState, buttonVariants } from "@/components/ui";

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <div className="flex flex-col">

      {/* hero section */}
      <section className="flex flex-col items-center justify-center px-4 pt-12 pb-10 text-center sm:pt-16 sm:pb-12 md:pt-24 md:pb-14">
        <h1 className="text-3xl font-light tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
          things from my closet, for your closet.
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground sm:mt-4 sm:text-base md:text-lg">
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

      <Chatbot />
    </div>
  );
}
