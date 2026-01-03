import {
  getConversationById,
  getConversationMessages,
} from "@/lib/actions/chat";
import Link from "next/link";
import Image from "next/image";
import { ROUTES } from "@/constants";
import { ArrowLeft, Package, AlertTriangle } from "lucide-react";
import { ChatWindow } from "@/components/chat";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

interface ChatConversationPageProps {
  params: Promise<{ conversationId: string }>;
}

export async function generateMetadata({ params }: ChatConversationPageProps) {
  const { conversationId } = await params;
  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    return { title: "conversation not found | threadroom" };
  }

  const productName = conversation.product?.name || "Product no longer available";

  return {
    title: `${productName} | threadroom`,
    description: `chat about ${productName}`,
  };
}

export default async function ChatConversationPage({
  params,
}: ChatConversationPageProps) {
  const { conversationId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`${ROUTES.LOGIN}?callbackUrl=${ROUTES.CHAT}/${conversationId}`);
  }

  const conversation = await getConversationById(conversationId);

  if (!conversation) {
    notFound();
  }

  if (conversation.user_id !== user.id) {
    notFound();
  }

  // Get user profile for email
  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", user.id)
    .single();

  const messages = await getConversationMessages(conversationId);

  // Handle deleted product gracefully
  const isProductDeleted = !conversation.product;
  const productName = conversation.product?.name || "Product no longer available";
  const productImage = conversation.product?.image || "";
  const productPrice = conversation.product?.price || 0;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Link
          href={ROUTES.CHAT}
          className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">back to messages</span>
        </Link>

        {/* product image */}
        <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-md bg-muted">
          {productImage ? (
            <Image
              src={productImage}
              alt={productName}
              fill
              className="object-cover"
              sizes="40px"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Package className="h-5 w-5" />
            </div>
          )}
        </div>

        {/* product name and price */}
        <div className="min-w-0 flex-1">
          <p className={`truncate text-base font-medium ${isProductDeleted ? "italic text-muted-foreground" : ""}`}>
            {productName}
          </p>
          {isProductDeleted ? (
            <p className="flex items-center gap-1 text-sm text-amber-600">
              <AlertTriangle className="h-3 w-3" />
              This product has been removed
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              ${productPrice.toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* chat window */}
      <div className="flex-1 overflow-hidden">
        <ChatWindow
          conversationId={conversationId}
          initialMessages={messages}
          currentUserId={user.id}
          currentUserEmail={profile?.email || user.email || "unknown"}
        />
      </div>
    </div>
  );
}
