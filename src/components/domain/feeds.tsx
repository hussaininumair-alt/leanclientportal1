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
import { StatusBadge, THREAD_STATUS } from "@/components/shared/status";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ActivityEvent, MessageThread, Notification, NotificationKind, Project, UserProfile } from "@/types/domain";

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
}: {
  threads: MessageThread[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
}) {
  if (!threads.length) {
    return <EmptyState icon={MessagesSquare} title="No conversations yet" description="Start a message or raise a request with the Lean team." />;
  }
  return (
    <ul className="divide-y divide-line-subtle">
      {threads.map((t) => {
        const author = people.get(t.lastAuthorId);
        const project = t.projectId ? projects.get(t.projectId) : undefined;
        return (
          <li key={t.id} className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-surface-subtle">
            <Avatar name={author?.fullName ?? "?"} size="md" className="size-7" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {t.unread && <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                <span className={cn("truncate text-[13px]", t.unread ? "font-semibold text-fg" : "font-medium text-fg")}>{t.subject}</span>
                {t.kind === "request" && <Badge tone="outline">Request</Badge>}
                <span className="ml-auto shrink-0 text-xs text-fg-muted">{formatRelative(t.lastMessageAt)}</span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-fg-muted">
                <span className="text-fg-secondary">{author?.fullName.split(" ")[0]}:</span> {t.lastMessagePreview}
              </p>
              <div className="mt-1.5 flex items-center gap-2 text-2xs text-fg-muted">
                <StatusBadge meta={THREAD_STATUS[t.status]} dot={false} />
                {project && <span className="truncate">{project.name}</span>}
              </div>
            </div>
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
