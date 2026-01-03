"use client";

import * as React from "react";
import {
  LayoutDashboard,
  Package,
  MessageSquare,
  Settings,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants";
import { useAuthStore } from "@/store/use-auth-store";
import { usePathname, useRouter } from "next/navigation";

const navigation = [
  { name: "dashboard", href: ROUTES.ADMIN.DASHBOARD, icon: LayoutDashboard },
  { name: "products", href: ROUTES.ADMIN.PRODUCTS, icon: Package },
  { name: "chats", href: ROUTES.ADMIN.CHATS, icon: MessageSquare },
  { name: "settings", href: ROUTES.ADMIN.SETTINGS, icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuthStore();
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    router.push(ROUTES.ADMIN.LOGIN);
    router.refresh();
  };

  const closeMobileMenu = () => setIsMobileOpen(false);

  return (
    <>
      {/* Mobile header */}
      <div className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-card px-4 md:hidden">
        <Link
          href={ROUTES.ADMIN.DASHBOARD}
          className="text-lg font-light tracking-tight"
        >
          threadroom
        </Link>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-accent focus-ring"
          aria-label={isMobileOpen ? "Close menu" : "Open menu"}
        >
          {isMobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar - desktop always visible, mobile as overlay */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-screen w-56 flex-shrink-0 flex-col border-r border-border bg-card transition-transform duration-200 md:relative md:h-auto md:min-h-screen md:translate-x-0",
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center border-b border-border px-4">
          <Link
            href={ROUTES.ADMIN.DASHBOARD}
            className="text-lg font-light tracking-tight"
            onClick={closeMobileMenu}
          >
            threadroom
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-2 py-4">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={closeMobileMenu}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors focus-ring",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-2">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-ring"
          >
            sign out (admin)
          </button>
        </div>
      </aside>
    </>
  );
}
