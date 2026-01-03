"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { ROUTES } from "@/constants";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error("Public error boundary caught:", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
      <h1 className="text-4xl font-light tracking-tight">oops</h1>
      <p className="mt-2 text-center text-muted-foreground">
        something went wrong while loading this page
      </p>
      {error.digest && (
        <p className="mt-1 text-xs text-muted-foreground">
          error id: {error.digest}
        </p>
      )}
      <div className="mt-6 flex gap-3">
        <Button onClick={reset} variant="outline">
          try again
        </Button>
        <Link
          href={ROUTES.SHOP}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-ring"
        >
          browse shop
        </Link>
      </div>
    </div>
  );
}
