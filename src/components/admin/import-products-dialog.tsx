"use client";

import * as React from "react";
import { Upload, FileSpreadsheet, Loader2, CheckCircle, XCircle, AlertCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui";
import { cn } from "@/lib/utils";

interface ImportResult {
  success: boolean;
  created: number;
  skipped: number;
  failed: number;
  duplicates: string[];
  errors: Array<{ row: number; errors: string[] }>;
  products: Array<{
    name: string;
    price: number;
    category: string;
    brand: string;
  }>;
  columnMapping: Record<string, string>;
  unmappedColumns: string[];
}

type ImportStep = "upload" | "processing" | "preview" | "publishing" | "complete";

export function ImportProductsDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<ImportStep>("upload");
  const [file, setFile] = React.useState<File | null>(null);
  const [result, setResult] = React.useState<ImportResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const resetState = () => {
    setStep("upload");
    setFile(null);
    setResult(null);
    setError(null);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      resetState();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const filename = selectedFile.name.toLowerCase();
    const validExtensions = [".csv", ".xlsx", ".xls"];
    const isValid = validExtensions.some(ext => filename.endsWith(ext));

    if (!isValid) {
      toast.error("Please upload a CSV or Excel file");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error("File too large. Maximum size is 5MB");
      return;
    }

    setFile(selectedFile);
    setError(null);
  };

  const handlePreview = async () => {
    if (!file) return;

    setStep("processing");
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("autoPublish", "false");

      const response = await fetch("/api/admin/import-products", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to process file");
      }

      setResult(data);
      setStep("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process file");
      setStep("upload");
    }
  };

  const handlePublish = async () => {
    if (!file) return;

    setStep("publishing");
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("autoPublish", "true");

      const response = await fetch("/api/admin/import-products", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to publish products");
      }

      setResult(data);
      setStep("complete");

      if (data.created > 0) {
        toast.success(`Successfully imported ${data.created} products`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish products");
      setStep("preview");
    }
  };

  const handleClose = () => {
    handleOpenChange(false);
    if (step === "complete") {
      router.refresh();
    }
  };

  const allErrors = result?.errors.flatMap(e => e.errors) || [];

  return (
    <>
      <Button variant="outline" className="gap-2" onClick={() => setOpen(true)}>
        <FileSpreadsheet className="h-4 w-4" />
        Import CSV/Excel
      </Button>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Products</DialogTitle>
            <DialogDescription>
              Upload a CSV or Excel file to bulk import products. Columns will be automatically mapped.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4">
            {/* Step: Upload */}
            {step === "upload" && (
              <div className="space-y-4">
                <div
                  className={cn(
                    "relative flex min-h-[180px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-8 transition-colors hover:border-muted-foreground",
                    file && "border-primary bg-primary/5"
                  )}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {file ? (
                    <>
                      <FileSpreadsheet className="h-12 w-12 text-primary" />
                      <p className="mt-4 text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                      >
                        Choose different file
                      </Button>
                    </>
                  ) : (
                    <>
                      <Upload className="h-12 w-12 text-muted-foreground" />
                      <p className="mt-4 text-sm font-medium">
                        Click to upload or drag and drop
                      </p>
                      <p className="text-xs text-muted-foreground">
                        CSV, XLSX, or XLS (max 5MB, 500 products)
                      </p>
                    </>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <div className="rounded-md bg-muted/50 p-4">
                  <p className="text-sm font-medium">Expected columns:</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    name, price, description, category, brand, color, sizes, image, in_stock
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Column names are matched automatically (e.g., &quot;Product Name&quot; → name)
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button onClick={handlePreview} disabled={!file}>
                    Preview Import
                  </Button>
                </div>
              </div>
            )}

            {/* Step: Processing */}
            {step === "processing" && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-sm font-medium">Processing file...</p>
                <p className="text-xs text-muted-foreground">
                  Mapping columns and validating data
                </p>
              </div>
            )}

            {/* Step: Preview */}
            {step === "preview" && result && (
              <div className="space-y-4">
                {/* Stats */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-md bg-green-500/10 px-3 py-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-green-500">
                      {result.products.length} valid
                    </span>
                  </div>
                  {result.failed > 0 && (
                    <div className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2">
                      <XCircle className="h-4 w-4 text-destructive" />
                      <span className="text-sm font-medium text-destructive">
                        {result.failed} failed
                      </span>
                    </div>
                  )}
                </div>

                {/* Column Mapping */}
                {Object.keys(result.columnMapping).length > 0 && (
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Column Mapping</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(result.columnMapping).map(([from, to]) => (
                        <div key={from} className="flex items-center gap-1 text-xs bg-muted px-2 py-1 rounded">
                          <span className="text-muted-foreground">{from}</span>
                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                          <span className="font-medium">{to}</span>
                        </div>
                      ))}
                    </div>
                    {result.unmappedColumns.length > 0 && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Ignored: {result.unmappedColumns.join(", ")}
                      </p>
                    )}
                  </div>
                )}

                {/* Errors */}
                {allErrors.length > 0 && (
                  <div className="rounded-md bg-destructive/10 p-3">
                    <p className="text-sm font-medium text-destructive">Validation Errors:</p>
                    <ul className="mt-1 list-inside list-disc text-xs text-destructive max-h-24 overflow-auto">
                      {allErrors.slice(0, 10).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {allErrors.length > 10 && (
                        <li>...and {allErrors.length - 10} more</li>
                      )}
                    </ul>
                  </div>
                )}

                {/* Products Table */}
                {result.products.length > 0 && (
                  <div className="max-h-[250px] overflow-auto rounded-md border border-border">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-muted/90 backdrop-blur-sm">
                        <tr>
                          <th className="px-3 py-2 text-left font-medium">Name</th>
                          <th className="px-3 py-2 text-left font-medium">Category</th>
                          <th className="px-3 py-2 text-left font-medium">Brand</th>
                          <th className="px-3 py-2 text-right font-medium">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {result.products.slice(0, 50).map((product, i) => (
                          <tr key={i} className="hover:bg-muted/30">
                            <td className="px-3 py-2 max-w-[150px] truncate">{product.name}</td>
                            <td className="px-3 py-2">{product.category}</td>
                            <td className="px-3 py-2">{product.brand}</td>
                            <td className="px-3 py-2 text-right">${product.price}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {result.products.length > 50 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground text-center border-t">
                        Showing 50 of {result.products.length} products
                      </div>
                    )}
                  </div>
                )}

                {error && (
                  <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={resetState}>
                    Back
                  </Button>
                  <Button onClick={handlePublish} disabled={result.products.length === 0}>
                    Publish {result.products.length} Products
                  </Button>
                </div>
              </div>
            )}

            {/* Step: Publishing */}
            {step === "publishing" && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-sm font-medium">Publishing products...</p>
                <p className="text-xs text-muted-foreground">
                  Checking duplicates and inserting to database
                </p>
              </div>
            )}

            {/* Step: Complete */}
            {step === "complete" && result && (
              <div className="space-y-4">
                <div className="flex flex-col items-center justify-center py-6">
                  <CheckCircle className="h-16 w-16 text-green-500" />
                  <p className="mt-4 text-lg font-medium">Import Complete</p>
                  <div className="mt-2 text-center text-sm text-muted-foreground">
                    <p>Created: {result.created} products</p>
                    {result.skipped > 0 && (
                      <p>Skipped: {result.skipped} duplicates</p>
                    )}
                    {result.failed > 0 && (
                      <p className="text-destructive">Failed: {result.failed} rows</p>
                    )}
                  </div>
                </div>

                {result.duplicates.length > 0 && (
                  <div className="rounded-md bg-yellow-500/10 p-3">
                    <p className="text-sm font-medium text-yellow-600">Skipped Duplicates:</p>
                    <p className="mt-1 text-xs text-yellow-600">
                      {result.duplicates.slice(0, 5).join(", ")}
                      {result.duplicates.length > 5 && ` ...and ${result.duplicates.length - 5} more`}
                    </p>
                  </div>
                )}

                <div className="flex justify-center">
                  <Button onClick={handleClose}>Done</Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
