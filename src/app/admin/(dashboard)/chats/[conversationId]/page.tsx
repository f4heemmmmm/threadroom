import { notFound } from "next/navigation";
import Image from "next/image";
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

  return {
    title: `${conversation.product.name} - ${conversation.user_email} | threadroom admin`,
    description: `chat with ${conversation.user_email} about ${conversation.product.name}`,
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

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="mb-4">
        <BackLink href={ROUTES.ADMIN.CHATS} label="chats" />
      </div>

      {/* Header */}
      <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-4">
        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted">
          {conversation.product.image ? (
            <Image
              src={conversation.product.image}
              alt={conversation.product.name}
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              ?
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-medium">
            {conversation.product.name}
          </p>
          <p className="text-sm text-muted-foreground">
            ${conversation.product.price.toLocaleString()}
          </p>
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
