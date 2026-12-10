import Link from "next/link";
import { CheckCircle2, EyeOff } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { PriorityIcon, StatusBadge, TASK_STATUS } from "@/components/shared/status";
import { DueDate } from "@/components/shared/due-date";
import { ClientTaskCheck, TaskStatusSelect } from "@/components/work/task-status-control";
import type { Project, Task, UserProfile } from "@/types/domain";

export function TaskTable({
  tasks,
  people,
  projects,
  showProject = true,
  showVisibility = false,
  emptyTitle = "No tasks",
  emptyDescription = "Nothing to show right now.",
  statusControl,
  hrefFor,
}: {
  tasks: Task[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
  showProject?: boolean;
  /** internal only: flag tasks hidden from the client */
  showVisibility?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** How the viewer can change each task's status: a status menu, a tick box (client action items), or not at all. */
  statusControl?: (task: Task) => "select" | "check" | null;
  /** Edit link for a task's title, when the viewer can edit it. */
  hrefFor?: (task: Task) => string | null;
}) {
  if (!tasks.length) return <EmptyState compact icon={CheckCircle2} title={emptyTitle} description={emptyDescription} />;
  return (
    <Table>
      <THead>
        <tr>
          <TH className="w-8 pr-0" aria-label="Priority" />
          <TH>Task</TH>
          {showProject && <TH>Project</TH>}
          <TH>Status</TH>
          <TH>Owner</TH>
          <TH className="text-right">Due</TH>
        </tr>
      </THead>
      <TBody>
        {tasks.map((t) => {
          const owner = t.assigneeId ? people.get(t.assigneeId) : undefined;
          const project = projects.get(t.projectId);
          const control = statusControl?.(t) ?? null;
          const href = hrefFor?.(t) ?? null;
          const titleClass =
            t.status === "done" ? "truncate text-fg-muted line-through decoration-fg-subtle" : "truncate font-medium text-fg";
          return (
            <TR key={t.id}>
              <TD className="pr-0">
                {control === "check" ? <ClientTaskCheck taskId={t.id} status={t.status} label={t.title} /> : <PriorityIcon priority={t.priority} />}
              </TD>
              <TD className="max-w-[28rem]">
                <div className="flex items-center gap-2">
                  {href ? (
                    <Link href={href} className={`${titleClass} hover:underline underline-offset-2`}>
                      {t.title}
                    </Link>
                  ) : (
                    <span className={titleClass}>{t.title}</span>
                  )}
                  {showVisibility && !t.clientVisible && (
                    <span title="Internal — hidden from client" className="inline-flex items-center gap-1 text-2xs text-fg-subtle">
                      <EyeOff className="size-3" /> Internal
                    </span>
                  )}
                </div>
              </TD>
              {showProject && <TD className="whitespace-nowrap text-xs">{project?.name ?? "—"}</TD>}
              <TD>
                {control === "select" ? (
                  <TaskStatusSelect taskId={t.id} status={t.status} label={t.title} />
                ) : (
                  <StatusBadge meta={TASK_STATUS[t.status]} />
                )}
              </TD>
              <TD>
                {owner ? (
                  <span className="flex items-center gap-2 whitespace-nowrap text-xs">
                    <Avatar name={owner.fullName} size="xs" />
                    {owner.organizationId ? owner.fullName : owner.fullName.split(" ")[0]}
                  </span>
                ) : t.ownerSide === "client" ? (
                  <span className="inline-flex items-center rounded-[4px] border border-line px-1.5 text-2xs font-medium text-fg-secondary">
                    {showVisibility ? "Client" : "Your team"}
                  </span>
                ) : (
                  <span className="text-xs text-fg-subtle">Unassigned</span>
                )}
              </TD>
              <TD className="text-right">
                <DueDate date={t.status === "done" ? null : t.dueDate} />
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
