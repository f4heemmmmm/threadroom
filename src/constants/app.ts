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

export const PLACEHOLDER_IMAGE = "https://images.unsplash.com/photo-1532453288672-3a27e9be9efd?q=80&w=764&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" as const;
