import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/server";
import { processRows, type ProductSchema, type BatchResult } from "@/lib/import/product-mapper";

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  maxFileSize: 5 * 1024 * 1024,  // 5MB
  maxRows: 500,                   // Max products per import
  batchInsertSize: 50,            // Rows per database insert
  validExtensions: [".csv", ".xlsx", ".xls"],
} as const;

// ============================================================================
// TYPES
// ============================================================================

interface ImportResponse {
  success: boolean;
  created: number;
  skipped: number;
  failed: number;
  duplicates: string[];
  errors: Array<{ row: number; errors: string[] }>;
  products: Array<{ name: string; price: number; category: string; brand: string }>;
  columnMapping: Record<string, string>;
  unmappedColumns: string[];
}

// ============================================================================
// FILE PARSER (Streaming-ready)
// ============================================================================

function parseFileToRows(buffer: Buffer): {
  headers: string[];
  rows: Record<string, unknown>[];
} {
  const workbook = XLSX.read(buffer, {
    type: "buffer",
    cellDates: true,
    cellNF: false,
    cellText: false,
  });

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("No sheets found in file");
  }

  const sheet = workbook.Sheets[sheetName];

  // Get headers from first row
  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1");
  const headers: string[] = [];

  for (let col = range.s.c; col <= range.e.c; col++) {
    const cell = sheet[XLSX.utils.encode_cell({ r: range.s.r, c: col })];
    headers.push(cell ? String(cell.v).trim() : `Column${col + 1}`);
  }

  // Parse rows with headers
  const rows = XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false, // Get formatted strings
  }) as Record<string, unknown>[];

  return { headers, rows };
}

// ============================================================================
// DEDUPLICATION
// ============================================================================

async function checkExistingProducts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  products: ProductSchema[]
): Promise<Set<string>> {
  // Batch query existing products
  const names = [...new Set(products.map(p => p.name))];
  const brands = [...new Set(products.map(p => p.brand))];

  const { data: existing } = await supabase
    .from("products")
    .select("name, brand")
    .in("name", names)
    .in("brand", brands);

  const existingKeys = new Set(
    (existing || []).map(p => `${p.name}|${p.brand}`)
  );

  return existingKeys;
}

// ============================================================================
// BATCH INSERT
// ============================================================================

async function batchInsertProducts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  products: ProductSchema[]
): Promise<{ inserted: number; errors: string[] }> {
  const errors: string[] = [];
  let inserted = 0;

  // Process in batches
  for (let i = 0; i < products.length; i += CONFIG.batchInsertSize) {
    const batch = products.slice(i, i + CONFIG.batchInsertSize);

    const { data, error } = await supabase
      .from("products")
      .insert(batch)
      .select("id");

    if (error) {
      errors.push(`Batch ${Math.floor(i / CONFIG.batchInsertSize) + 1}: ${error.message}`);
    } else {
      inserted += data?.length || 0;
    }
  }

  return { inserted, errors };
}

// ============================================================================
// MAIN HANDLER
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    // ---- AUTHENTICATION ----
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    // ---- FILE VALIDATION ----
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const autoPublish = formData.get("autoPublish") === "true";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const filename = file.name.toLowerCase();
    const hasValidExtension = CONFIG.validExtensions.some(ext => filename.endsWith(ext));

    if (!hasValidExtension) {
      return NextResponse.json(
        { error: `Invalid file type. Supported: ${CONFIG.validExtensions.join(", ")}` },
        { status: 400 }
      );
    }

    if (file.size > CONFIG.maxFileSize) {
      return NextResponse.json(
        { error: `File too large. Maximum: ${CONFIG.maxFileSize / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    // ---- PARSE FILE ----
    const buffer = Buffer.from(await file.arrayBuffer());
    const { headers, rows } = parseFileToRows(buffer);

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "File is empty or has no data rows" },
        { status: 400 }
      );
    }

    if (rows.length > CONFIG.maxRows) {
      return NextResponse.json(
        { error: `Too many rows (${rows.length}). Maximum: ${CONFIG.maxRows}` },
        { status: 400 }
      );
    }

    // ---- PROCESS WITH DETERMINISTIC MAPPER ----
    const result: BatchResult = processRows(rows, headers);

    // ---- BUILD RESPONSE ----
    const response: ImportResponse = {
      success: true,
      created: 0,
      skipped: 0,
      failed: result.invalid.length,
      duplicates: [],
      errors: result.invalid,
      products: result.valid.map(p => ({
        name: p.name,
        price: p.price,
        category: p.category,
        brand: p.brand,
      })),
      columnMapping: result.columnMapping,
      unmappedColumns: result.unmappedColumns,
    };

    // ---- CHECK DUPLICATES & INSERT ----
    if (autoPublish && result.valid.length > 0) {
      // Check for existing products (deduplication)
      const existingKeys = await checkExistingProducts(supabase, result.valid);

      const toInsert: ProductSchema[] = [];
      const duplicates: string[] = [];

      for (const product of result.valid) {
        const key = `${product.name}|${product.brand}`;
        if (existingKeys.has(key)) {
          duplicates.push(`${product.name} (${product.brand})`);
        } else {
          toInsert.push(product);
        }
      }

      response.duplicates = duplicates;
      response.skipped = duplicates.length;

      // Batch insert non-duplicate products
      if (toInsert.length > 0) {
        const insertResult = await batchInsertProducts(supabase, toInsert);
        response.created = insertResult.inserted;

        if (insertResult.errors.length > 0) {
          response.errors.push(
            ...insertResult.errors.map(e => ({ row: -1, errors: [e] }))
          );
        }
      }
    }

    response.success = response.failed === 0 || response.created > 0;

    return NextResponse.json(response);
  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Import failed" },
      { status: 500 }
    );
  }
}
