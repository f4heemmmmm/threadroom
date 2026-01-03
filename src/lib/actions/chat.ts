"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireAdmin, getAuthenticatedUser } from "@/lib/auth";
import { ROUTES } from "@/constants";
import type {
  Conversation,
  ConversationWithDetails,
  Message,
  MessageWithSender,
} from "@/types";

// =============================================
// USER ACTIONS
// =============================================

export async function getOrCreateConversation(
  productId: string
): Promise<{ success: boolean; error?: string; conversation?: Conversation }> {
  const supabase = await createClient();
  const user = await requireAuth(supabase);

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Check if conversation already exists
  const { data: existing } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .single();

  if (existing) {
    return { success: true, conversation: existing };
  }

  // Create new conversation
  const { data, error } = await supabase
    .from("conversations")
    .insert({
      user_id: user.id,
      product_id: productId,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating conversation:", error);
    return { success: false, error: error.message };
  }

  revalidatePath(ROUTES.CHAT);

  return { success: true, conversation: data };
}

export async function getUserConversations(): Promise<ConversationWithDetails[]> {
  const supabase = await createClient();
  const user = await requireAuth(supabase);

  if (!user) {
    return [];
  }

  // Get conversations with product details
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select(
      `
      *,
      product:products(*)
    `
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching conversations:", error);
    return [];
  }

  // Get last message and unread count for each conversation
  const result: ConversationWithDetails[] = await Promise.all(
    (conversations || []).map(async (conv) => {
      const { data: messages } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conv.id)
        .order("created_at", { ascending: false })
        .limit(1);

      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("conversation_id", conv.id)
        .eq("is_read", false)
        .neq("sender_id", user.id);

      return {
        ...conv,
        product: conv.product,
        user_email: user.email || "",
        last_message: messages?.[0] || undefined,
        unread_count: count || 0,
      };
    })
  );

  return result;
}

export async function getConversationById(
  conversationId: string
): Promise<ConversationWithDetails | null> {
  const supabase = await createClient();
  const auth = await getAuthenticatedUser(supabase);

  if (!auth) {
    return null;
  }

  const { data, error } = await supabase
    .from("conversations")
    .select(
      `
      *,
      product:products(*)
    `
    )
    .eq("id", conversationId)
    .single();

  if (error) {
    console.error("Error fetching conversation:", error);
    return null;
  }

  // Check if user owns this conversation or is admin
  if (!auth.isAdmin && data.user_id !== auth.user.id) {
    return null;
  }

  // Get user email from profiles table
  const { data: userProfile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", data.user_id)
    .single();

  return {
    ...data,
    product: data.product,
    user_email: userProfile?.email || "unknown",
    unread_count: 0,
  };
}

export async function getConversationMessages(
  conversationId: string
): Promise<MessageWithSender[]> {
  const supabase = await createClient();
  const user = await requireAuth(supabase);

  if (!user) {
    return [];
  }

  // Get messages
  const { data: messages, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error fetching messages:", error);
    return [];
  }

  // Get sender details in a single batched query
  const senderIds = [...new Set(messages?.map((m) => m.sender_id) || [])];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, role")
    .in("id", senderIds);

  const senderProfiles: Record<string, { email: string; is_admin: boolean }> = {};
  for (const profile of profiles || []) {
    senderProfiles[profile.id] = {
      email: profile.email || "user",
      is_admin: profile.role === "admin",
    };
  }

  return (messages || []).map((msg) => ({
    ...msg,
    sender_email: senderProfiles[msg.sender_id]?.email || "user",
    is_admin: senderProfiles[msg.sender_id]?.is_admin || false,
  }));
}

export async function sendMessage(
  conversationId: string,
  content: string
): Promise<{ success: boolean; error?: string; message?: Message }> {
  const supabase = await createClient();
  const auth = await getAuthenticatedUser(supabase);

  if (!auth) {
    return { success: false, error: "Not authenticated" };
  }

  if (!content?.trim()) {
    return { success: false, error: "Message cannot be empty" };
  }

  // Verify user has access to this conversation
  const { data: conversation } = await supabase
    .from("conversations")
    .select("*")
    .eq("id", conversationId)
    .single();

  if (!conversation) {
    return { success: false, error: "Conversation not found" };
  }

  // Check if user owns conversation or is admin
  if (!auth.isAdmin && conversation.user_id !== auth.user.id) {
    return { success: false, error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: auth.user.id,
      content: content.trim(),
    })
    .select()
    .single();

  if (error) {
    console.error("Error sending message:", error);
    return { success: false, error: error.message };
  }

  // Revalidate conversation pages
  revalidatePath(`${ROUTES.CHAT}/${conversationId}`);
  revalidatePath(`${ROUTES.ADMIN.CHATS}/${conversationId}`);

  // Revalidate chat list pages so they re-sort by latest activity
  revalidatePath(ROUTES.CHAT);
  revalidatePath(ROUTES.ADMIN.CHATS);

  return { success: true, message: data };
}

export async function markMessagesAsRead(
  conversationId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const user = await requireAuth(supabase);

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Mark all messages not sent by current user as read
  const { error } = await supabase
    .from("messages")
    .update({ is_read: true })
    .eq("conversation_id", conversationId)
    .neq("sender_id", user.id)
    .eq("is_read", false);

  if (error) {
    console.error("Error marking messages as read:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

// =============================================
// ADMIN ACTIONS
// =============================================

export async function getAdminConversations(): Promise<ConversationWithDetails[]> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);

  if (!admin) {
    return [];
  }

  // Get all conversations with product details
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select(
      `
      *,
      product:products(*)
    `
    )
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching admin conversations:", error);
    return [];
  }

  // Get last message, unread count, and user email for each conversation
  const result: ConversationWithDetails[] = await Promise.all(
    (conversations || []).map(async (conv) => {
      const { data: messages } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conv.id)
        .order("created_at", { ascending: false })
        .limit(1);

      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("conversation_id", conv.id)
        .eq("is_read", false)
        .neq("sender_id", admin.id);

      // Get user email from profiles
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", conv.user_id)
        .single();

      return {
        ...conv,
        product: conv.product,
        user_email: userProfile?.email || "unknown user",
        last_message: messages?.[0] || undefined,
        unread_count: count || 0,
      };
    })
  );

  return result;
}

export async function getAdminUnreadCount(): Promise<number> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);

  if (!admin) {
    return 0;
  }

  // Count all unread messages not sent by admin
  const { count } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("is_read", false)
    .neq("sender_id", admin.id);

  return count || 0;
}
