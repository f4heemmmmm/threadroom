"use client";

import * as React from "react";
import { useAuthStore } from "@/store/use-auth-store";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const initialize = useAuthStore((state) => state.initialize);
  const [isInitialized, setIsInitialized] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    const init = async () => {
      await initialize();
      if (mounted) {
        setIsInitialized(true);
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [initialize]);

  // Render children immediately - auth state will update reactively
  // The isInitialized flag can be used by consuming components if needed
  return <AuthContext.Provider value={isInitialized}>{children}</AuthContext.Provider>;
}

// Context to check if auth has been initialized
const AuthContext = React.createContext(false);

export function useAuthInitialized() {
  return React.useContext(AuthContext);
}
