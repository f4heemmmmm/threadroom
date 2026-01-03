"use client";

import * as React from "react";
import Image from "next/image";
import { Upload, Link, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { validateImageUrl } from "@/lib/security";

interface ImageInputProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

export function ImageInput({ value, onChange, disabled }: ImageInputProps) {
  const [mode, setMode] = React.useState<"url" | "upload">("url");
  const [isUploading, setIsUploading] = React.useState(false);
  const [urlInput, setUrlInput] = React.useState(value);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Sync urlInput with value prop
  React.useEffect(() => {
    setUrlInput(value);
  }, [value]);

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    setUrlInput(newUrl);

    // Only validate and propagate if URL is empty or valid (OWASP A03:2021)
    if (!newUrl.trim()) {
      onChange("");
      return;
    }

    const validation = validateImageUrl(newUrl);
    if (validation.isValid) {
      onChange(validation.sanitizedUrl);
    } else {
      // Show error but keep the input for user to fix
      toast.error(validation.error || "Invalid URL");
    }
  };

  // Validate image file by checking magic bytes (OWASP A03:2021 - Injection)
  const validateImageFile = async (file: File): Promise<boolean> => {
    const allowedSignatures: Record<string, number[][]> = {
      "image/jpeg": [[0xff, 0xd8, 0xff]],
      "image/png": [[0x89, 0x50, 0x4e, 0x47]],
      "image/gif": [[0x47, 0x49, 0x46, 0x38]],
      "image/webp": [[0x52, 0x49, 0x46, 0x46]], // RIFF header (WEBP uses RIFF container)
    };

    const buffer = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buffer);

    for (const [mimeType, signatures] of Object.entries(allowedSignatures)) {
      for (const signature of signatures) {
        if (signature.every((byte, index) => bytes[index] === byte)) {
          // Additional check for WEBP: verify WEBP marker after RIFF
          if (mimeType === "image/webp") {
            const webpMarker = [0x57, 0x45, 0x42, 0x50]; // "WEBP"
            if (!webpMarker.every((byte, index) => bytes[8 + index] === byte)) {
              continue;
            }
          }
          return true;
        }
      }
    }

    return false;
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate MIME type first (can be spoofed, but quick check)
    if (!file.type.startsWith("image/")) {
      toast.error("please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("image must be less than 5MB");
      return;
    }

    // Validate actual file content via magic bytes (prevents MIME spoofing)
    const isValidImage = await validateImageFile(file);
    if (!isValidImage) {
      toast.error("invalid image file. please use JPG, PNG, GIF, or WEBP");
      return;
    }

    setIsUploading(true);

    try {
      const supabase = createClient();

      // Generate unique filename
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `products/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("images")
        .getPublicUrl(filePath);

      onChange(publicUrl);
      setUrlInput(publicUrl);
      toast.success("image uploaded successfully");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("failed to upload image. make sure storage bucket 'images' exists.");
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleClear = () => {
    onChange("");
    setUrlInput("");
  };

  return (
    <div className="space-y-3">
      {/* Mode toggle */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant={mode === "url" ? "default" : "outline"}
          size="sm"
          onClick={() => setMode("url")}
          disabled={disabled || isUploading}
          className="gap-2"
        >
          <Link className="h-4 w-4" />
          paste url
        </Button>
        <Button
          type="button"
          variant={mode === "upload" ? "default" : "outline"}
          size="sm"
          onClick={() => setMode("upload")}
          disabled={disabled || isUploading}
          className="gap-2"
        >
          <Upload className="h-4 w-4" />
          upload
        </Button>
      </div>

      {/* Input based on mode */}
      {mode === "url" ? (
        <Input
          type="url"
          value={urlInput}
          onChange={handleUrlChange}
          placeholder="https://example.com/image.jpg"
          disabled={disabled || isUploading}
        />
      ) : (
        <div
          className={cn(
            "relative flex min-h-[100px] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-border bg-input p-4 transition-colors hover:border-muted-foreground",
            (disabled || isUploading) && "cursor-not-allowed opacity-50"
          )}
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            disabled={disabled || isUploading}
            className="hidden"
          />
          {isUploading ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">uploading...</p>
            </>
          ) : (
            <>
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                click to upload or drag and drop
              </p>
              <p className="text-xs text-muted-foreground">
                PNG, JPG, WEBP up to 5MB
              </p>
            </>
          )}
        </div>
      )}

      {/* Preview */}
      {value && (
        <div className="relative">
          <div className="relative aspect-square w-32 overflow-hidden rounded-md border border-border bg-muted">
            <Image
              src={value}
              alt="Preview"
              fill
              className="object-cover"
              sizes="128px"
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute -right-2 -top-2 h-6 w-6"
            onClick={handleClear}
            disabled={disabled || isUploading}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
