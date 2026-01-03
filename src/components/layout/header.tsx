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

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  variant?: "ghost" | "outline";
  onClick?: () => void;
  isMobile?: boolean;
}

function NavLink({ href, children, variant = "ghost", onClick, isMobile }: NavLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        buttonVariants({ variant, size: "sm" }),
        isMobile && "justify-start"
      )}
    >
      {children}
    </Link>
  );
}

function AdminBadge({ isMobile }: { isMobile?: boolean }) {
  if (isMobile) {
    return (
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
          <Shield className="h-3 w-3" />
          admin
        </span>
      </div>
    );
  }

  return (
    <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
      <Shield className="h-3 w-3" />
      admin
    </span>
  );
}

function AuthLoadingSkeleton({ isMobile }: { isMobile?: boolean }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-muted",
        isMobile ? "h-9 w-full" : "h-9 w-16"
      )}
    />
  );
}

interface NavigationProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  isAuthInitialized: boolean;
  onLogout: () => void;
  onNavigate?: () => void;
  isMobile?: boolean;
}

function Navigation({
  isAuthenticated,
  isAdmin,
  isAuthInitialized,
  onLogout,
  onNavigate,
  isMobile
}: NavigationProps) {
  const handleLogout = () => {
    onLogout();
    onNavigate?.();
  };

  return (
    <>
      <NavLink href={ROUTES.SHOP} onClick={onNavigate} isMobile={isMobile}>
        all products
      </NavLink>

      {!isAuthInitialized ? (
        <AuthLoadingSkeleton isMobile={isMobile} />
      ) : isAuthenticated ? (
        <>
          {isAdmin ? (
            <>
              <AdminBadge isMobile={isMobile} />
              <NavLink href={ROUTES.ADMIN.DASHBOARD} onClick={onNavigate} isMobile={isMobile}>
                dashboard
              </NavLink>
            </>
          ) : (
            <NavLink href={ROUTES.CHAT} onClick={onNavigate} isMobile={isMobile}>
              messages
            </NavLink>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className={cn(isMobile && "justify-start")}
          >
            logout
          </Button>
        </>
      ) : (
        <>
          <NavLink href={ROUTES.LOGIN} onClick={onNavigate} isMobile={isMobile}>
            login
          </NavLink>
          <NavLink href={ROUTES.ADMIN.LOGIN} variant="outline" onClick={onNavigate} isMobile={isMobile}>
            admin
          </NavLink>
        </>
      )}
    </>
  );
}

export function Header() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const isAuthInitialized = useAuthInitialized();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const isAdmin = user?.role === "admin";

  const handleLogout = async () => {
    await logout();
    router.refresh();
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const navigationProps: NavigationProps = {
    isAuthenticated,
    isAdmin,
    isAuthInitialized,
    onLogout: handleLogout,
  };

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
          <Navigation {...navigationProps} />
        </nav>

        {/* Mobile menu button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-accent focus-ring md:hidden"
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
            <Navigation {...navigationProps} onNavigate={closeMobileMenu} isMobile />
          </div>
        </nav>
      )}
    </header>
  );
}
