"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

interface MessageInputProps {
  onSend: (content: string) => Promise<void>;
  onTypingChange?: (isTyping: boolean) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function MessageInput({
  onSend,
  onTypingChange,
  disabled = false,
  placeholder = "type a message...",
}: MessageInputProps) {
  const [content, setContent] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const wasTypingRef = React.useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim() || isSending || disabled) return;

    setIsSending(true);
    try {
      await onSend(content.trim());
      setContent("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);

    // Handle typing indicator
    const isTyping = newContent.trim().length > 0;
    if (isTyping !== wasTypingRef.current) {
      wasTypingRef.current = isTyping;
      onTypingChange?.(isTyping);
    }

    const textarea = e.target;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  // Clear typing indicator when message is sent
  React.useEffect(() => {
    if (content === "" && wasTypingRef.current) {
      wasTypingRef.current = false;
      onTypingChange?.(false);
    }
  }, [content, onTypingChange]);

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <div className="relative flex-1">

        {/* message input box */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || isSending}
          rows={1}
          className={cn(
            "flex w-full resize-none rounded-md border border-input bg-input px-3 py-2 text-sm",
            "placeholder:text-muted-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "max-h-[120px] min-h-[40px]"
          )}
        />
      </div>

      {/* send button */}
      <Button
        type="submit"
        variant="ghost"
        disabled={!content.trim() || isSending || disabled}
        className="h-[40px] flex-shrink-0 self-end px-3"
      >
        {isSending ? "sending..." : "send"}
      </Button>
    </form>
  );
}
