export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  CHAT: "/chat",
  SHOP: "/shop",
  PRODUCT: "/product",
  AUTH: {
    CALLBACK: "/auth/callback",
    ERROR: "/auth/auth-code-error",
  },
  ADMIN: {
    LOGIN: "/admin/login",
    DASHBOARD: "/admin",
    PRODUCTS: "/admin/products",
    ORDERS: "/admin/orders",
    CUSTOMERS: "/admin/customers",
    CHATS: "/admin/chats",
    SETTINGS: "/admin/settings",
  },
} as const;
