import type { Product } from "./product.types";

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationWithDetails extends Conversation {
  product: Product | null;
  user_email: string;
  last_message?: Message;
  unread_count: number;
}

// Placeholder for deleted products in chat displays
export const DELETED_PRODUCT_PLACEHOLDER = {
  name: "Product no longer available",
  price: 0,
  image: "",
  isDeleted: true,
} as const;

export interface MessageWithSender extends Message {
  sender_email: string;
  is_admin: boolean;
}
