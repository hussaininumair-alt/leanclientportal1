"use client";

import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { StatusBadge, TASK_STATUS } from "@/components/shared/status";
import { formatDue } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/types/domain";

export interface TaskTabRow {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string | null;
  projectName: string;
  href: string;
}

/** Task list with pill tabs, switched in the browser (data is already loaded and scoped). */
export function TaskTabs({ tabs }: { tabs: { value: string; label: string; rows: TaskTabRow[]; empty: string }[] }) {
  // Open on the first tab that has something in it.
  const [active, setActive] = React.useState((tabs.find((t) => t.rows.length > 0) ?? tabs[0])?.value);
  const current = tabs.find((t) => t.value === active) ?? tabs[0];
  if (!current) return null;

  return (
    <div>
      <div role="tablist" aria-label="Task filters" className="flex flex-wrap gap-1.5 px-5 pt-4">
        {tabs.map((t) => {
          const on = t.value === current.value;
          return (
            <button
              key={t.value}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => setActive(t.value)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                on ? "border-ink bg-ink text-paper" : "border-line bg-surface text-fg-secondary hover:border-line-strong hover:text-fg",
              )}
            >
              {t.label}
              <span className={cn("tabular rounded-full px-1.5 text-2xs", on ? "bg-paper/15" : "bg-paper-2 text-fg-muted")}>{t.rows.length}</span>
            </button>
          );
        })}
      </div>

      {current.rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-[13px] text-fg-muted">{current.empty}</p>
      ) : (
        <ul role="tabpanel" className="mt-2 divide-y divide-line-subtle">
          {current.rows.map((r) => {
            const done = r.status === "done";
            const due = formatDue(r.dueDate);
            return (
              <li key={r.id}>
                <Link href={r.href} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-hover">
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border",
                      done ? "border-ink bg-ink text-paper" : r.status === "blocked" ? "border-danger" : "border-line-strong",
                    )}
                  >
                    {done && <Check className="size-3" strokeWidth={2.5} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[13px] font-medium", done ? "text-fg-muted line-through" : "text-fg")}>{r.title}</span>
                    <span className="block truncate text-xs text-fg-muted">
                      {r.projectName}
                      {!done && r.dueDate && (
                        <span className={cn(due.tone === "overdue" && "text-danger", due.tone === "soon" && "text-warning")}> · {due.label}</span>
                      )}
                    </span>
                  </span>
                  <StatusBadge meta={TASK_STATUS[r.status]} className="shrink-0" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
