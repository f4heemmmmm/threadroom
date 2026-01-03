import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { ROUTES } from "@/constants";

// routes that only regular users (non-admins) can access
const USER_ONLY_ROUTES = ["/chat"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { supabaseResponse, user, supabase } = await updateSession(request);

  // helper function to check if user is admin
  const checkIsAdmin = async (): Promise<boolean> => {
    if (!user) return false;
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    return profile?.role === "admin";
  };

  // allow /admin/login without authentication
  if (pathname === ROUTES.ADMIN.LOGIN) {
    if (user) {
      const isAdmin = await checkIsAdmin();
      if (isAdmin) {
        const url = request.nextUrl.clone();
        url.pathname = ROUTES.ADMIN.DASHBOARD;
        return Response.redirect(url);
      }
    }
    return supabaseResponse;
  }

  // protect all other /admin routes
  if (pathname.startsWith("/admin")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = ROUTES.ADMIN.LOGIN;
      url.searchParams.set("callbackUrl", pathname);
      return Response.redirect(url);
    }

    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      // not an admin, redirect to home
      const url = request.nextUrl.clone();
      url.pathname = ROUTES.HOME;
      return Response.redirect(url);
    }
  }

  // protect user-only routes from admins
  const isUserOnlyRoute = USER_ONLY_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isUserOnlyRoute && user) {
    const isAdmin = await checkIsAdmin();
    if (isAdmin) {
      // admins should use admin chat interface instead
      const url = request.nextUrl.clone();
      url.pathname = ROUTES.ADMIN.CHATS;
      return Response.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
