import Link from "next/link";
import { CircleCheckBig, Lock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/states";
import { APPROVAL_STATUS, StatusBadge } from "@/components/shared/status";
import { DueDate } from "@/components/shared/due-date";
import { formatRelative } from "@/lib/format";
import type { Approval, Project, UserProfile } from "@/types/domain";

export function ApprovalList({
  approvals,
  people,
  projects,
  canDecide,
  projectHrefBase,
  lockedLabel = "Your admin decides",
}: {
  approvals: Approval[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
  /** client_admin only — the database function enforces the same rule */
  canDecide: boolean;
  projectHrefBase: string;
  lockedLabel?: string;
}) {
  if (!approvals.length) {
    return <EmptyState icon={CircleCheckBig} title="You're all caught up" description="Nothing is waiting for a decision." />;
  }
  return (
    <ul className="divide-y divide-line-subtle">
      {approvals.map((a) => {
        const requester = people.get(a.requestedById);
        const decider = a.decidedById ? people.get(a.decidedById) : undefined;
        const project = projects.get(a.projectId);
        return (
          <li key={a.id} className="px-4 py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[13px] font-semibold text-fg">{a.title}</h3>
                  <StatusBadge meta={APPROVAL_STATUS[a.status]} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-fg-muted">
                  {project && (
                    <Link href={`${projectHrefBase}/${project.id}`} className="hover:text-fg hover:underline">
                      {project.name}
                    </Link>
                  )}
                  <span aria-hidden>·</span>
                  <span>Requested by {requester?.fullName ?? "Lean System"} {formatRelative(a.requestedAt)}</span>
                </div>
                <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-fg-secondary">{a.summary}</p>
                {a.decisionNote && (
                  <div className="mt-3 flex max-w-3xl gap-2.5 rounded-md border border-line bg-surface-subtle p-3">
                    {decider && <Avatar name={decider.fullName} size="xs" className="mt-px" />}
                    <div className="text-xs">
                      <div className="font-medium text-fg">
                        {decider?.fullName} <span className="font-normal text-fg-muted">· {a.decidedAt && formatRelative(a.decidedAt)}</span>
                      </div>
                      <p className="mt-0.5 text-fg-secondary">{a.decisionNote}</p>
                    </div>
                  </div>
                )}
              </div>
              {a.status === "pending" && (
                <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                  <DueDate date={a.dueDate} icon />
                  {canDecide ? (
                    <div className="flex gap-2">
                      {/* Wired to public.decide_approval() in the next phase */}
                      <Button size="sm" variant="secondary" disabled title="Available once approvals go live">
                        Request changes
                      </Button>
                      <Button size="sm" variant="primary" disabled title="Available once approvals go live">
                        Approve
                      </Button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-2xs text-fg-subtle">
                      <Lock className="size-3" /> {lockedLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
