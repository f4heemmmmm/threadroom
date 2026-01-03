import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import { ProductGallery } from "@/components/products";
import { InquiryButton } from "@/components/chat";
import { getProductById } from "@/lib/actions/products";
import { ROUTES } from "@/constants";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    return { title: "product not found | threadroom" };
  }

  return {
    title: `${product.name} | threadroom`,
    description: product.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  const hasDiscount =
    product.original_price && product.original_price > product.price;
  const discountPercentage = hasDiscount
    ? Math.round(
        ((product.original_price! - product.price) / product.original_price!) *
          100
      )
    : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Back link */}
      <Link
        href={ROUTES.HOME}
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        back to collection
      </Link>

      <div className="grid gap-8 lg:grid-cols-[400px_1fr] lg:gap-12 xl:gap-16">
        {/* Image gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductGallery
            images={product.images}
            productName={product.name}
          />
        </div>

        {/* Product info */}
        <div className="flex flex-col">
          {/* Brand */}
          <span className="text-sm text-muted-foreground">{product.brand}</span>

          {/* Name */}
          <h1 className="mt-1 text-2xl font-light tracking-tight md:text-3xl">
            {product.name}
          </h1>

          {/* Price */}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl">${product.price.toLocaleString()}</span>
            {hasDiscount && (
              <>
                <span className="text-lg text-muted-foreground line-through">
                  ${product.original_price?.toLocaleString()}
                </span>
                <span className="rounded bg-destructive px-2 py-0.5 text-xs text-destructive-foreground">
                  {discountPercentage}% off
                </span>
              </>
            )}
          </div>

          {/* Stock status */}
          <div className="mt-4 flex items-center gap-2">
            {product.in_stock ? (
              <>
                <Check className="h-4 w-4 text-green-500" />
                <span className="text-sm text-green-500">in stock</span>
              </>
            ) : (
              <>
                <X className="h-4 w-4 text-destructive" />
                <span className="text-sm text-destructive">out of stock</span>
              </>
            )}
          </div>

          {/* Color */}
          <div className="mt-6">
            <span className="text-sm text-muted-foreground">color</span>
            <p className="mt-1 text-sm">{product.color}</p>
          </div>

          {/* Sizes */}
          {product.sizes.length > 0 && (
            <div className="mt-6">
              <span className="text-sm text-muted-foreground">
                available sizes
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <span
                    key={size}
                    className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
                  >
                    {size}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div className="mt-8">
            <span className="text-sm text-muted-foreground">description</span>
            <p className="mt-2 leading-relaxed text-foreground/90">
              {product.description}
            </p>
          </div>

          {/* Details */}
          {product.details.length > 0 && (
            <div className="mt-6">
              <span className="text-sm text-muted-foreground">details</span>
              <ul className="mt-2 space-y-1.5">
                {product.details.map((detail, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm text-foreground/80"
                  >
                    <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-muted-foreground" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Category */}
          <div className="mt-6">
            <span className="text-sm text-muted-foreground">category</span>
            <p className="mt-1 text-sm">{product.category}</p>
          </div>

          {/* Inquire button */}
          <div className="mt-8">
            <InquiryButton productId={product.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
