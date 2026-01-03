"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { useAuthInitialized } from "@/components/providers";
import { getOrCreateConversation } from "@/lib/actions/chat";
import { useAuthStore } from "@/store/use-auth-store";
import { ROUTES } from "@/constants";

interface InquiryButtonProps {
  productId: string;
}

export function InquiryButton({ productId }: InquiryButtonProps) {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const isAuthInitialized = useAuthInitialized();
  const [isLoading, setIsLoading] = React.useState(false);

  const isAdmin = user?.role === "admin";

  const handleInquiry = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push(`${ROUTES.LOGIN}?callbackUrl=${ROUTES.CHAT}`);
      return;
    }

    setIsLoading(true);
    try {
      const result = await getOrCreateConversation(productId);

      if (!result.success) {
        toast.error(result.error || "failed to start conversation");
        return;
      }

      if (result.conversation) {
        router.push(`${ROUTES.CHAT}/${result.conversation.id}`);
      }
    } catch {
      toast.error("something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthInitialized) {
    return (
      <div className="h-9 w-full animate-pulse rounded-md bg-muted" />
    );
  }

  // Hide inquire button for admins
  if (isAdmin) {
    return null;
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleInquiry}
      disabled={isLoading}
      className="w-full gap-2"
    >
      <MessageSquare className="h-4 w-4" />
      {isLoading ? "loading..." : "inquire"}
    </Button>
  );
}
