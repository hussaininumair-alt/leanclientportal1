import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ADMIN_THREAD_STATUS, StatusBadge, THREAD_STATUS } from "@/components/shared/status";
import { ReplyForm } from "@/components/messages/reply-form";
import { ThreadStatusButton } from "@/components/messages/thread-status-button";
import { LiveThread } from "@/components/messages/live-thread";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ThreadWithMessages } from "@/lib/data/repository";
import type { Organization, Project, UserProfile } from "@/types/domain";

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return formatDate(iso, { year: d.getFullYear() !== today.getFullYear() });
}

export function ThreadView({
  area,
  data,
  viewer,
  people,
  project,
  organization,
  live,
}: {
  area: "workspace" | "admin";
  data: ThreadWithMessages;
  viewer: UserProfile;
  people: Map<string, UserProfile>;
  project: Project | null;
  organization: Organization | null;
  live: boolean;
}) {
  const { thread, messages } = data;
  const statuses = area === "admin" ? ADMIN_THREAD_STATUS : THREAD_STATUS;
  const resolved = thread.status === "resolved";
  const projectHref = project ? `/${area}/projects/${project.id}` : null;
  const days = messages.map((m) => dayLabel(m.createdAt));

  return (
    <div className="mx-auto max-w-3xl">
      <LiveThread threadId={thread.id} viewerId={viewer.id} unread={thread.unread} live={live} />
      <Link href={`/${area}/messages`} className="mb-3 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ChevronLeft className="size-3.5" /> {area === "admin" ? "Messages" : "Messages & requests"}
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px] text-fg-muted">
            <StatusBadge meta={statuses[thread.status]} dot={false} />
            {thread.kind === "request" && <Badge tone="outline">Request</Badge>}
            {area === "admin" && organization && (
              <span className="font-medium text-fg-secondary">{organization.name}</span>
            )}
            {project && projectHref && (
              <Link href={projectHref} className="hover:text-fg">
                {project.name}
              </Link>
            )}
          </div>
          <h1 className="text-[24px] font-medium leading-[1.2] tracking-[-0.025em] text-fg sm:text-[28px]">{thread.subject}</h1>
        </div>
        <ThreadStatusButton threadId={thread.id} resolved={resolved} />
      </div>

      <section aria-label="Conversation" className="rounded-2xl border border-line bg-surface">
        <ol className="space-y-5 px-4 py-6 sm:px-6">
          {messages.map((m, i) => {
            const author = people.get(m.authorId);
            const mine = m.authorId === viewer.id;
            const name = mine ? "You" : (author?.fullName ?? (area === "workspace" ? "Lean System" : "Former user"));
            const fromLean = author ? author.organizationId === null : area === "workspace";
            const day = days[i];
            const showDay = i === 0 || day !== days[i - 1];
            return (
              <li key={m.id} id={i === messages.length - 1 ? "latest" : undefined} className="scroll-mb-40">
                {showDay && (
                  <div className="mb-5 flex items-center gap-3 text-2xs uppercase tracking-wide text-fg-subtle">
                    <span className="h-px flex-1 bg-line-subtle" />
                    {day}
                    <span className="h-px flex-1 bg-line-subtle" />
                  </div>
                )}
                <div className={cn("flex gap-3", mine && "flex-row-reverse")}>
                  <Avatar name={author?.fullName ?? name} src={author?.avatarUrl} size="md" />
                  <div className={cn("min-w-0 max-w-[85%] sm:max-w-[75%]", mine && "flex flex-col items-end")}>
                    <div className={cn("mb-1 flex items-center gap-2 text-xs", mine && "flex-row-reverse")}>
                      <span className="font-medium text-fg">{name}</span>
                      {!mine && fromLean && area === "workspace" && <span className="text-fg-subtle">Lean System</span>}
                      {!mine && author && author.organizationId !== null && area === "admin" && organization && (
                        <span className="text-fg-subtle">{organization.name}</span>
                      )}
                      <time dateTime={m.createdAt} className="text-fg-muted">
                        {formatTime(m.createdAt)}
                      </time>
                    </div>
                    <div
                      className={cn(
                        "whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed",
                        mine ? "rounded-tr-md bg-ink text-paper" : "rounded-tl-md bg-surface-subtle text-fg",
                      )}
                    >
                      {m.body}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-line-subtle bg-surface-subtle/60 px-4 py-4 sm:px-6">
          <ReplyForm
            threadId={thread.id}
            placeholder={area === "admin" ? "Reply to the client…" : "Reply to the Lean System team…"}
            note={resolved ? "This conversation is resolved. Replying reopens it." : undefined}
          />
        </div>
      </section>
    </div>
  );
}
