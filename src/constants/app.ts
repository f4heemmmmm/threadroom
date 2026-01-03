export const APP_NAME = "threadroom";

export const APP_DESCRIPTION = "a curated collection of clothing";

export const METADATA = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
} as const;

export const ERROR_MESSAGES = {
  NOT_AUTHENTICATED: "Not authenticated",
  UNAUTHORIZED: "Unauthorized",
  ADMIN_REQUIRED: "Unauthorized: Admin access required",
  GENERIC: "Something went wrong",
} as const;

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

export const PLACEHOLDER_IMAGE = "https://placehold.co/600x800/f4f4f5/a1a1aa?text=No+Image" as const;
