import { SupabaseClient, User } from "@supabase/supabase-js";

export interface AuthenticatedUser {
  user: User;
  isAdmin: boolean;
}

/**
 * Get the current authenticated user with their role.
 * Returns null if not authenticated.
 */
export async function getAuthenticatedUser(
  supabase: SupabaseClient
): Promise<AuthenticatedUser | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return {
    user,
    isAdmin: profile?.role === "admin",
  };
}

/**
 * Verify the current user is an admin.
 * Returns the user if admin, null otherwise.
 */
export async function requireAdmin(
  supabase: SupabaseClient
): Promise<User | null> {
  const auth = await getAuthenticatedUser(supabase);

  if (!auth || !auth.isAdmin) {
    return null;
  }

  return auth.user;
}

/**
 * Verify the current user is authenticated.
 * Returns the user if authenticated, null otherwise.
 */
export async function requireAuth(
  supabase: SupabaseClient
): Promise<User | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}
