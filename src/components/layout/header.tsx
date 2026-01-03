"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, Menu, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui";
import { useAuthInitialized } from "@/components/providers";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";
import { ROUTES } from "@/constants";

export function Header() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const isAuthInitialized = useAuthInitialized();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const isAdmin = user?.role === "admin";

  const handleLogout = async () => {
    await logout();
    setIsMobileMenuOpen(false);
    router.refresh();
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        {/* Logo */}
        <Link
          href={ROUTES.HOME}
          className="text-xl font-light tracking-tight"
          onClick={closeMobileMenu}
        >
          threadroom
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-2 md:flex">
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
                  <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                    <Shield className="h-3 w-3" />
                    admin
                  </span>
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
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                logout
              </Button>
            </>
          ) : (
            <>
              <Link
                href={ROUTES.LOGIN}
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
              >
                login
              </Link>
              <Link
                href={ROUTES.ADMIN.LOGIN}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                admin
              </Link>
            </>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-accent md:hidden"
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
        >
          {isMobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile navigation */}
      {isMobileMenuOpen && (
        <nav className="border-t border-border px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href={ROUTES.SHOP}
              onClick={closeMobileMenu}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "justify-start"
              )}
            >
              all products
            </Link>
            {!isAuthInitialized ? (
              <div className="h-9 w-full animate-pulse rounded-md bg-muted" />
            ) : isAuthenticated ? (
              <>
                {isAdmin ? (
                  <>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        <Shield className="h-3 w-3" />
                        admin
                      </span>
                    </div>
                    <Link
                      href={ROUTES.ADMIN.DASHBOARD}
                      onClick={closeMobileMenu}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                        "justify-start"
                      )}
                    >
                      dashboard
                    </Link>
                  </>
                ) : (
                  <Link
                    href={ROUTES.CHAT}
                    onClick={closeMobileMenu}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "justify-start"
                    )}
                  >
                    messages
                  </Link>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="justify-start"
                >
                  logout
                </Button>
              </>
            ) : (
              <>
                <Link
                  href={ROUTES.LOGIN}
                  onClick={closeMobileMenu}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start"
                  )}
                >
                  login
                </Link>
                <Link
                  href={ROUTES.ADMIN.LOGIN}
                  onClick={closeMobileMenu}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "justify-start"
                  )}
                >
                  admin
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
