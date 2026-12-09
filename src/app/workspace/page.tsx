import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { greeting, formatDate, daysUntil } from "@/lib/format";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { MetricStrip } from "@/components/shared/metric";
import { Panel } from "@/components/shared/panel";
import { ProjectRows } from "@/components/domain/project-list";
import { ApprovalList } from "@/components/domain/approval-list";
import { TaskTable } from "@/components/domain/task-list";
import { ActivityFeed } from "@/components/domain/feeds";
import { MILESTONE_STATUS, StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/shared/states";

export const metadata: Metadata = { title: "Overview" };

export default async function WorkspaceOverview() {
  const { user, repo } = await requireArea("workspace");
  const [projects, approvals, tasks, milestones, threads, activity, people] = await Promise.all([
    repo.listProjects(),
    repo.listApprovals({ status: "pending" }),
    repo.listTasks(),
    repo.listMilestones(),
    repo.listThreads(),
    repo.listActivity({ limit: 6 }),
    repo.listUsers(),
  ]);
  const peopleById = indexById(people);
  const projectsById = indexById(projects);
  const active = projects.filter((p) => p.status !== "completed");
  const actionItems = tasks.filter((t) => t.ownerSide === "client" && t.status !== "done");
  const upcoming = milestones
    .filter((m) => m.status !== "completed" && projectsById.get(m.projectId)?.status !== "completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);
  const next = upcoming.find((m) => daysUntil(m.dueDate) >= 0);
  const openRequests = threads.filter((t) => t.status !== "resolved");

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.fullName.split(" ")[0]}`}
        description={`Here's where things stand across your ${active.length} active ${active.length === 1 ? "project" : "projects"}.`}
      />

      <MetricStrip
        className="mb-6"
        items={[
          { label: "Active projects", value: active.length, href: "/workspace/projects" },
          { label: "Awaiting your approval", value: approvals.length, tone: approvals.length ? "warning" : "default", href: "/workspace/approvals" },
          { label: "Open conversations", value: openRequests.length, hint: `${threads.filter((t) => t.unread).length} unread`, href: "/workspace/messages" },
          {
            label: "Next milestone",
            value: next ? formatDate(next.dueDate) : "—",
            hint: next ? (daysUntil(next.dueDate) === 0 ? "today" : `in ${daysUntil(next.dueDate)}d`) : undefined,
            href: "/workspace/timeline",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {approvals.length > 0 && (
            <Panel title="Waiting on your decision" action={{ label: "All approvals", href: "/workspace/approvals" }}>
              <ApprovalList
                approvals={approvals.slice(0, 2)}
                people={peopleById}
                projects={projectsById}
                canDecide={can(user.role, "workspace.approve")}
                projectHrefBase="/workspace/projects"
              />
            </Panel>
          )}

          <Panel title="Action items for your team" description="Things Lean System needs from you to keep projects moving" action={{ label: "All tasks", href: "/workspace/tasks" }}>
            <TaskTable tasks={actionItems} people={peopleById} projects={projectsById} emptyTitle="Nothing needed from your team" />
          </Panel>

          <Panel title="Projects" action={{ label: "View all", href: "/workspace/projects" }}>
            <ProjectRows projects={active} people={peopleById} hrefBase="/workspace/projects" />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Upcoming milestones" action={{ label: "Timeline", href: "/workspace/timeline" }}>
            {upcoming.length ? (
              <ul className="divide-y divide-line-subtle">
                {upcoming.map((m) => (
                  <li key={m.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-fg">{m.title}</div>
                        <div className="truncate text-xs text-fg-muted">{projectsById.get(m.projectId)?.name}</div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="tabular text-xs text-fg-secondary">{formatDate(m.dueDate)}</span>
                        {m.status !== "upcoming" && <StatusBadge meta={MILESTONE_STATUS[m.status]} />}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="No upcoming milestones" />
            )}
          </Panel>
          <Panel title="Recent activity">
            <ActivityFeed events={activity} people={peopleById} projects={projectsById} />
          </Panel>
        </div>
      </div>
    </>
  );
}
