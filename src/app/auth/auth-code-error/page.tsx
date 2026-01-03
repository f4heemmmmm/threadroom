import Link from "next/link";
import { buttonVariants } from "@/components/ui";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants";

export default function AuthCodeErrorPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <h1 className="text-2xl font-light tracking-tight">
        authentication error
      </h1>
      <p className="mt-2 text-center text-muted-foreground">
        there was a problem signing you in
      </p>
      <p className="mt-1 text-center text-sm text-muted-foreground">
        the magic link may have expired or already been used
      </p>
      <Link
        href={ROUTES.LOGIN}
        className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
      >
        try again
      </Link>
    </div>
  );
}
