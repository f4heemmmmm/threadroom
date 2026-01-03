"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui";
import { useAuthInitialized } from "@/components/providers";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";
import { ROUTES } from "@/constants";

export function Header() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const isAuthInitialized = useAuthInitialized();

  const isAdmin = user?.role === "admin";

  const handleLogout = async () => {
    await logout();
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">

        {/* main page */}
        <Link href={ROUTES.HOME} className="text-xl font-light tracking-tight">
          threadroom
        </Link>

        <nav className="flex items-center gap-2">

          {/* shop for all products */}
          <Link
            href={ROUTES.SHOP}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            all products
          </Link>
          {!isAuthInitialized ? (
            <div className="h-9 w-16 animate-pulse rounded-md bg-muted" />
          ) : isAuthenticated ? (
            <>
              {isAdmin ? (
                <>
                  {/* admin badge */}
                  <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                    <Shield className="h-3 w-3" />
                    admin
                  </span>

                  {/* admin dashboard */}
                  <Link
                    href={ROUTES.ADMIN.DASHBOARD}
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                  >
                    dashboard
                  </Link>
                </>
              ) : (
                <Link
                  href={ROUTES.CHAT}
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                >
                  messages
                </Link>
              )}
              {/* logout button */}
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                logout
              </Button>
            </>
          ) : (
            <>
              {/* login button */}
              <Link
                href={ROUTES.LOGIN}
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
              >
                login
              </Link>
              {/* admin login button */}
              <Link
                href={ROUTES.ADMIN.LOGIN}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                admin
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
