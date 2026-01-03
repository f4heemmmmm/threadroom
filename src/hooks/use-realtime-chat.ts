"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel, RealtimePostgresInsertPayload } from "@supabase/supabase-js";
import type { Message, MessageWithSender } from "@/types";

interface UseRealtimeChatOptions {
  conversationId: string;
  currentUserId: string;
  isAdmin: boolean;
  onNewMessage: (message: MessageWithSender) => void;
  onTypingChange?: (users: TypingUser[]) => void;
  onPresenceChange?: (users: PresenceUser[]) => void;
}

export interface TypingUser {
  id: string;
  email: string;
  isTyping: boolean;
}

export interface PresenceUser {
  id: string;
  email: string;
  online_at: string;
}

interface PresenceState {
  user_id: string;
  user_email: string;
  online_at: string;
}

interface TypingPayload {
  user_id: string;
  user_email: string;
  is_typing: boolean;
}

export function useRealtimeChat({
  conversationId,
  currentUserId,
  isAdmin,
  onNewMessage,
  onTypingChange,
  onPresenceChange,
}: UseRealtimeChatOptions) {
  const supabase = React.useMemo(() => createClient(), []);
  const channelRef = React.useRef<RealtimeChannel | null>(null);
  const [isConnected, setIsConnected] = React.useState(false);
  const [typingUsers, setTypingUsers] = React.useState<TypingUser[]>([]);
  const [onlineUsers, setOnlineUsers] = React.useState<PresenceUser[]>([]);
  const typingTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  // Fetch sender details for a message
  const enrichMessage = React.useCallback(
    async (message: Message): Promise<MessageWithSender> => {
      // If it's our own message, we already know the details
      if (message.sender_id === currentUserId) {
        return {
          ...message,
          sender_email: "you",
          is_admin: isAdmin,
        };
      }

      // Fetch sender profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, role")
        .eq("id", message.sender_id)
        .single();

      return {
        ...message,
        sender_email: profile?.email || "unknown",
        is_admin: profile?.role === "admin",
      };
    },
    [currentUserId, isAdmin, supabase]
  );

  // Handle incoming database message
  const handleNewMessage = React.useCallback(
    async (payload: RealtimePostgresInsertPayload<Message>) => {
      const newMessage = payload.new;

      // Skip if this is our own message (already added optimistically)
      if (newMessage.sender_id === currentUserId) {
        return;
      }

      // Only process messages for this conversation
      if (newMessage.conversation_id !== conversationId) {
        return;
      }

      const enrichedMessage = await enrichMessage(newMessage);
      onNewMessage(enrichedMessage);
    },
    [conversationId, currentUserId, enrichMessage, onNewMessage]
  );

  // Handle presence sync
  const handlePresenceSync = React.useCallback(
    (state: Record<string, PresenceState[]>) => {
      const users: PresenceUser[] = [];

      Object.values(state).forEach((presences) => {
        presences.forEach((presence) => {
          if (presence.user_id !== currentUserId) {
            users.push({
              id: presence.user_id,
              email: presence.user_email,
              online_at: presence.online_at,
            });
          }
        });
      });

      setOnlineUsers(users);
      onPresenceChange?.(users);
    },
    [currentUserId, onPresenceChange]
  );

  // Handle typing broadcast
  const handleTypingBroadcast = React.useCallback(
    (payload: { payload: TypingPayload }) => {
      const { user_id, user_email, is_typing } = payload.payload;

      // Ignore our own typing events
      if (user_id === currentUserId) return;

      setTypingUsers((prev) => {
        if (is_typing) {
          // Add or update typing user
          const exists = prev.find((u) => u.id === user_id);
          if (exists) {
            return prev.map((u) =>
              u.id === user_id ? { ...u, isTyping: true } : u
            );
          }
          return [...prev, { id: user_id, email: user_email, isTyping: true }];
        } else {
          // Remove typing user
          return prev.filter((u) => u.id !== user_id);
        }
      });
    },
    [currentUserId]
  );

  // Subscribe to channel
  React.useEffect(() => {
    const channelName = `chat:${conversationId}`;

    const channel = supabase.channel(channelName, {
      config: {
        presence: { key: currentUserId },
      },
    });

    // Listen for new messages via Postgres Changes
    channel.on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      handleNewMessage
    );

    // Listen for typing events via Broadcast
    channel.on("broadcast", { event: "typing" }, handleTypingBroadcast);

    // Listen for presence changes
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<PresenceState>();
      handlePresenceSync(state);
    });

    // Subscribe and track presence
    channel
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setIsConnected(true);

          // Get current user's email for presence
          const { data: profile } = await supabase
            .from("profiles")
            .select("email")
            .eq("id", currentUserId)
            .single();

          // Track our presence
          await channel.track({
            user_id: currentUserId,
            user_email: profile?.email || "unknown",
            online_at: new Date().toISOString(),
          });
        } else {
          setIsConnected(false);
        }
      });

    channelRef.current = channel;

    // Cleanup
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [
    conversationId,
    currentUserId,
    supabase,
    handleNewMessage,
    handlePresenceSync,
    handleTypingBroadcast,
  ]);

  // Update typing users callback
  React.useEffect(() => {
    onTypingChange?.(typingUsers);
  }, [typingUsers, onTypingChange]);

  // Send typing indicator
  const sendTypingIndicator = React.useCallback(
    async (isTyping: boolean, userEmail: string) => {
      if (!channelRef.current) return;

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      // Send typing event
      await channelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: {
          user_id: currentUserId,
          user_email: userEmail,
          is_typing: isTyping,
        },
      });

      // Auto-clear typing after 3 seconds
      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          channelRef.current?.send({
            type: "broadcast",
            event: "typing",
            payload: {
              user_id: currentUserId,
              user_email: userEmail,
              is_typing: false,
            },
          });
        }, 3000);
      }
    },
    [currentUserId]
  );

  return {
    isConnected,
    typingUsers,
    onlineUsers,
    sendTypingIndicator,
  };
}
