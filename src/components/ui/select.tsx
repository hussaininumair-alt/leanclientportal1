import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Native select styled to match Input. Native keeps it accessible and mobile-friendly. */
export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        className={cn(
          "h-10 w-full appearance-none rounded-xl border border-line bg-surface pl-3.5 pr-9 text-sm text-fg transition-colors",
          "focus-visible:border-fg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25",
          "aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
    </div>
  );
}
