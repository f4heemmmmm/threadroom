/**
 * Deterministic CSV/Excel column mapping for product imports.
 * Schema-driven approach with zero AI dependency.
 */

import { validateImageUrl, validateNumber } from "@/lib/security";
import { PLACEHOLDER_IMAGE } from "@/constants";

// ============================================================================
// SCHEMA DEFINITION
// ============================================================================

export interface ProductSchema {
  name: string;
  price: number;
  original_price: number | null;
  image: string;
  images: string[];
  description: string;
  details: string[];
  category: string;
  brand: string;
  color: string;
  sizes: string[];
  in_stock: boolean;
  featured: boolean;
}

export interface ValidationResult {
  valid: boolean;
  product?: ProductSchema;
  errors: string[];
}

export interface MappingResult {
  mappedColumn: string | null;
  confidence: "exact" | "normalized" | "alias" | "none";
}

// ============================================================================
// COLUMN MAPPING CONFIGURATION
// ============================================================================

// Canonical field names with their aliases (prioritized order)
const COLUMN_ALIASES: Record<keyof ProductSchema, string[]> = {
  name: [
    "name", "product_name", "productname", "title", "product_title",
    "item_name", "itemname", "product", "item"
  ],
  price: [
    "price", "sale_price", "saleprice", "current_price", "currentprice",
    "cost", "amount", "selling_price", "sellingprice", "unit_price"
  ],
  original_price: [
    "original_price", "originalprice", "msrp", "rrp", "list_price",
    "listprice", "regular_price", "regularprice", "was_price", "compare_price"
  ],
  image: [
    "image", "image_url", "imageurl", "main_image", "mainimage",
    "photo", "photo_url", "picture", "picture_url", "img", "img_url"
  ],
  images: [
    "images", "image_urls", "imageurls", "gallery", "photos",
    "pictures", "additional_images", "additionalimages"
  ],
  description: [
    "description", "desc", "product_description", "productdescription",
    "details", "about", "summary", "info", "product_info"
  ],
  details: [
    "details", "product_details", "productdetails", "features",
    "specifications", "specs", "bullet_points", "bulletpoints"
  ],
  category: [
    "category", "cat", "product_category", "productcategory", "type",
    "product_type", "producttype", "department", "class", "group"
  ],
  brand: [
    "brand", "brand_name", "brandname", "manufacturer", "maker",
    "vendor", "supplier", "label", "designer"
  ],
  color: [
    "color", "colour", "product_color", "productcolor", "shade",
    "hue", "main_color", "maincolor", "primary_color"
  ],
  sizes: [
    "sizes", "size", "available_sizes", "availablesizes", "size_options",
    "sizeoptions", "variants", "size_range", "sizerange"
  ],
  in_stock: [
    "in_stock", "instock", "available", "stock", "inventory",
    "is_available", "isavailable", "stock_status", "stockstatus"
  ],
  featured: [
    "featured", "is_featured", "isfeatured", "highlight", "promoted",
    "bestseller", "best_seller", "popular", "recommended"
  ],
};

// Valid categories with aliases for normalization
const CATEGORY_MAPPING: Record<string, string> = {
  // Outerwear
  outerwear: "outerwear",
  jacket: "outerwear",
  jackets: "outerwear",
  coat: "outerwear",
  coats: "outerwear",
  blazer: "outerwear",
  blazers: "outerwear",
  parka: "outerwear",
  parkas: "outerwear",
  // Tops
  tops: "tops",
  top: "tops",
  shirt: "tops",
  shirts: "tops",
  blouse: "tops",
  blouses: "tops",
  tshirt: "tops",
  "t-shirt": "tops",
  tee: "tops",
  tank: "tops",
  polo: "tops",
  // Bottoms
  bottoms: "bottoms",
  bottom: "bottoms",
  pants: "bottoms",
  pant: "bottoms",
  trousers: "bottoms",
  trouser: "bottoms",
  jeans: "bottoms",
  jean: "bottoms",
  shorts: "bottoms",
  short: "bottoms",
  skirt: "bottoms",
  skirts: "bottoms",
  // Knitwear
  knitwear: "knitwear",
  knit: "knitwear",
  sweater: "knitwear",
  sweaters: "knitwear",
  cardigan: "knitwear",
  cardigans: "knitwear",
  pullover: "knitwear",
  jumper: "knitwear",
  hoodie: "knitwear",
  hoodies: "knitwear",
  // Footwear
  footwear: "footwear",
  shoes: "footwear",
  shoe: "footwear",
  boots: "footwear",
  boot: "footwear",
  sneakers: "footwear",
  sneaker: "footwear",
  sandals: "footwear",
  sandal: "footwear",
  loafers: "footwear",
  loafer: "footwear",
};

const VALID_CATEGORIES = ["outerwear", "tops", "bottoms", "knitwear", "footwear"];

// ============================================================================
// NORMALIZATION UTILITIES
// ============================================================================

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .trim()
    .replace(/[\s\-_]+/g, "_")  // Normalize separators
    .replace(/[^a-z0-9_]/g, ""); // Remove special chars
}

function parseBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const lower = value.toLowerCase().trim();
    return ["true", "yes", "1", "y", "on", "available", "in stock"].includes(lower);
  }
  return false;
}

function parseNumber(value: unknown): number | null {
  if (typeof value === "number" && !isNaN(value)) return value;
  if (typeof value === "string") {
    // Remove currency symbols and commas
    const cleaned = value.replace(/[$£€¥,\s]/g, "").trim();
    const num = parseFloat(cleaned);
    if (!isNaN(num) && isFinite(num)) return num;
  }
  return null;
}

function parseArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(v => String(v).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    // Split by comma, semicolon, or pipe
    return value
      .split(/[,;|]/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeCategory(value: unknown): string | null {
  if (!value) return null;
  const str = String(value).toLowerCase().trim().replace(/[\s\-_]+/g, "");
  return CATEGORY_MAPPING[str] || null;
}

// ============================================================================
// COLUMN MAPPER
// ============================================================================

export function mapColumnToField(header: string): MappingResult {
  const normalized = normalizeHeader(header);

  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    // Check exact match first
    if (aliases[0] === header.toLowerCase().trim()) {
      return { mappedColumn: field, confidence: "exact" };
    }

    // Check normalized match
    for (const alias of aliases) {
      if (alias === normalized || alias.replace(/_/g, "") === normalized.replace(/_/g, "")) {
        return {
          mappedColumn: field,
          confidence: alias === aliases[0] ? "normalized" : "alias"
        };
      }
    }
  }

  return { mappedColumn: null, confidence: "none" };
}

export function buildColumnMapping(headers: string[]): Map<string, keyof ProductSchema> {
  const mapping = new Map<string, keyof ProductSchema>();
  const usedFields = new Set<string>();

  // Sort headers by mapping confidence to prioritize better matches
  const headerMappings = headers.map(header => ({
    header,
    ...mapColumnToField(header)
  }));

  // First pass: exact matches
  for (const { header, mappedColumn, confidence } of headerMappings) {
    if (mappedColumn && confidence === "exact" && !usedFields.has(mappedColumn)) {
      mapping.set(header, mappedColumn as keyof ProductSchema);
      usedFields.add(mappedColumn);
    }
  }

  // Second pass: normalized/alias matches
  for (const { header, mappedColumn, confidence } of headerMappings) {
    if (mappedColumn && confidence !== "exact" && confidence !== "none" &&
        !usedFields.has(mappedColumn) && !mapping.has(header)) {
      mapping.set(header, mappedColumn as keyof ProductSchema);
      usedFields.add(mappedColumn);
    }
  }

  return mapping;
}

// ============================================================================
// ROW TRANSFORMER
// ============================================================================

export function transformRow(
  row: Record<string, unknown>,
  columnMapping: Map<string, keyof ProductSchema>,
  rowIndex: number
): ValidationResult {
  const errors: string[] = [];
  const rowNum = rowIndex + 2; // +2 for 1-indexed + header row

  // Extract mapped values
  const mapped: Partial<Record<keyof ProductSchema, unknown>> = {};
  for (const [csvColumn, schemaField] of columnMapping) {
    if (row[csvColumn] !== undefined && row[csvColumn] !== "") {
      mapped[schemaField] = row[csvColumn];
    }
  }

  // ---- NAME (required) ----
  const name = mapped.name ? String(mapped.name).trim().toLowerCase() : "";
  if (!name) {
    errors.push(`Row ${rowNum}: Missing product name`);
  }

  // ---- PRICE (required) ----
  const priceRaw = parseNumber(mapped.price);
  const priceValidation = validateNumber(priceRaw ?? NaN, { min: 0.01, max: 1000000 });
  if (!priceValidation.isValid) {
    errors.push(`Row ${rowNum}: Invalid or missing price`);
  }
  const price = priceValidation.value;

  // ---- ORIGINAL PRICE (optional) ----
  let original_price: number | null = null;
  if (mapped.original_price !== undefined) {
    const origPriceRaw = parseNumber(mapped.original_price);
    if (origPriceRaw !== null) {
      const origValidation = validateNumber(origPriceRaw, { min: 0, max: 1000000 });
      if (origValidation.isValid) {
        original_price = origValidation.value;
      }
    }
  }

  // ---- CATEGORY (required) ----
  const category = normalizeCategory(mapped.category);
  if (!category || !VALID_CATEGORIES.includes(category)) {
    errors.push(`Row ${rowNum}: Invalid or missing category "${mapped.category || ""}"`);
  }

  // ---- BRAND (required) ----
  const brand = mapped.brand ? String(mapped.brand).trim().toLowerCase() : "";
  if (!brand) {
    errors.push(`Row ${rowNum}: Missing brand`);
  }

  // ---- COLOR (required) ----
  const color = mapped.color ? String(mapped.color).trim().toLowerCase() : "";
  if (!color) {
    errors.push(`Row ${rowNum}: Missing color`);
  }

  // ---- DESCRIPTION (required) ----
  let description = mapped.description ? String(mapped.description).trim() : "";
  if (!description && name) {
    // Auto-generate minimal description
    description = `${brand || "Quality"} ${name}${color ? ` in ${color}` : ""}`;
  }
  if (!description) {
    errors.push(`Row ${rowNum}: Missing description`);
  }

  // ---- IMAGE (optional, has fallback) ----
  let image: string = PLACEHOLDER_IMAGE;
  if (mapped.image) {
    const imageStr = String(mapped.image).trim();
    if (imageStr) {
      const imgValidation = validateImageUrl(imageStr);
      if (imgValidation.isValid && imgValidation.sanitizedUrl) {
        image = imgValidation.sanitizedUrl;
      }
    }
  }

  // ---- IMAGES (optional) ----
  let images = parseArray(mapped.images);
  if (images.length === 0) {
    images = [image];
  }

  // ---- DETAILS (optional) ----
  const details = parseArray(mapped.details);

  // ---- SIZES (optional) ----
  const sizes = parseArray(mapped.sizes).map(s => s.toUpperCase());

  // ---- IN_STOCK (optional, default true) ----
  const in_stock = mapped.in_stock !== undefined ? parseBoolean(mapped.in_stock) : true;

  // ---- FEATURED (optional, default false) ----
  const featured = mapped.featured !== undefined ? parseBoolean(mapped.featured) : false;

  // Return result
  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    product: {
      name,
      price,
      original_price,
      image,
      images,
      description,
      details,
      category: category!,
      brand,
      color,
      sizes,
      in_stock,
      featured,
    },
  };
}

// ============================================================================
// BATCH PROCESSOR
// ============================================================================

export interface BatchResult {
  valid: ProductSchema[];
  invalid: Array<{ row: number; errors: string[] }>;
  columnMapping: Record<string, string>;
  unmappedColumns: string[];
}

export function processRows(
  rows: Record<string, unknown>[],
  headers: string[]
): BatchResult {
  const columnMapping = buildColumnMapping(headers);
  const mappingRecord: Record<string, string> = {};
  const unmappedColumns: string[] = [];

  // Build mapping info for response
  for (const header of headers) {
    const mapped = columnMapping.get(header);
    if (mapped) {
      mappingRecord[header] = mapped;
    } else {
      unmappedColumns.push(header);
    }
  }

  const valid: ProductSchema[] = [];
  const invalid: Array<{ row: number; errors: string[] }> = [];

  for (let i = 0; i < rows.length; i++) {
    const result = transformRow(rows[i], columnMapping, i);
    if (result.valid && result.product) {
      valid.push(result.product);
    } else {
      invalid.push({ row: i + 2, errors: result.errors }); // +2 for header + 1-indexed
    }
  }

  return { valid, invalid, columnMapping: mappingRecord, unmappedColumns };
}
