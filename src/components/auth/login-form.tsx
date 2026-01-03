"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/use-auth-store";
import { validateRedirectUrl } from "@/lib/security";

// Allowed redirect paths after admin login (security: prevents open redirect)
const ALLOWED_ADMIN_PATHS = ["/admin"];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { adminLogin, isLoading } = useAuthStore();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");

  // Validate callback URL to prevent open redirect attacks (OWASP A01:2021)
  const callbackUrl = validateRedirectUrl(
    searchParams.get("callbackUrl"),
    "/admin",
    ALLOWED_ADMIN_PATHS
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const result = await adminLogin(email, password);

    if (result.success) {
      router.push(callbackUrl);
      router.refresh();
    } else {
      setError(result.error || "invalid email or password");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm text-muted-foreground">
          email
        </label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="enter your email"
          required
          disabled={isLoading}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm text-muted-foreground">
          password
        </label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="enter your password"
          required
          disabled={isLoading}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? "signing in..." : "sign in"}
      </Button>
    </form>
  );
}
