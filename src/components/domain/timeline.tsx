import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import type { Milestone, Project } from "@/types/domain";

const DAY = 86_400_000;
const BAR: Record<Milestone["status"], string> = {
  completed: "bg-success/15 border-success/40 text-success",
  in_progress: "bg-accent-soft border-accent/40 text-accent",
  overdue: "bg-danger-soft border-danger/40 text-danger",
  upcoming: "bg-surface-muted border-line-strong text-fg-muted",
};

/**
 * Lightweight Gantt view. Pure CSS positioning — no chart library —
 * so it renders on the server and stays fast.
 */
export function Timeline({
  projects,
  milestones,
  hrefBase,
}: {
  projects: Project[];
  milestones: Milestone[];
  hrefBase: string;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dates = milestones.flatMap((m) => [new Date(m.startDate).getTime(), new Date(m.dueDate).getTime()]);
  const min = Math.min(today.getTime() - 14 * DAY, ...dates);
  const max = Math.max(today.getTime() + 30 * DAY, ...dates);
  // snap to month boundaries
  const start = new Date(min);
  start.setDate(1);
  const end = new Date(max);
  end.setMonth(end.getMonth() + 1, 1);
  const span = end.getTime() - start.getTime();
  const pct = (t: number) => ((t - start.getTime()) / span) * 100;

  const months: { label: string; left: number }[] = [];
  for (const m = new Date(start); m < end; m.setMonth(m.getMonth() + 1)) {
    const showYear = months.length === 0 || m.getMonth() === 0;
    months.push({
      label: m.toLocaleString("en-GB", showYear ? { month: "short", year: "numeric" } : { month: "short" }),
      left: pct(m.getTime()),
    });
  }
  const todayLeft = pct(today.getTime());

  return (
    <div className="scrollbar-thin overflow-x-auto">
      <div className="min-w-[860px]">
        {/* Scale */}
        <div className="grid grid-cols-[220px_1fr] border-b border-line">
          <div className="px-4 py-2 text-2xs font-medium uppercase tracking-wide text-fg-muted">Project</div>
          <div className="relative h-8">
            {months.map((m) => (
              <div key={m.label} className="absolute inset-y-0 border-l border-line-subtle pl-2 pt-2 text-2xs font-medium text-fg-muted" style={{ left: `${m.left}%` }}>
                {m.label}
              </div>
            ))}
          </div>
        </div>

        {projects.map((p) => {
          const ms = milestones.filter((m) => m.projectId === p.id);
          return (
            <div key={p.id} className="grid grid-cols-[220px_1fr] border-b border-line-subtle last:border-0">
              <div className="px-4 py-3">
                <Link href={`${hrefBase}/${p.id}`} className="block truncate text-[13px] font-medium text-fg hover:underline">
                  {p.name}
                </Link>
                <div className="font-mono text-2xs text-fg-subtle">{p.code}</div>
              </div>
              <div className="relative py-2">
                {months.map((m) => (
                  <div key={m.label} aria-hidden className="absolute inset-y-0 border-l border-line-subtle" style={{ left: `${m.left}%` }} />
                ))}
                <div aria-hidden className="absolute inset-y-0 z-10 w-px bg-accent" style={{ left: `${todayLeft}%` }} />
                <div className="relative space-y-1">
                  {ms.map((m) => {
                    const left = pct(new Date(m.startDate).getTime());
                    const width = Math.max(pct(new Date(m.dueDate).getTime() + DAY) - left, 1.2);
                    // Narrow bars carry their label alongside, not inside.
                    const fits = width * 9 > m.title.length * 6 + 16;
                    return (
                      <div key={m.id} className="relative h-6" title={`${m.title} · ${formatDate(m.startDate)} – ${formatDate(m.dueDate)}`}>
                        <div
                          className={cn("absolute inset-y-0 flex items-center overflow-hidden rounded border px-2 text-2xs font-medium", BAR[m.status])}
                          style={{ left: `${left}%`, width: `${width}%` }}
                        >
                          {fits && <span className="truncate">{m.title}</span>}
                        </div>
                        {!fits && (
                          <span
                            className="absolute inset-y-0 flex items-center whitespace-nowrap pl-1.5 text-2xs text-fg-secondary"
                            style={{ left: `${left + width}%` }}
                          >
                            {m.title}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-2.5 text-2xs text-fg-muted">
        {(["completed", "in_progress", "overdue", "upcoming"] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-sm border", BAR[s])} />
            {s === "in_progress" ? "In progress" : s[0]!.toUpperCase() + s.slice(1)}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-px bg-accent" /> Today
        </span>
      </div>
    </div>
  );
}
