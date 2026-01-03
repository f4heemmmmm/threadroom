import { MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/admin";
import { EmptyState } from "@/components/ui";
import { ChatListItem } from "@/components/chat";
import { getAdminConversations } from "@/lib/actions/chat";
import { ROUTES } from "@/constants";

export const metadata = {
  title: "chats | threadroom admin",
  description: "manage customer conversations",
};

export default async function AdminChatsPage() {
  const conversations = await getAdminConversations();

  return (
    <div className="space-y-8">
      <PageHeader
        title="chats"
        description="manage customer inquiries and conversations"
      />

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="no conversations yet"
          description="customer inquiries will appear here"
        />
      ) : (
        <div className="space-y-3">
          {conversations.map((conversation) => (
            <ChatListItem
              key={conversation.id}
              conversation={conversation}
              href={`${ROUTES.ADMIN.CHATS}/${conversation.id}`}
              showUserEmail
            />
          ))}
        </div>
      )}
    </div>
  );
}
