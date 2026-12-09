import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheckBig, Clock3, FolderKanban, ShieldAlert } from "lucide-react";
import { requireArea } from "@/lib/auth/session";
import { can, isInternalRole } from "@/lib/auth/permissions";
import { daysUntil, formatRelative, greeting } from "@/lib/format";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { MetricStrip } from "@/components/shared/metric";
import { Panel } from "@/components/shared/panel";
import { ActivityFeed } from "@/components/domain/feeds";
import { EmptyState } from "@/components/shared/states";
import { DueDate } from "@/components/shared/due-date";
import { ProjectSummary } from "@/components/dashboard/project-summary";
import { ProgressGauge } from "@/components/dashboard/progress-gauge";
import { TaskTabs, type TaskTabRow } from "@/components/dashboard/task-tabs";
import { WorkloadChart } from "@/components/dashboard/workload-chart";
import type { Task } from "@/types/domain";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverview() {
  const { user, repo } = await requireArea("admin");
  const showActivity = can(user.role, "admin.activity.view");
  const [projects, orgs, approvals, tasks, people, activity] = await Promise.all([
    repo.listProjects(),
    repo.listOrganizations(),
    repo.listApprovals({ status: "pending" }),
    repo.listTasks(),
    repo.listUsers(),
    showActivity ? repo.listActivity({ limit: 8 }) : Promise.resolve([]),
  ]);
  const peopleById = indexById(people);
  const projectsById = indexById(projects);
  const orgsById = indexById(orgs);

  const active = projects.filter((p) => p.status !== "completed");
  const completed = projects.length - active.length;
  const attention = active.filter((p) => p.health !== "on_track");
  const open = tasks.filter((t) => t.status !== "done");
  const overdue = open.filter((t) => t.dueDate && daysUntil(t.dueDate) < 0);
  const averageProgress = active.length ? active.reduce((sum, p) => sum + p.progress, 0) / active.length : 0;

  const byDue = (a: Task, b: Task) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9");
  const toRow = (t: Task): TaskTabRow => ({
    id: t.id,
    title: t.title,
    status: t.status,
    dueDate: t.dueDate,
    projectName: projectsById.get(t.projectId)?.name ?? "",
    href: `/admin/projects/${t.projectId}`,
  });

  const workload = people
    .filter((p) => isInternalRole(p.role) && p.status === "active")
    .map((p) => ({ id: p.id, name: p.fullName, open: open.filter((t) => t.assigneeId === p.id).length }))
    .sort((a, b) => b.open - a.open)
    .slice(0, 8);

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
          projects.length
            ? `${active.length} active ${active.length === 1 ? "project" : "projects"} across ${new Set(active.map((p) => p.organizationId)).size} ${new Set(active.map((p) => p.organizationId)).size === 1 ? "client" : "clients"}.`
            : "No projects yet. They appear here as soon as the first one is set up."
        }
      />

      <MetricStrip
        className="mb-4 lg:mb-5"
        items={[
          { label: "Active projects", value: active.length, icon: FolderKanban, href: "/admin/projects", hint: `${completed} completed` },
          {
            label: "Needs attention",
            value: attention.length,
            icon: ShieldAlert,
            hint: "At risk or off track",
            tone: attention.length ? "danger" : "default",
            href: "/admin/projects?view=attention",
          },
          { label: "Awaiting client approval", value: approvals.length, icon: CircleCheckBig, hint: "Sent to clients", href: "/admin/approvals" },
          {
            label: "Overdue tasks",
            value: overdue.length,
            icon: Clock3,
            hint: `${open.length} open in total`,
            tone: overdue.length ? "warning" : "default",
            href: "/admin/tasks?view=overdue",
          },
        ]}
      />

      <div className="grid gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Project summary" action={{ label: "All projects", href: "/admin/projects" }} className="min-w-0">
          <ProjectSummary
            projects={[...active].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6)}
            people={peopleById}
            orgs={orgsById}
            hrefBase="/admin/projects"
            emptyDescription="Active projects and their progress will be listed here."
          />
        </Panel>

        <Panel title="Overall progress" description="Average across active projects">
          <div className="px-5 pb-5 pt-6">
            <ProgressGauge value={averageProgress} label={active.length ? "complete on average" : "no active projects"} />
            <dl className="mt-6 grid grid-cols-4 gap-2 border-t border-line-subtle pt-4 text-center">
              {[
                { label: "Total", value: projects.length },
                { label: "Completed", value: completed },
                { label: "On track", value: active.length - attention.length },
                { label: "At risk", value: attention.length },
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

      <div className="mt-4 grid items-start gap-4 lg:mt-5 lg:gap-5 xl:grid-cols-2">
        <Panel title="Tasks" action={{ label: "All tasks", href: "/admin/tasks" }} bodyClassName="pb-2">
          <TaskTabs
            tabs={[
              {
                value: "mine",
                label: "Mine",
                rows: open.filter((t) => t.assigneeId === user.id).sort(byDue).slice(0, 6).map(toRow),
                empty: "Nothing assigned to you.",
              },
              { value: "overdue", label: "Overdue", rows: overdue.sort(byDue).slice(0, 6).map(toRow), empty: "Nothing overdue." },
              { value: "open", label: "All open", rows: open.sort(byDue).slice(0, 6).map(toRow), empty: "No open tasks." },
            ]}
          />
        </Panel>

        <Panel title="Team workload" description="Open tasks per person">
          <div className="px-5 pb-5 pt-3">
            {workload.length ? (
              <WorkloadChart rows={workload} />
            ) : (
              <EmptyState compact title="No team members yet" description="Workload shows once Lean System staff are active." />
            )}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:mt-5 lg:gap-5 xl:grid-cols-2">
        <Panel title="Awaiting client decision" action={{ label: "Approvals", href: "/admin/approvals" }}>
          {approvals.length ? (
            <ul className="divide-y divide-line-subtle">
              {approvals.map((a) => {
                const p = projectsById.get(a.projectId);
                return (
                  <li key={a.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-fg">{a.title}</div>
                        <div className="truncate text-xs text-fg-muted">
                          {p ? orgsById.get(p.organizationId)?.name : ""} · sent {formatRelative(a.requestedAt)}
                        </div>
                      </div>
                      <DueDate date={a.dueDate} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState compact icon={CircleCheckBig} title="No pending approvals" />
          )}
        </Panel>

        {showActivity ? (
          <Panel title="Recent activity" action={{ label: "Activity log", href: "/admin/activity" }}>
            <ActivityFeed events={activity} people={peopleById} projects={projectsById} />
          </Panel>
        ) : (
          <Panel title="Your projects">
            {active.length ? (
              <ul className="divide-y divide-line-subtle">
                {active.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/projects/${p.id}`} className="block px-5 py-3 text-[13px] transition-colors hover:bg-surface-hover">
                      <div className="font-medium text-fg">{p.name}</div>
                      <div className="text-xs text-fg-muted">{orgsById.get(p.organizationId)?.name}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={FolderKanban} title="No projects assigned to you" />
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
