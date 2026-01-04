"use client";

import * as React from "react";
import Image from "next/image";
import { Upload, Link, X, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { validateImageUrl } from "@/lib/security";

interface MultiImageInputProps {
  images: string[];
  coverIndex: number;
  onChange: (images: string[], coverIndex: number) => void;
  disabled?: boolean;
  maxImages?: number;
}

const MAX_IMAGES_DEFAULT = 10;

export function MultiImageInput({
  images,
  coverIndex,
  onChange,
  disabled,
  maxImages = MAX_IMAGES_DEFAULT,
}: MultiImageInputProps) {
  const [mode, setMode] = React.useState<"url" | "upload">("url");
  const [isUploading, setIsUploading] = React.useState(false);
  const [urlInput, setUrlInput] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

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

  const addImage = (url: string) => {
    if (images.length >= maxImages) {
      toast.error(`maximum ${maxImages} images allowed`);
      return;
    }
    const newImages = [...images, url];
    // If this is the first image, it becomes the cover
    const newCoverIndex = images.length === 0 ? 0 : coverIndex;
    onChange(newImages, newCoverIndex);
  };

  const handleUrlSubmit = () => {
    if (!urlInput.trim()) {
      toast.error("please enter an image URL");
      return;
    }

    const validation = validateImageUrl(urlInput);
    if (validation.isValid && validation.sanitizedUrl) {
      addImage(validation.sanitizedUrl);
      setUrlInput("");
    } else {
      toast.error(validation.error || "invalid URL");
    }
  };

  const handleUrlKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleUrlSubmit();
    }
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

    if (images.length >= maxImages) {
      toast.error(`maximum ${maxImages} images allowed`);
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
      const {
        data: { publicUrl },
      } = supabase.storage.from("images").getPublicUrl(filePath);

      addImage(publicUrl);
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

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    let newCoverIndex = coverIndex;

    // Adjust cover index if needed
    if (index === coverIndex) {
      // If removing cover, set first image as new cover
      newCoverIndex = 0;
    } else if (index < coverIndex) {
      // If removing before cover, decrement cover index
      newCoverIndex = coverIndex - 1;
    }

    // Ensure cover index is valid
    if (newCoverIndex >= newImages.length) {
      newCoverIndex = Math.max(0, newImages.length - 1);
    }

    onChange(newImages, newCoverIndex);
  };

  const setCover = (index: number) => {
    if (index !== coverIndex) {
      onChange(images, index);
    }
  };

  const canAddMore = images.length < maxImages;

  return (
    <div className="space-y-4">
      {/* Add image section */}
      {canAddMore && (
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
            <div className="flex gap-2">
              <Input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={handleUrlKeyDown}
                placeholder="https://example.com/image.jpg"
                disabled={disabled || isUploading}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleUrlSubmit}
                disabled={disabled || isUploading || !urlInput.trim()}
              >
                add
              </Button>
            </div>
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
                  <p className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 5MB</p>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Image limit reached message */}
      {!canAddMore && (
        <p className="text-sm text-muted-foreground">
          maximum {maxImages} images reached
        </p>
      )}

      {/* Images grid */}
      {images.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {images.length} image{images.length !== 1 ? "s" : ""} added
            {images.length > 1 && " — click star to set cover"}
          </p>
          <div className="flex flex-wrap gap-3">
            {images.map((image, index) => (
              <div
                key={`${image}-${index}`}
                className={cn(
                  "group relative aspect-square w-24 overflow-hidden rounded-md border bg-muted",
                  index === coverIndex
                    ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "border-border"
                )}
              >
                <Image
                  src={image}
                  alt={`Product image ${index + 1}`}
                  fill
                  className="object-cover"
                  sizes="96px"
                />

                {/* Cover indicator / Set cover button */}
                <button
                  type="button"
                  onClick={() => setCover(index)}
                  disabled={disabled}
                  className={cn(
                    "absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full transition-all",
                    index === coverIndex
                      ? "bg-primary text-primary-foreground"
                      : "bg-black/50 text-white opacity-0 hover:bg-black/70 group-hover:opacity-100"
                  )}
                  title={index === coverIndex ? "Cover image" : "Set as cover"}
                >
                  <Star
                    className={cn("h-3.5 w-3.5", index === coverIndex && "fill-current")}
                  />
                </button>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  disabled={disabled}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 transition-all hover:bg-destructive/90 group-hover:opacity-100"
                  title="Remove image"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                {/* Cover label */}
                {index === coverIndex && (
                  <div className="absolute bottom-0 left-0 right-0 bg-primary/90 px-1 py-0.5 text-center text-[10px] font-medium text-primary-foreground">
                    cover
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
