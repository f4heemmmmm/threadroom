"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ROUTES } from "@/constants";
import { validateImageUrl, validateNumber } from "@/lib/security";
import type { Product } from "@/types";

export async function getProducts(): Promise<Product[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching products:", error);
    return [];
  }

  return data ?? [];
}

// Filter options for the shop page
export interface ProductFilters {
  categories?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price-asc" | "price-desc";
}

export interface FilterOptions {
  categories: string[];
  priceRange: { min: number; max: number };
}

export async function getFilterOptions(): Promise<FilterOptions> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("category, price");

  if (error) {
    console.error("Error fetching filter options:", error);
    return {
      categories: [],
      priceRange: { min: 0, max: 10000 },
    };
  }

  const products = data ?? [];

  // Extract unique categories
  const categories = [...new Set(products.map((p) => p.category))].sort();

  const prices = products.map((p) => p.price);
  const priceRange = {
    min: prices.length > 0 ? Math.floor(Math.min(...prices)) : 0,
    max: prices.length > 0 ? Math.ceil(Math.max(...prices)) : 10000,
  };

  return { categories, priceRange };
}

export async function getFilteredProducts(
  filters: ProductFilters
): Promise<Product[]> {
  const supabase = await createClient();

  let query = supabase.from("products").select("*");

  // Apply category filter
  if (filters.categories && filters.categories.length > 0) {
    query = query.in("category", filters.categories);
  }

  // Apply price range
  if (filters.minPrice !== undefined) {
    query = query.gte("price", filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    query = query.lte("price", filters.maxPrice);
  }

  // Apply sorting
  switch (filters.sort) {
    case "price-asc":
      query = query.order("price", { ascending: true });
      break;
    case "price-desc":
      query = query.order("price", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching filtered products:", error);
    return [];
  }

  return data ?? [];
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("featured", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching featured products:", error);
    return [];
  }

  return data ?? [];
}

export async function getProductsByCategory(category: string): Promise<Product[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("category", category)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching products:", error);
    return [];
  }

  return data ?? [];
}

export interface CreateProductInput {
  name: string;
  price: number;
  original_price?: number | null;
  image: string;
  images?: string[];
  description: string;
  details?: string[];
  category: string;
  brand: string;
  color: string;
  sizes?: string[];
  in_stock?: boolean;
  featured?: boolean;
}

export async function createProduct(
  input: CreateProductInput
): Promise<{ success: boolean; error?: string; product?: Product }> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);

  if (!admin) {
    return { success: false, error: "Unauthorized: Admin access required" };
  }

  // Validate required fields
  if (!input.name?.trim()) {
    return { success: false, error: "Product name is required" };
  }
  if (!input.price || input.price <= 0) {
    return { success: false, error: "Valid price is required" };
  }
  if (!input.category?.trim()) {
    return { success: false, error: "Category is required" };
  }
  if (!input.brand?.trim()) {
    return { success: false, error: "Brand is required" };
  }
  if (!input.color?.trim()) {
    return { success: false, error: "Color is required" };
  }
  if (!input.description?.trim()) {
    return { success: false, error: "Description is required" };
  }
  // Validate image URL (OWASP A03:2021 - Injection / SSRF prevention)
  const imageValidation = validateImageUrl(input.image);
  if (!imageValidation.isValid) {
    return { success: false, error: imageValidation.error || "Invalid image URL" };
  }
  if (!imageValidation.sanitizedUrl) {
    return { success: false, error: "Image URL is required" };
  }

  // Validate all images in the array if provided (OWASP A03:2021)
  if (input.images && input.images.length > 0) {
    for (let i = 0; i < input.images.length; i++) {
      const imgValidation = validateImageUrl(input.images[i]);
      if (!imgValidation.isValid) {
        return { success: false, error: `Invalid image URL at position ${i + 1}: ${imgValidation.error}` };
      }
    }
  }

  // Validate price is a valid number (OWASP A03:2021)
  const priceValidation = validateNumber(input.price, { min: 0.01, max: 1000000 });
  if (!priceValidation.isValid) {
    return { success: false, error: "Invalid price value" };
  }

  // Validate original_price if provided
  if (input.original_price !== undefined && input.original_price !== null) {
    const originalPriceValidation = validateNumber(input.original_price, { min: 0, max: 1000000 });
    if (!originalPriceValidation.isValid) {
      return { success: false, error: "Invalid original price value" };
    }
  }

  const { data, error } = await supabase
    .from("products")
    .insert({
      name: input.name.trim().toLowerCase(),
      price: priceValidation.value,
      original_price: input.original_price || null,
      image: imageValidation.sanitizedUrl,
      images: input.images || [imageValidation.sanitizedUrl],
      description: input.description.trim(),
      details: input.details || [],
      category: input.category.trim().toLowerCase(),
      brand: input.brand.trim().toLowerCase(),
      color: input.color.trim().toLowerCase(),
      sizes: input.sizes || [],
      in_stock: input.in_stock ?? true,
      featured: input.featured ?? false,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating product:", error);
    return { success: false, error: error.message };
  }

  revalidatePath(ROUTES.HOME);
  revalidatePath(ROUTES.ADMIN.PRODUCTS);

  return { success: true, product: data };
}

export async function getProductById(id: string): Promise<Product | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching product:", error);
    return null;
  }

  return data;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export async function updateProduct(
  productId: string,
  input: UpdateProductInput
): Promise<{ success: boolean; error?: string; product?: Product }> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);

  if (!admin) {
    return { success: false, error: "Unauthorized: Admin access required" };
  }

  // Build update object with only provided fields
  const updateData: Record<string, unknown> = {};

  if (input.name !== undefined) {
    if (!input.name.trim()) {
      return { success: false, error: "Product name is required" };
    }
    updateData.name = input.name.trim().toLowerCase();
  }
  if (input.price !== undefined) {
    // Validate price is a valid number (OWASP A03:2021)
    const priceValidation = validateNumber(input.price, { min: 0.01, max: 1000000 });
    if (!priceValidation.isValid) {
      return { success: false, error: "Invalid price value" };
    }
    updateData.price = priceValidation.value;
  }
  if (input.original_price !== undefined) {
    if (input.original_price !== null) {
      const originalPriceValidation = validateNumber(input.original_price, { min: 0, max: 1000000 });
      if (!originalPriceValidation.isValid) {
        return { success: false, error: "Invalid original price value" };
      }
      updateData.original_price = originalPriceValidation.value;
    } else {
      updateData.original_price = null;
    }
  }
  if (input.image !== undefined) {
    // Validate image URL (OWASP A03:2021 - Injection / SSRF prevention)
    const imageValidation = validateImageUrl(input.image);
    if (!imageValidation.isValid) {
      return { success: false, error: imageValidation.error || "Invalid image URL" };
    }
    if (!imageValidation.sanitizedUrl) {
      return { success: false, error: "Image URL is required" };
    }
    updateData.image = imageValidation.sanitizedUrl;
  }
  if (input.images !== undefined) {
    // Validate all images in the array (OWASP A03:2021)
    if (input.images.length > 0) {
      for (let i = 0; i < input.images.length; i++) {
        const imgValidation = validateImageUrl(input.images[i]);
        if (!imgValidation.isValid) {
          return { success: false, error: `Invalid image URL at position ${i + 1}: ${imgValidation.error}` };
        }
      }
    }
    updateData.images = input.images;
  }
  if (input.description !== undefined) {
    if (!input.description.trim()) {
      return { success: false, error: "Description is required" };
    }
    updateData.description = input.description.trim();
  }
  if (input.details !== undefined) {
    updateData.details = input.details;
  }
  if (input.category !== undefined) {
    if (!input.category.trim()) {
      return { success: false, error: "Category is required" };
    }
    updateData.category = input.category.trim().toLowerCase();
  }
  if (input.brand !== undefined) {
    if (!input.brand.trim()) {
      return { success: false, error: "Brand is required" };
    }
    updateData.brand = input.brand.trim().toLowerCase();
  }
  if (input.color !== undefined) {
    if (!input.color.trim()) {
      return { success: false, error: "Color is required" };
    }
    updateData.color = input.color.trim().toLowerCase();
  }
  if (input.sizes !== undefined) {
    updateData.sizes = input.sizes;
  }
  if (input.in_stock !== undefined) {
    updateData.in_stock = input.in_stock;
  }
  if (input.featured !== undefined) {
    updateData.featured = input.featured;
  }

  if (Object.keys(updateData).length === 0) {
    return { success: false, error: "No fields to update" };
  }

  const { data, error } = await supabase
    .from("products")
    .update(updateData)
    .eq("id", productId)
    .select()
    .single();

  if (error) {
    console.error("Error updating product:", error);
    return { success: false, error: error.message };
  }

  revalidatePath(ROUTES.HOME);
  revalidatePath(ROUTES.ADMIN.PRODUCTS);
  revalidatePath(`${ROUTES.ADMIN.PRODUCTS}/${productId}`);

  return { success: true, product: data };
}

export async function deleteProduct(
  productId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);

  if (!admin) {
    return { success: false, error: "Unauthorized: Admin access required" };
  }

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);

  if (error) {
    console.error("Error deleting product:", error);
    return { success: false, error: error.message };
  }

  // Revalidate all affected paths
  // Note: Conversations for this product are automatically deleted via CASCADE
  revalidatePath(ROUTES.HOME);
  revalidatePath(ROUTES.SHOP);
  revalidatePath(ROUTES.ADMIN.PRODUCTS);
  revalidatePath(ROUTES.CHAT);
  revalidatePath(ROUTES.ADMIN.CHATS);
  revalidatePath(`/product/${productId}`);

  return { success: true };
}
