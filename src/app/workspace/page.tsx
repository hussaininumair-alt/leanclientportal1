import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { greeting, formatDate, daysUntil } from "@/lib/format";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { MetricStrip } from "@/components/shared/metric";
import { Panel } from "@/components/shared/panel";
import { ProjectSummary } from "@/components/dashboard/project-summary";
import { ProgressGauge } from "@/components/dashboard/progress-gauge";
import { CalendarClock, CircleCheckBig, FolderKanban, MessagesSquare } from "lucide-react";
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

  const completed = projects.length - active.length;
  const averageProgress = active.length ? active.reduce((sum, p) => sum + p.progress, 0) / active.length : 0;
  const firstName = user.fullName.split(" ")[0] || "there";

  return (
    <>
      <PageHeader
        eyebrow={new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
        title={
          <>
            {greeting()}, <span className="serif-accent">{firstName}.</span>
          </>
        }
        description={
          active.length
            ? `Here's where things stand across your ${active.length} active ${active.length === 1 ? "project" : "projects"}.`
            : "Your projects appear here as soon as Lean System sets them up."
        }
      />

      <MetricStrip
        className="mb-4 lg:mb-5"
        items={[
          { label: "Active projects", value: active.length, icon: FolderKanban, hint: `${completed} completed`, href: "/workspace/projects" },
          {
            label: "Awaiting your approval",
            value: approvals.length,
            icon: CircleCheckBig,
            hint: approvals.length ? "Your decision is needed" : "Nothing waiting",
            tone: approvals.length ? "warning" : "default",
            href: "/workspace/approvals",
          },
          {
            label: "Open conversations",
            value: openRequests.length,
            icon: MessagesSquare,
            hint: `${threads.filter((t) => t.unread).length} unread`,
            href: "/workspace/messages",
          },
          {
            label: "Next milestone",
            value: next ? formatDate(next.dueDate) : "None",
            icon: CalendarClock,
            hint: next ? (daysUntil(next.dueDate) === 0 ? "Today" : `In ${daysUntil(next.dueDate)} days · ${next.title}`) : "Nothing scheduled",
            href: "/workspace/timeline",
          },
        ]}
      />

      {approvals.length > 0 && (
        <Panel title="Waiting on your decision" action={{ label: "All approvals", href: "/workspace/approvals" }} className="mb-4 lg:mb-5">
          <ApprovalList
            approvals={approvals.slice(0, 2)}
            people={peopleById}
            projects={projectsById}
            canDecide={can(user.role, "workspace.approve")}
            projectHrefBase="/workspace/projects"
          />
        </Panel>
      )}

      <div className="grid gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Your projects" action={{ label: "View all", href: "/workspace/projects" }} className="min-w-0">
          <ProjectSummary
            projects={active}
            people={peopleById}
            hrefBase="/workspace/projects"
            emptyDescription="Projects appear here as soon as Lean System sets them up for your organization."
          />
        </Panel>

        <Panel title="Overall progress" description="Average across your active projects">
          <div className="px-5 pb-5 pt-6">
            <ProgressGauge value={averageProgress} label={active.length ? "complete on average" : "no active projects"} />
            <dl className="mt-6 grid grid-cols-3 gap-2 border-t border-line-subtle pt-4 text-center">
              {[
                { label: "Active", value: active.length },
                { label: "Completed", value: completed },
                { label: "Approvals", value: approvals.length },
              ].map((s) => (
                <div key={s.label}>
                  <dd className="tabular text-xl font-medium tracking-[-0.02em] text-fg">{s.value}</dd>
                  <dt className="mt-0.5 text-2xs text-fg-muted">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:mt-5 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel
          title="Action items for your team"
          description="What Lean System needs from you to keep projects moving"
          action={{ label: "All tasks", href: "/workspace/tasks" }}
          className="min-w-0"
        >
          <TaskTable
            tasks={actionItems}
            people={peopleById}
            projects={projectsById}
            statusControl={(t) => (t.ownerSide === "client" ? "check" : null)}
            emptyTitle="Nothing needed from your team"
          />
        </Panel>

        <div className="space-y-4 lg:space-y-5">
          <Panel title="Upcoming milestones" action={{ label: "Timeline", href: "/workspace/timeline" }}>
            {upcoming.length ? (
              <ul className="divide-y divide-line-subtle">
                {upcoming.map((m) => (
                  <li key={m.id} className="px-5 py-3">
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
