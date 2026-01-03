import { cn } from "@/lib/utils";
import type { MessageWithSender } from "@/types";

interface MessageBubbleProps {
  message: MessageWithSender;
  isOwnMessage: boolean;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
}

export function MessageBubble({
  message,
  isOwnMessage,
  isFirstInGroup = true,
  isLastInGroup = true,
}: MessageBubbleProps) {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  const showSenderLabel = isFirstInGroup;
  const showTimestamp = isLastInGroup;

  return (
    <div
      className={cn(
        "flex w-full",
        isOwnMessage ? "justify-end" : "justify-start",
        !isFirstInGroup && "mt-0.5"
      )}
    >
      {/* message content */}
      <div
        className={cn(
          "flex max-w-[70%] flex-col gap-1",
          isOwnMessage ? "items-end" : "items-start"
        )}
      >
        {/* sender */}
        {showSenderLabel && (
          <span
            className={cn(
              "flex items-center gap-1 text-xs font-semibold",
              isOwnMessage ? "text-primary" : "text-muted-foreground"
            )}
          >
            {isOwnMessage ? (
              "you"
            ) : message.is_admin ? (
              <span className="text-primary">admin</span>
            ) : (
              message.sender_email
            )}
          </span>
        )}

        {/* message bubble */}
        <div
          className={cn(
            "px-4 py-2",
            isOwnMessage
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-foreground",
            isFirstInGroup && isLastInGroup && "rounded-2xl",
            isFirstInGroup && !isLastInGroup && (isOwnMessage ? "rounded-2xl rounded-br-md" : "rounded-2xl rounded-bl-md"),
            !isFirstInGroup && isLastInGroup && (isOwnMessage ? "rounded-2xl rounded-tr-md" : "rounded-2xl rounded-tl-md"),
            !isFirstInGroup && !isLastInGroup && (isOwnMessage ? "rounded-r-md rounded-l-2xl" : "rounded-l-md rounded-r-2xl")
          )}
        >
          <p className="whitespace-pre-wrap break-words text-base font-medium">
            {message.content}
          </p>
        </div>

        {/* timestamp */}
        {showTimestamp && (
          <span className="px-1 text-[11px] text-muted-foreground">
            {formatTime(message.created_at)}
          </span>
        )}
      </div>
    </div>
  );
}
