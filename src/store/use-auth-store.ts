"use client";

import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { ROUTES } from "@/constants";
import type { User, AuthState, UserRole } from "@/types";

interface AuthStore extends AuthState {
  /** Admin-only password login. Regular users should use magic links. */
  adminLogin: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  /** Magic link login for regular users */
  sendMagicLink: (email: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  initialize: () => Promise<void>;
}

// Track initialization to prevent race conditions
let initializationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStore>()((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // Start as loading until initialized

  initialize: async () => {
    // Prevent multiple concurrent initializations
    if (initializationPromise) {
      return initializationPromise;
    }

    initializationPromise = (async () => {
      try {
        const supabase = createClient();
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (authUser) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", authUser.id)
            .single();

          const user: User = {
            id: authUser.id,
            email: authUser.email || "",
            name: authUser.email?.split("@")[0] || "",
            role: (profile?.role as UserRole) || "user",
          };

          set({ user, isAuthenticated: true, isLoading: false });
        } else {
          set({ user: null, isAuthenticated: false, isLoading: false });
        }

        // Set up auth state change listener
        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === "SIGNED_OUT") {
            set({ user: null, isAuthenticated: false });
          } else if (event === "SIGNED_IN" && session?.user) {
            // Re-fetch profile on sign in
            const { data: profile } = await supabase
              .from("profiles")
              .select("role")
              .eq("id", session.user.id)
              .single();

            const user: User = {
              id: session.user.id,
              email: session.user.email || "",
              name: session.user.email?.split("@")[0] || "",
              role: (profile?.role as UserRole) || "user",
            };

            set({ user, isAuthenticated: true });
          }
        });
      } catch (error) {
        console.error("Auth initialization failed:", error);
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    })();

    return initializationPromise;
  },

  adminLogin: async (email: string, password: string) => {
    set({ isLoading: true });

    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      set({ isLoading: false });
      return { success: false, error: error.message };
    }

    if (data.user) {
      // get user profile to check role
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role !== "admin") {
        // sign out if not admin
        await supabase.auth.signOut();
        set({ isLoading: false });
        return { success: false, error: "unauthorized: admin access only" };
      }

      const user: User = {
        id: data.user.id,
        email: data.user.email || "",
        name: data.user.email?.split("@")[0] || "",
        role: "admin",
      };

      set({ user, isAuthenticated: true, isLoading: false });
      return { success: true };
    }

    set({ isLoading: false });
    return { success: false, error: "login failed" };
  },

  sendMagicLink: async (email: string) => {
    set({ isLoading: true });

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}${ROUTES.AUTH.CALLBACK}`,
      },
    });

    set({ isLoading: false });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  },

  logout: async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    set({ user: null, isAuthenticated: false });
  },

  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
  },
}));
