"use client";

import * as React from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { updateTaskStatus } from "@/lib/actions/task-status";
import type { TaskStatus } from "@/types/domain";

const LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  blocked: "Blocked",
  done: "Done",
};

const TONE: Record<TaskStatus, string> = {
  todo: "border-line text-fg-secondary",
  in_progress: "border-info/30 bg-info-soft text-info",
  in_review: "border-violet/30 bg-violet-soft text-violet",
  blocked: "border-danger/30 bg-danger-soft text-danger",
  done: "border-success/30 bg-success-soft text-success",
};

function useStatusUpdate(taskId: string, initial: TaskStatus) {
  const [status, setStatus] = React.useState(initial);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  const change = (next: TaskStatus) => {
    const before = status;
    setStatus(next);
    setError(null);
    start(async () => {
      const res = await updateTaskStatus(taskId, next);
      if (res.error) {
        setStatus(before);
        setError(res.error);
      }
    });
  };
  return { status, error, pending, change };
}

/** Status pill that is also a select, for people allowed to move the task. */
export function TaskStatusSelect({ taskId, status: initial, label }: { taskId: string; status: TaskStatus; label: string }) {
  const { status, error, pending, change } = useStatusUpdate(taskId, initial);
  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <div className="relative inline-flex items-center">
        <select
          aria-label={`Status of ${label}`}
          value={status}
          disabled={pending}
          onChange={(e) => change(e.target.value as TaskStatus)}
          className={cn(
            "h-6 cursor-pointer appearance-none rounded-full border pl-2.5 pr-6 text-2xs font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-wait",
            TONE[status],
          )}
        >
          {(Object.keys(LABELS) as TaskStatus[]).map((s) => (
            <option key={s} value={s}>
              {LABELS[s]}
            </option>
          ))}
        </select>
        {pending ? (
          <Loader2 aria-hidden className="pointer-events-none absolute right-1.5 size-3 animate-spin" />
        ) : (
          <span aria-hidden className="pointer-events-none absolute right-2 text-[8px] opacity-70">▼</span>
        )}
      </div>
      {error && <span role="alert" className="text-2xs text-danger">{error}</span>}
    </div>
  );
}

/** Tick box for a client's own action item. */
export function ClientTaskCheck({ taskId, status: initial, label }: { taskId: string; status: TaskStatus; label: string }) {
  const { status, error, pending, change } = useStatusUpdate(taskId, initial);
  const done = status === "done";
  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark “${label}” as not done` : `Mark “${label}” as done`}
        disabled={pending}
        onClick={() => change(done ? "todo" : "done")}
        className={cn(
          "flex size-[18px] items-center justify-center rounded-[5px] border transition-colors",
          "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-wait",
          done ? "border-success bg-success text-white" : "border-line-strong bg-surface hover:border-fg",
        )}
      >
        {pending ? <Loader2 className="size-3 animate-spin" /> : done && <Check className="size-3" strokeWidth={3} />}
      </button>
      {error && <span role="alert" className="mt-0.5 text-2xs text-danger">{error}</span>}
    </span>
  );
}
