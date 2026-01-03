import { Suspense } from "react";
import { LoginForm } from "@/components/auth";

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm px-4">
        <div className="space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-light tracking-tight">threadroom</h1>
            <p className="text-sm text-muted-foreground">
              admin sign in
            </p>
          </div>

          <Suspense fallback={<div className="h-[200px]" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
