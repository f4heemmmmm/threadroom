import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  className?: string;
}

export function StatsCard({ title, value, className }: StatsCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-6",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-base font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-light tracking-tight">{value}</p>
        </div>
      </div>
    </div>
  );
}
