import Link from "next/link";
import { ROUTES } from "@/constants";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <h1 className="text-4xl font-light tracking-tight">404</h1>
      <p className="mt-2 text-muted-foreground">page not found</p>
      <Link
        href={ROUTES.HOME}
        className="mt-6 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        go back home
      </Link>
    </div>
  );
}
