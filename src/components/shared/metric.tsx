import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A compact, quiet metric strip — deliberately not oversized "hero" stats.
 */
export function MetricStrip({
  items,
  className,
}: {
  items: { label: string; value: React.ReactNode; hint?: React.ReactNode; href?: string; tone?: "default" | "warning" | "danger" }[];
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-surface shadow-xs md:grid-cols-4", className)}>
      {items.map((m, i) => {
        const inner = (
          <>
            <div className="text-xs text-fg-muted">{m.label}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={cn(
                  "tabular text-[22px] font-semibold leading-7 tracking-tight",
                  m.tone === "danger" ? "text-danger" : m.tone === "warning" ? "text-warning" : "text-fg",
                )}
              >
                {m.value}
              </span>
              {m.hint && <span className="truncate text-xs text-fg-muted">{m.hint}</span>}
            </div>
          </>
        );
        const cls = cn(
          "block px-4 py-3.5",
          i % 2 === 1 && "border-l border-line",
          i >= 2 && "border-t border-line md:border-t-0",
          i % 4 !== 0 && "md:border-l md:border-line",
        );
        return m.href ? (
          <Link key={m.label} href={m.href} className={cn(cls, "transition-colors hover:bg-surface-subtle")}>
            {inner}
          </Link>
        ) : (
          <div key={m.label} className={cls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
