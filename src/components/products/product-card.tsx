import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants";
import type { Product } from "@/types";
import { InquiryButton } from "@/components/chat";

interface ProductCardProps {
  product: Product;
  className?: string;
}

export function ProductCard({ product, className }: ProductCardProps) {
  const hasDiscount = product.original_price && product.original_price > product.price;

  return (
    <div
      className={cn(
        "group flex w-full flex-shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-card sm:w-72",
        className
      )}
    >
      <Link
        href={`${ROUTES.PRODUCT}/${product.id}`}
        className="relative aspect-[3/4] w-full overflow-hidden bg-muted"
      >
        {/* image */}
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 288px"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <span className="text-xs">no image</span>
          </div>
        )}

        {/* discount badge */}
        {hasDiscount && (
          <span className="absolute left-2 top-2 flex items-center justify-center rounded-lg bg-destructive px-2 py-1 text-sm text-destructive-foreground">
            sale
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-4">

        {/* product information */}
        <Link
          href={`${ROUTES.PRODUCT}/${product.id}`}
          className="flex flex-col gap-0.5 sm:gap-1"
        >
          <span className="hidden text-sm font-semibold text-muted-foreground sm:block">{product.brand}</span>
          <h3 className="text-sm font-light transition-colors hover:text-muted-foreground sm:text-base">
            {product.name}
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-base sm:text-lg">
              ${product.price.toLocaleString()}
            </span>
            {hasDiscount && (
              <span className="text-xs text-muted-foreground line-through">
                ${product.original_price?.toLocaleString()}
              </span>
            )}
          </div>
        </Link>

        {/* chat button */}
        <div className="mt-auto">
          <InquiryButton productId={product.id} />
        </div>
      </div>
    </div>
  );
}
