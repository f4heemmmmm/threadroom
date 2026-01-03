"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/use-auth-store";
import { toast } from "sonner";

export function MagicLinkForm() {
  const { sendMagicLink, isLoading } = useAuthStore();

  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const result = await sendMagicLink(email);

    if (result.success) {
      setSent(true);
      toast.success("magic link sent! check your email");
    } else {
      setError(result.error || "failed to send magic link");
    }
  };

  if (sent) {
    return (
      <div className="space-y-6 text-center">
        <div className="space-y-2">
          <h2 className="text-lg font-light">check your email</h2>
          <p className="text-sm text-muted-foreground">
            we sent a magic link to <span className="text-foreground">{email}</span>
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          click the link in your email to sign in
        </p>
        <Button
          variant="ghost"
          className="w-full"
          onClick={() => {
            setSent(false);
            setEmail("");
          }}
        >
          use a different email
        </Button>
      </div>
    );
  }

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

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? "sending..." : "send magic link"}
      </Button>
    </form>
  );
}
