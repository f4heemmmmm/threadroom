import Link from "next/link";
import Image from "next/image";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConversationWithDetails } from "@/types";

interface ChatListItemProps {
  conversation: ConversationWithDetails;
  href: string;
  showUserEmail?: boolean;
}

export function ChatListItem({
  conversation,
  href,
  showUserEmail = false,
}: ChatListItemProps) {
  const { product, last_message, unread_count, user_email, updated_at } =
    conversation;

  // Handle deleted products gracefully
  const productName = product?.name || "Product no longer available";
  const productImage = product?.image || "";
  const isProductDeleted = !product;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } else if (diffDays === 1) {
      return "yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  return (
    <Link
      href={href}
      className={cn(
        "flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent",
        unread_count > 0 && "border-primary/50",
        isProductDeleted && "opacity-60"
      )}
    >
      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted">
        {productImage ? (
          <Image
            src={productImage}
            alt={productName}
            fill
            className="object-cover"
            sizes="56px"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Package className="h-6 w-6" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className={cn(
              "truncate text-base font-medium",
              isProductDeleted && "italic text-muted-foreground"
            )}>
              {productName}
            </p>
            {showUserEmail && (
              <p className="truncate text-sm text-muted-foreground">
                {user_email}
              </p>
            )}
          </div>
          <div className="flex flex-shrink-0 items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {formatTime(updated_at)}
            </span>
            {unread_count > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground">
                {unread_count}
              </span>
            )}
          </div>
        </div>

        {last_message && (
          <p className="truncate text-sm text-muted-foreground">
            {last_message.content}
          </p>
        )}
      </div>
    </Link>
  );
}
