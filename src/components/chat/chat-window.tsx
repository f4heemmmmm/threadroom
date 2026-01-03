"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MessageInput } from "./message-input";
import { MessageBubble } from "./message-bubble";
import { TypingIndicator } from "./typing-indicator";
import { OnlineStatus } from "./online-status";
import { useRealtimeChat } from "@/hooks";
import type { MessageWithSender } from "@/types";
import { sendMessage, markMessagesAsRead } from "@/lib/actions/chat";

interface ChatWindowProps {
  conversationId: string;
  initialMessages: MessageWithSender[];
  currentUserId: string;
  currentUserEmail: string;
  isAdmin?: boolean;
}

export function ChatWindow({
  conversationId,
  initialMessages,
  currentUserId,
  currentUserEmail,
  isAdmin = false,
}: ChatWindowProps) {
  const router = useRouter();
  const [messages, setMessages] = React.useState(initialMessages);
  const [typingUsers, setTypingUsers] = React.useState<{ id: string; email: string; isTyping: boolean }[]>([]);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  // Handle new real-time message
  const handleNewMessage = React.useCallback((message: MessageWithSender) => {
    setMessages((prev) => {
      // Prevent duplicates
      if (prev.some((m) => m.id === message.id)) {
        return prev;
      }
      return [...prev, message];
    });
  }, []);

  // Set up real-time subscription
  const { isConnected, onlineUsers, sendTypingIndicator } = useRealtimeChat({
    conversationId,
    currentUserId,
    isAdmin,
    onNewMessage: handleNewMessage,
    onTypingChange: setTypingUsers,
  });

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  React.useEffect(() => {
    markMessagesAsRead(conversationId);
  }, [conversationId]);

  // Handle typing indicator
  const handleTypingChange = React.useCallback(
    (isTyping: boolean) => {
      sendTypingIndicator(isTyping, currentUserEmail);
    },
    [sendTypingIndicator, currentUserEmail]
  );

  const handleSend = async (content: string) => {
    // Stop typing indicator
    sendTypingIndicator(false, currentUserEmail);

    const result = await sendMessage(conversationId, content);

    if (!result.success) {
      toast.error(result.error || "failed to send message");
      return;
    }

    if (result.message) {
      setMessages((prev) => [
        ...prev,
        {
          ...result.message!,
          sender_email: "you",
          is_admin: isAdmin,
        },
      ]);
    }

    router.refresh();
  };

  const getMessageGrouping = (index: number) => {
    const current = messages[index];
    const prev = messages[index - 1];
    const next = messages[index + 1];

    const isFirstInGroup = !prev || prev.sender_id !== current.sender_id;
    const isLastInGroup = !next || next.sender_id !== current.sender_id;

    return { isFirstInGroup, isLastInGroup };
  };

  return (
    <div className="flex h-full flex-col">
      {/* Online status header */}
      <div className="border-b border-border px-6 py-2">
        <OnlineStatus isConnected={isConnected} onlineUsers={onlineUsers} />
      </div>

      {/* Messages area */}
      <div className="flex-1 space-y-1 overflow-y-auto py-4 px-6">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">
              no messages yet. start the conversation!
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            const { isFirstInGroup, isLastInGroup } = getMessageGrouping(index);
            return (
              <div
                key={message.id}
                className={isFirstInGroup && index > 0 ? "mt-4" : ""}
              >
                <MessageBubble
                  message={message}
                  isOwnMessage={message.sender_id === currentUserId}
                  isFirstInGroup={isFirstInGroup}
                  isLastInGroup={isLastInGroup}
                />
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      <TypingIndicator typingUsers={typingUsers} />

      {/* Message input */}
      <div className="border-t border-border p-4">
        <MessageInput onSend={handleSend} onTypingChange={handleTypingChange} />
      </div>
    </div>
  );
}
