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
    <nav className={cn("flex flex-wrap items-center gap-1.5", className)} aria-label="Filters">
      {items.map((t) => {
        const on = t.value === active;
        return (
          <Link
            key={t.value}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
              on ? "border-ink bg-ink text-paper" : "border-line bg-surface text-fg-secondary hover:border-line-strong hover:text-fg",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={cn("tabular rounded-full px-1.5 text-2xs", on ? "bg-paper/15 text-paper" : "bg-paper-2 text-fg-muted")}>
                {t.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
