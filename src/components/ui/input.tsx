import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-9 w-full rounded-md border border-line bg-surface px-3 text-sm text-fg shadow-xs transition-colors placeholder:text-fg-subtle",
        "focus-visible:border-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
        "aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-20 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-fg shadow-xs placeholder:text-fg-subtle",
        "focus-visible:border-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-[13px] font-medium text-fg-secondary", className)} {...props} />;
}
