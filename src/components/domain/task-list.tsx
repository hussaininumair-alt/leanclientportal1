import { CheckCircle2, EyeOff } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { PriorityIcon, StatusBadge, TASK_STATUS } from "@/components/shared/status";
import { DueDate } from "@/components/shared/due-date";
import type { Project, Task, UserProfile } from "@/types/domain";

export function TaskTable({
  tasks,
  people,
  projects,
  showProject = true,
  showVisibility = false,
  emptyTitle = "No tasks",
}: {
  tasks: Task[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
  showProject?: boolean;
  /** internal only: flag tasks hidden from the client */
  showVisibility?: boolean;
  emptyTitle?: string;
}) {
  if (!tasks.length) return <EmptyState compact icon={CheckCircle2} title={emptyTitle} description="Nothing to show right now." />;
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
          return (
            <TR key={t.id}>
              <TD className="pr-0">
                <PriorityIcon priority={t.priority} />
              </TD>
              <TD className="max-w-[28rem]">
                <div className="flex items-center gap-2">
                  <span className={t.status === "done" ? "truncate text-fg-muted line-through decoration-fg-subtle" : "truncate font-medium text-fg"}>
                    {t.title}
                  </span>
                  {showVisibility && !t.clientVisible && (
                    <span title="Internal — hidden from client" className="inline-flex items-center gap-1 text-2xs text-fg-subtle">
                      <EyeOff className="size-3" /> Internal
                    </span>
                  )}
                </div>
              </TD>
              {showProject && <TD className="whitespace-nowrap text-xs">{project?.name ?? "—"}</TD>}
              <TD>
                <StatusBadge meta={TASK_STATUS[t.status]} />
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
