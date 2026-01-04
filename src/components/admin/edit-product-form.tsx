"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea } from "@/components/ui";
import { updateProduct, type UpdateProductInput } from "@/lib/actions/products";
import { BackLink } from "./back-link";
import { MultiImageInput } from "./multi-image-input";
import { ROUTES, PLACEHOLDER_IMAGE } from "@/constants";
import { toast } from "sonner";
import type { Product } from "@/types";

interface EditProductFormProps {
  product: Product;
}

export function EditProductForm({ product }: EditProductFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  // Initialize with existing images, or fallback to single image
  const [images, setImages] = React.useState<string[]>(
    product.images && product.images.length > 0 ? product.images : [product.image]
  );
  const [coverIndex, setCoverIndex] = React.useState(0);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);

    // Determine cover image and ordered images array
    const coverImage = images.length > 0 ? images[coverIndex] : PLACEHOLDER_IMAGE;
    const orderedImages =
      images.length > 0
        ? [coverImage, ...images.filter((_, i) => i !== coverIndex)]
        : [];

    const input: UpdateProductInput = {
      name: formData.get("name") as string,
      price: parseFloat(formData.get("price") as string),
      original_price: formData.get("original_price")
        ? parseFloat(formData.get("original_price") as string)
        : null,
      image: coverImage,
      images: orderedImages,
      description: formData.get("description") as string,
      category: formData.get("category") as string,
      brand: formData.get("brand") as string,
      color: formData.get("color") as string,
      sizes: (formData.get("sizes") as string)
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
      details: (formData.get("details") as string)
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      in_stock: true,
      featured: formData.get("featured") === "on",
    };

    const result = await updateProduct(product.id, input);

    setIsSubmitting(false);

    if (result.success) {
      toast.success("product updated successfully");
      router.push(ROUTES.ADMIN.PRODUCTS);
    } else {
      setError(result.error || "failed to update product");
    }
  };

  return (
    <div className="space-y-6">
      <BackLink href={ROUTES.ADMIN.PRODUCTS} label="products" />

      <div>
        <h1 className="text-2xl font-light tracking-tight">edit product</h1>
        <p className="text-sm text-muted-foreground">
          update the details below to modify this product
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm text-muted-foreground">
              product name *
            </label>
            <Input
              id="name"
              name="name"
              placeholder="e.g. cashmere sweater"
              defaultValue={product.name}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="brand" className="text-sm text-muted-foreground">
              brand *
            </label>
            <Input
              id="brand"
              name="brand"
              placeholder="e.g. the row"
              defaultValue={product.brand}
              required
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor="price" className="text-sm text-muted-foreground">
              price ($) *
            </label>
            <Input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              defaultValue={product.price}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="original_price" className="text-sm text-muted-foreground">
              original price ($)
            </label>
            <Input
              id="original_price"
              name="original_price"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              defaultValue={product.original_price ?? ""}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="category" className="text-sm text-muted-foreground">
              category *
            </label>
            <Input
              id="category"
              name="category"
              placeholder="e.g. outerwear"
              defaultValue={product.category}
              required
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="color" className="text-sm text-muted-foreground">
              color *
            </label>
            <Input
              id="color"
              name="color"
              placeholder="e.g. navy"
              defaultValue={product.color}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="sizes" className="text-sm text-muted-foreground">
              sizes (comma separated)
            </label>
            <Input
              id="sizes"
              name="sizes"
              placeholder="e.g. S, M, L, XL"
              defaultValue={product.sizes.join(", ")}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm text-muted-foreground">
            images (optional)
          </label>
          <MultiImageInput
            images={images}
            coverIndex={coverIndex}
            onChange={(newImages, newCoverIndex) => {
              setImages(newImages);
              setCoverIndex(newCoverIndex);
            }}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm text-muted-foreground">
            description *
          </label>
          <Textarea
            id="description"
            name="description"
            placeholder="describe the product..."
            rows={3}
            defaultValue={product.description}
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="details" className="text-sm text-muted-foreground">
            details (one per line)
          </label>
          <Textarea
            id="details"
            name="details"
            placeholder={"100% Cotton\nMade in Italy\nMachine washable"}
            rows={3}
            defaultValue={product.details.join("\n")}
            disabled={isSubmitting}
          />
        </div>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              name="featured"
              className="h-4 w-4 rounded border-border bg-input"
              defaultChecked={product.featured}
              disabled={isSubmitting}
            />
            featured product
          </label>
        </div>

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(ROUTES.ADMIN.PRODUCTS)}
            disabled={isSubmitting}
          >
            cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "saving..." : "save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
