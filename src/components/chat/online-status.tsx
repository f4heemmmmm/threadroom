"use client";

import { cn } from "@/lib/utils";
import type { PresenceUser } from "@/hooks";

interface OnlineStatusProps {
  isConnected: boolean;
  onlineUsers: PresenceUser[];
  className?: string;
}

export function OnlineStatus({ isConnected, onlineUsers, className }: OnlineStatusProps) {
  const hasOtherUserOnline = onlineUsers.length > 0;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {/* Connection status dot */}
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          isConnected
            ? hasOtherUserOnline
              ? "bg-green-500"
              : "bg-yellow-500"
            : "bg-muted-foreground"
        )}
      />
      <span className="text-xs text-muted-foreground">
        {!isConnected
          ? "connecting..."
          : hasOtherUserOnline
            ? "online"
            : "waiting for reply"}
      </span>
    </div>
  );
}
