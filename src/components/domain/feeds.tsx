import Link from "next/link";
import {
  Bell,
  CircleCheckBig,
  FileUp,
  Flag,
  MessageSquare,
  MessagesSquare,
  PackageCheck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/states";
import { ADMIN_THREAD_STATUS, StatusBadge, THREAD_STATUS } from "@/components/shared/status";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ActivityEvent, MessageThread, Notification, NotificationKind, Organization, Project, UserProfile } from "@/types/domain";

export function ActivityFeed({
  events,
  people,
  projects,
  showProject = true,
}: {
  events: ActivityEvent[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
  showProject?: boolean;
}) {
  if (!events.length) return <EmptyState compact title="No activity yet" />;
  return (
    <ul className="px-4 py-2">
      {events.map((e) => {
        const actor = people.get(e.actorId);
        const project = e.projectId ? projects.get(e.projectId) : undefined;
        return (
          <li key={e.id} className="flex gap-3 py-2">
            <Avatar name={actor?.fullName ?? "?"} size="xs" className="mt-0.5" />
            <div className="min-w-0 text-[13px] leading-5">
              <p className="text-fg-secondary">
                <span className="font-medium text-fg">{actor?.fullName ?? "Someone"}</span> {e.verb}{" "}
                <span className="font-medium text-fg">{e.targetLabel}</span>
              </p>
              <p className="text-xs text-fg-muted">
                {showProject && project ? `${project.name} · ` : ""}
                {formatRelative(e.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ThreadList({
  threads,
  people,
  projects,
  organizations,
  area = "workspace",
  empty,
}: {
  threads: MessageThread[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
  /** Shown on each row in the admin area. */
  organizations?: Map<string, Organization>;
  area?: "workspace" | "admin";
  empty?: { title: string; description: string };
}) {
  if (!threads.length) {
    return (
      <EmptyState
        icon={MessagesSquare}
        title={empty?.title ?? "No conversations yet"}
        description={empty?.description ?? "Start a message or raise a request with the Lean team."}
      />
    );
  }
  const statuses = area === "admin" ? ADMIN_THREAD_STATUS : THREAD_STATUS;
  return (
    <ul className="divide-y divide-line-subtle">
      {threads.map((t) => {
        const author = people.get(t.lastAuthorId);
        const authorName = author?.fullName ?? (area === "workspace" ? "Lean System" : "Former user");
        const project = t.projectId ? projects.get(t.projectId) : undefined;
        const org = organizations?.get(t.organizationId);
        return (
          <li key={t.id}>
            <Link
              href={`/${area}/messages/${t.id}`}
              className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-surface-subtle focus-visible:bg-surface-subtle focus-visible:outline-none"
            >
              <Avatar name={authorName} src={author?.avatarUrl} size="md" className="size-7" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {t.unread && <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                  <span className={cn("truncate text-[13px] text-fg", t.unread ? "font-semibold" : "font-medium")}>{t.subject}</span>
                  {t.kind === "request" && <Badge tone="outline">Request</Badge>}
                  <span className="ml-auto shrink-0 text-xs text-fg-muted">{formatRelative(t.lastMessageAt)}</span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-fg-muted">
                  <span className="text-fg-secondary">{authorName.split(" ")[0]}:</span> {t.lastMessagePreview}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-2xs text-fg-muted">
                  <StatusBadge meta={statuses[t.status]} dot={false} />
                  {org && <span className="truncate font-medium text-fg-secondary">{org.name}</span>}
                  {project && <span className="truncate">{project.name}</span>}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const NOTIFICATION_ICON: Record<NotificationKind, LucideIcon> = {
  approval_requested: CircleCheckBig,
  approval_decided: Flag,
  deliverable_shared: PackageCheck,
  message_received: MessageSquare,
  milestone_completed: Flag,
  task_assigned: UserPlus,
  file_uploaded: FileUp,
};

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  if (!notifications.length) return <EmptyState icon={Bell} title="No notifications" description="We'll let you know when something needs your attention." />;
  return (
    <ul className="divide-y divide-line-subtle">
      {notifications.map((n) => {
        const Icon = NOTIFICATION_ICON[n.kind];
        const body = (
          <div className={cn("flex gap-3 px-4 py-3 transition-colors", n.href && "hover:bg-surface-subtle")}>
            <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border", n.readAt ? "border-line text-fg-muted" : "border-accent/20 bg-accent-soft text-accent")}>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className={cn("text-[13px]", n.readAt ? "text-fg-secondary" : "font-medium text-fg")}>{n.title}</span>
                <span className="ml-auto shrink-0 text-xs text-fg-muted">{formatRelative(n.createdAt)}</span>
              </div>
              <p className="truncate text-xs text-fg-muted">{n.body}</p>
            </div>
            {!n.readAt && <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
          </div>
        );
        return <li key={n.id}>{n.href ? <Link href={n.href}>{body}</Link> : body}</li>;
      })}
    </ul>
  );
}
