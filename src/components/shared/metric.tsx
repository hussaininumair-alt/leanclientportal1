import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MetricItem {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  href?: string;
  icon?: LucideIcon;
  tone?: "default" | "warning" | "danger";
}

/**
 * Overview figures as a row of framed cards. Values are real counts; the
 * tone only colours the hint dot, so the numbers stay ink.
 */
export function MetricStrip({ items, className }: { items: MetricItem[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4", className)}>
      {items.map((m) => {
        const Icon = m.icon;
        const inner = (
          <>
            <div className="flex items-center justify-between gap-2">
              {Icon ? (
                <span className="flex size-9 items-center justify-center rounded-full bg-paper-2 text-fg">
                  <Icon className="size-4" strokeWidth={1.75} />
                </span>
              ) : (
                <span />
              )}
              {m.tone && m.tone !== "default" && (
                <span aria-hidden className={cn("size-2 rounded-full", m.tone === "danger" ? "bg-danger" : "bg-warning")} />
              )}
            </div>
            <div className="mt-5 text-[13px] text-fg-muted">{m.label}</div>
            <div className="tabular mt-1 truncate text-[26px] font-medium leading-8 tracking-[-0.025em] text-fg">{m.value}</div>
            {m.hint && <div className="mt-1 truncate text-xs text-fg-muted">{m.hint}</div>}
          </>
        );
        const cls = "block min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5";
        return m.href ? (
          <Link key={m.label} href={m.href} className={cn(cls, "transition-colors hover:border-line-strong hover:bg-surface-hover")}>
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
