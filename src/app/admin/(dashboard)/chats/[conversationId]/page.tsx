import { notFound } from "next/navigation";
import Image from "next/image";
import { Package, AlertTriangle } from "lucide-react";
import { BackLink } from "@/components/admin";
import { ChatWindow } from "@/components/chat";
import { createClient } from "@/lib/supabase/server";
import {
  getConversationById,
  getConversationMessages,
} from "@/lib/actions/chat";
import { ROUTES } from "@/constants";

interface AdminChatConversationPageProps {
  params: Promise<{ conversationId: string }>;
}

export async function generateMetadata({
  params,
}: AdminChatConversationPageProps) {
  const { conversationId } = await params;
  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    return { title: "conversation not found | threadroom admin" };
  }

  const productName = conversation.product?.name || "Deleted Product";

  return {
    title: `${productName} - ${conversation.user_email} | threadroom admin`,
    description: `chat with ${conversation.user_email} about ${productName}`,
  };
}

export default async function AdminChatConversationPage({
  params,
}: AdminChatConversationPageProps) {
  const { conversationId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  // Verify admin and get email
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    notFound();
  }

  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    notFound();
  }

  const messages = await getConversationMessages(conversationId);

  // Handle deleted product gracefully
  const isProductDeleted = !conversation.product;
  const productName = conversation.product?.name || "Product no longer available";
  const productImage = conversation.product?.image || "";
  const productPrice = conversation.product?.price || 0;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="mb-4">
        <BackLink href={ROUTES.ADMIN.CHATS} label="chats" />
      </div>

      {/* Header */}
      <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-4">
        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted">
          {productImage ? (
            <Image
              src={productImage}
              alt={productName}
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Package className="h-6 w-6" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className={`truncate text-lg font-medium ${isProductDeleted ? "italic text-muted-foreground" : ""}`}>
            {productName}
          </p>
          {isProductDeleted ? (
            <p className="flex items-center gap-1 text-sm text-amber-600">
              <AlertTriangle className="h-3 w-3" />
              This product has been deleted
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              ${productPrice.toLocaleString()}
            </p>
          )}
          <p className="mt-1 truncate text-sm text-muted-foreground">
            customer: {conversation.user_email}
          </p>
        </div>
      </div>

      {/* Chat Window */}
      <div className="mt-4 flex-1 overflow-hidden rounded-lg border border-border bg-card">
        <ChatWindow
          conversationId={conversationId}
          initialMessages={messages}
          currentUserId={user.id}
          currentUserEmail={profile?.email || user.email || "admin"}
          isAdmin
        />
      </div>
    </div>
  );
}
