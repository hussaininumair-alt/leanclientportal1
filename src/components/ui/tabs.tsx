import Link from "next/link";
import { cn } from "@/lib/utils";

/** URL-driven tabs (server-friendly; state lives in the query string). */
export function LinkTabs({
  items,
  active,
  className,
}: {
  items: { value: string; label: string; href: string; count?: number }[];
  active: string;
  className?: string;
}) {
  return (
    <nav className={cn("flex items-center gap-5 border-b border-line", className)} aria-label="Filters">
      {items.map((t) => {
        const on = t.value === active;
        return (
          <Link
            key={t.value}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-[13px] font-medium transition-colors",
              on ? "border-fg text-fg" : "border-transparent text-fg-muted hover:text-fg",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={cn("tabular rounded px-1 text-2xs", on ? "bg-fg text-white" : "bg-surface-muted text-fg-muted")}>
                {t.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
