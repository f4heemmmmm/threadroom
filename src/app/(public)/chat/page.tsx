import { ROUTES } from "@/constants";
import { redirect } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/ui";
import { ChatListItem } from "@/components/chat";
import { createClient } from "@/lib/supabase/server";
import { getUserConversations } from "@/lib/actions/chat";

export const metadata = {
  title: "messages | threadroom",
  description: "your conversations with threadroom",
};

export default async function ChatPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`${ROUTES.LOGIN}?callbackUrl=${ROUTES.CHAT}`);
  }

  const conversations = await getUserConversations();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-3xl font-light tracking-tight">your messages</h1>
      <h1 className="mb-4 text-base text-muted-foreground font-light tracking-tight">{"don't be shy, seal that deal..."}</h1>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="no conversations yet"
          description="inquire about an item to start a conversation"
        />
      ) : (
        <div className="space-y-3">
          {conversations.map((conversation) => (
            <ChatListItem
              key={conversation.id}
              conversation={conversation}
              href={`${ROUTES.CHAT}/${conversation.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
