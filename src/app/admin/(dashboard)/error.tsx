"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui";
import { ROUTES } from "@/constants";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error("Admin error boundary caught:", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4">
      <AlertTriangle className="h-12 w-12 text-destructive" />
      <h1 className="mt-4 text-2xl font-medium">something went wrong</h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        an error occurred while loading this page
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
          href={ROUTES.ADMIN.DASHBOARD}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-ring"
        >
          back to dashboard
        </Link>
      </div>
    </div>
  );
}
