import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  ApprovalStatus,
  DeliverableStatus,
  DeliverableType,
  MilestoneStatus,
  OrganizationStatus,
  ProjectHealth,
  ProjectStatus,
  ServiceLine,
  TaskPriority,
  TaskStatus,
  ThreadStatus,
  UserStatus,
} from "@/types/domain";

type Meta = { label: string; tone: BadgeTone };

export const PROJECT_STATUS: Record<ProjectStatus, Meta> = {
  planning: { label: "Planning", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  in_review: { label: "In review", tone: "violet" },
  on_hold: { label: "On hold", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
};

export const PROJECT_HEALTH: Record<ProjectHealth, Meta> = {
  on_track: { label: "On track", tone: "success" },
  at_risk: { label: "At risk", tone: "warning" },
  off_track: { label: "Off track", tone: "danger" },
};

export const MILESTONE_STATUS: Record<MilestoneStatus, Meta> = {
  upcoming: { label: "Upcoming", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
};

export const TASK_STATUS: Record<TaskStatus, Meta> = {
  todo: { label: "To do", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  in_review: { label: "In review", tone: "violet" },
  blocked: { label: "Blocked", tone: "danger" },
  done: { label: "Done", tone: "success" },
};

export const DELIVERABLE_STATUS: Record<DeliverableStatus, Meta> = {
  draft: { label: "Draft", tone: "neutral" },
  internal_review: { label: "Internal review", tone: "neutral" },
  awaiting_approval: { label: "Awaiting approval", tone: "warning" },
  changes_requested: { label: "Changes requested", tone: "danger" },
  approved: { label: "Approved", tone: "success" },
  delivered: { label: "Delivered", tone: "success" },
};

export const APPROVAL_STATUS: Record<ApprovalStatus, Meta> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  changes_requested: { label: "Changes requested", tone: "danger" },
};

export const THREAD_STATUS: Record<ThreadStatus, Meta> = {
  open: { label: "Open", tone: "neutral" },
  awaiting_client: { label: "Awaiting your reply", tone: "warning" },
  awaiting_lean: { label: "With Lean", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
};

/** The same statuses, worded for the Lean System team. */
export const ADMIN_THREAD_STATUS: Record<ThreadStatus, Meta> = {
  open: { label: "Open", tone: "neutral" },
  awaiting_client: { label: "Waiting on client", tone: "neutral" },
  awaiting_lean: { label: "Needs reply", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
};

export const ORG_STATUS: Record<OrganizationStatus, Meta> = {
  onboarding: { label: "Onboarding", tone: "info" },
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  archived: { label: "Archived", tone: "neutral" },
};

export const USER_STATUS: Record<UserStatus, Meta> = {
  active: { label: "Active", tone: "success" },
  invited: { label: "Invited", tone: "info" },
  suspended: { label: "Suspended", tone: "danger" },
};

export const SERVICE_LINE: Record<ServiceLine, string> = {
  website: "Website",
  lead_generation: "Lead generation",
  advertising: "Digital advertising",
  whatsapp_automation: "WhatsApp automation",
  lead_qualification: "Lead qualification",
};

export const DELIVERABLE_TYPE: Record<DeliverableType, string> = {
  design: "Design",
  copy: "Copy",
  build: "Build",
  campaign: "Campaign",
  report: "Report",
  automation: "Automation",
};

export function StatusBadge({ meta, dot = true, className }: { meta: Meta; dot?: boolean; className?: string }) {
  return (
    <Badge tone={meta.tone} dot={dot} className={className}>
      {meta.label}
    </Badge>
  );
}

/** Thread-weight indicator used in place of a priority badge. */
export function PriorityIcon({ priority, className }: { priority: TaskPriority; className?: string }) {
  const label = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" }[priority];
  if (priority === "urgent") {
    return (
      <span title={`${label} priority`} className={cn("inline-flex size-4 items-center justify-center rounded-[3px] bg-danger text-[10px] font-bold text-white", className)}>
        !
      </span>
    );
  }
  const bars = { low: 1, medium: 2, high: 3 }[priority];
  return (
    <span title={`${label} priority`} aria-label={`${label} priority`} className={cn("inline-flex h-4 w-4 items-end gap-[2px] px-[1px] pb-[2px]", className)}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("w-[3px] rounded-[1px]", i <= bars ? "bg-fg-secondary" : "bg-line-strong")} style={{ height: `${i * 3 + 2}px` }} />
      ))}
    </span>
  );
}

const HEALTH_DOT: Record<ProjectHealth, string> = {
  on_track: "bg-success",
  at_risk: "bg-warning",
  off_track: "bg-danger",
};

export function HealthDot({ health, withLabel = false }: { health: ProjectHealth; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-fg-secondary">
      <span className={cn("size-2 rounded-full", HEALTH_DOT[health])} aria-hidden />
      {withLabel ? PROJECT_HEALTH[health].label : <span className="sr-only">{PROJECT_HEALTH[health].label}</span>}
    </span>
  );
}
