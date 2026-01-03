/**
 * Security utilities for input validation and sanitization.
 * OWASP-aligned security guardrails.
 */

/**
 * Validates a redirect URL to prevent open redirect attacks.
 * OWASP A01:2021 - Broken Access Control
 *
 * @param url - The URL to validate
 * @param allowedPaths - Optional whitelist of allowed path prefixes
 * @returns The validated URL or a safe fallback
 */
export function validateRedirectUrl(
  url: string | null | undefined,
  fallback: string,
  allowedPaths?: string[]
): string {
  if (!url || typeof url !== "string") {
    return fallback;
  }

  // Trim whitespace
  const trimmedUrl = url.trim();

  // Must start with / (relative path)
  if (!trimmedUrl.startsWith("/")) {
    return fallback;
  }

  // Prevent protocol-relative URLs (//evil.com)
  if (trimmedUrl.startsWith("//")) {
    return fallback;
  }

  // Prevent backslash tricks (\/evil.com on some servers)
  if (trimmedUrl.includes("\\")) {
    return fallback;
  }

  // Check for encoded characters that could bypass validation
  // Decode and re-check
  try {
    const decoded = decodeURIComponent(trimmedUrl);
    if (decoded.startsWith("//") || decoded.includes("\\")) {
      return fallback;
    }
  } catch {
    // Invalid encoding, reject
    return fallback;
  }

  // If allowedPaths provided, validate against whitelist
  if (allowedPaths && allowedPaths.length > 0) {
    const isAllowed = allowedPaths.some(
      (path) => trimmedUrl === path || trimmedUrl.startsWith(`${path}/`)
    );
    if (!isAllowed) {
      return fallback;
    }
  }

  return trimmedUrl;
}

/**
 * Validates an image URL for security.
 * OWASP A03:2021 - Injection
 *
 * @param url - The URL to validate
 * @returns Object with isValid and sanitized URL
 */
export function validateImageUrl(url: string): {
  isValid: boolean;
  sanitizedUrl: string;
  error?: string;
} {
  if (!url || typeof url !== "string") {
    return { isValid: true, sanitizedUrl: "" }; // Empty is valid (optional)
  }

  const trimmedUrl = url.trim();

  // Empty is valid
  if (!trimmedUrl) {
    return { isValid: true, sanitizedUrl: "" };
  }

  // Validate URL format
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmedUrl);
  } catch {
    return {
      isValid: false,
      sanitizedUrl: "",
      error: "Invalid URL format",
    };
  }

  // Only allow HTTPS (and HTTP for localhost in dev)
  const allowedProtocols = ["https:"];
  if (process.env.NODE_ENV === "development") {
    allowedProtocols.push("http:");
  }

  if (!allowedProtocols.includes(parsedUrl.protocol)) {
    return {
      isValid: false,
      sanitizedUrl: "",
      error: "Only HTTPS URLs are allowed",
    };
  }

  // Block javascript: and data: URLs (though URL parser should reject these)
  if (
    parsedUrl.protocol === "javascript:" ||
    parsedUrl.protocol === "data:"
  ) {
    return {
      isValid: false,
      sanitizedUrl: "",
      error: "Invalid URL protocol",
    };
  }

  // Block internal/private IP addresses (SSRF prevention)
  const hostname = parsedUrl.hostname.toLowerCase();
  const blockedHostPatterns = [
    /^localhost$/i,
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^0\./,
    /^169\.254\./,
    /^::1$/,
    /^fc00:/i,
    /^fe80:/i,
  ];

  // Allow localhost only in development
  if (process.env.NODE_ENV !== "development") {
    for (const pattern of blockedHostPatterns) {
      if (pattern.test(hostname)) {
        return {
          isValid: false,
          sanitizedUrl: "",
          error: "Internal URLs are not allowed",
        };
      }
    }
  }

  return { isValid: true, sanitizedUrl: trimmedUrl };
}

/**
 * Validates a numeric value parsed from user input.
 * OWASP A03:2021 - Injection
 *
 * @param value - The parsed number
 * @param options - Validation options
 * @returns Object with isValid and the value or fallback
 */
export function validateNumber(
  value: number,
  options: {
    min?: number;
    max?: number;
    allowNaN?: boolean;
    allowInfinity?: boolean;
    fallback?: number;
  } = {}
): { isValid: boolean; value: number } {
  const { min, max, allowNaN = false, allowInfinity = false, fallback = 0 } = options;

  // Check for NaN
  if (Number.isNaN(value)) {
    return { isValid: allowNaN, value: fallback };
  }

  // Check for Infinity
  if (!Number.isFinite(value)) {
    return { isValid: allowInfinity, value: fallback };
  }

  // Check min
  if (min !== undefined && value < min) {
    return { isValid: false, value: fallback };
  }

  // Check max
  if (max !== undefined && value > max) {
    return { isValid: false, value: fallback };
  }

  return { isValid: true, value };
}

/**
 * Validates array index access to prevent out-of-bounds.
 *
 * @param index - The index to validate (1-based in this case)
 * @param arrayLength - The length of the array
 * @returns Safe 0-based index or -1 if invalid
 */
export function validateArrayIndex(index: number, arrayLength: number): number {
  // Validate index is a number
  if (typeof index !== "number" || Number.isNaN(index)) {
    return -1;
  }

  // Convert 1-based to 0-based
  const zeroBasedIndex = Math.floor(index) - 1;

  // Bounds check
  if (zeroBasedIndex < 0 || zeroBasedIndex >= arrayLength) {
    return -1;
  }

  return zeroBasedIndex;
}

/**
 * Rate limiter using a simple in-memory store.
 * For production, use Redis or similar distributed store.
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

export function checkRateLimit(
  key: string,
  options: {
    maxRequests: number;
    windowMs: number;
  }
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  // Clean up expired entries periodically
  if (rateLimitStore.size > 10000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt < now) {
        rateLimitStore.delete(k);
      }
    }
  }

  // No entry or expired
  if (!entry || entry.resetAt < now) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt: now + options.windowMs,
    };
    rateLimitStore.set(key, newEntry);
    return {
      allowed: true,
      remaining: options.maxRequests - 1,
      resetAt: newEntry.resetAt,
    };
  }

  // Increment count
  entry.count++;

  // Check if over limit
  if (entry.count > options.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }

  return {
    allowed: true,
    remaining: options.maxRequests - entry.count,
    resetAt: entry.resetAt,
  };
}
