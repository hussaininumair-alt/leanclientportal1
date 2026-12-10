import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { MILESTONE_STATUS, StatusBadge } from "@/components/shared/status";
import type { Milestone } from "@/types/domain";

/** Vertical milestone track for a single project. */
export function MilestoneTrack({
  milestones,
  taskCounts,
  hrefFor,
}: {
  milestones: Milestone[];
  /** milestoneId → tasks done / total (only the tasks the viewer can see) */
  taskCounts?: Map<string, { done: number; total: number }>;
  /** Edit link, for people who can manage milestones. */
  hrefFor?: (m: Milestone) => string;
}) {
  return (
    <ol className="relative px-4 py-3">
      {milestones.map((m, i) => {
        const last = i === milestones.length - 1;
        const done = m.status === "completed";
        const current = m.status === "in_progress" || m.status === "overdue";
        const count = taskCounts?.get(m.id);
        const href = hrefFor?.(m);
        return (
          <li key={m.id} className="relative flex gap-3 pb-5 last:pb-1">
            {!last && <span aria-hidden className={cn("absolute left-[9px] top-5 h-[calc(100%-12px)] w-px", done ? "bg-success/40" : "bg-line")} />}
            <span
              aria-hidden
              className={cn(
                "relative z-10 mt-0.5 flex size-[19px] shrink-0 items-center justify-center rounded-full border-2",
                done && "border-success bg-success text-white",
                current && (m.status === "overdue" ? "border-danger bg-surface" : "border-accent bg-surface"),
                !done && !current && "border-line-strong bg-surface",
              )}
            >
              {done && <Check className="size-3" strokeWidth={3} />}
              {current && <span className={cn("size-1.5 rounded-full", m.status === "overdue" ? "bg-danger" : "bg-accent")} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {href ? (
                  <Link href={href} className={cn("text-[13px] font-medium hover:underline underline-offset-2", done ? "text-fg-secondary" : "text-fg")}>
                    {m.title}
                  </Link>
                ) : (
                  <span className={cn("text-[13px] font-medium", done ? "text-fg-secondary" : "text-fg")}>{m.title}</span>
                )}
                {m.status !== "upcoming" && m.status !== "completed" && <StatusBadge meta={MILESTONE_STATUS[m.status]} />}
              </div>
              <div className="tabular mt-0.5 text-xs text-fg-muted">
                {formatDate(m.startDate)} – {formatDate(m.dueDate)}
                {count && count.total > 0 && (
                  <span className="text-fg-subtle">
                    {" "}
                    · {count.done}/{count.total} tasks
                  </span>
                )}
              </div>
              {m.description && <p className="mt-1 text-xs text-fg-muted">{m.description}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
