"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production, you would send this to an error reporting service
    // e.g., Sentry.captureException(error)
    if (process.env.NODE_ENV === "development") {
      console.error("Error boundary caught:", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <h1 className="text-4xl font-light tracking-tight">something went wrong</h1>
      <p className="mt-2 text-center text-muted-foreground">
        an unexpected error occurred
      </p>
      {error.digest && (
        <p className="mt-1 text-xs text-muted-foreground">
          error id: {error.digest}
        </p>
      )}
      <Button onClick={reset} variant="outline" className="mt-6">
        try again
      </Button>
    </div>
  );
}
