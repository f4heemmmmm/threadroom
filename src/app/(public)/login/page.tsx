import { MagicLinkForm } from "@/components/auth";

export default function UserLoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center">
      <div className="w-full max-w-sm px-4">
        <div className="space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-light tracking-tight">welcome back</h1>
            <p className="text-sm text-muted-foreground">
              sign in with your email
            </p>
          </div>

          <MagicLinkForm />
        </div>
      </div>
    </div>
  );
}
