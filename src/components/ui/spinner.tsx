import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: "sm" | "md";
  label?: string;
}

export function Spinner({ className, size = "sm", label = "loading..." }: SpinnerProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div
        className={cn(
          "animate-spin rounded-full border-2 border-muted-foreground border-t-transparent",
          size === "sm" && "h-4 w-4",
          size === "md" && "h-6 w-6"
        )}
      />
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </div>
  );
}
