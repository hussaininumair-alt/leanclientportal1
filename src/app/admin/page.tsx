import type { Metadata } from "next";
import Link from "next/link";
import { requireArea } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { daysUntil, formatRelative, greeting } from "@/lib/format";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { MetricStrip } from "@/components/shared/metric";
import { Panel } from "@/components/shared/panel";
import { ProjectTable } from "@/components/domain/project-list";
import { TaskTable } from "@/components/domain/task-list";
import { ActivityFeed } from "@/components/domain/feeds";
import { EmptyState } from "@/components/shared/states";
import { DueDate } from "@/components/shared/due-date";
import { CircleCheckBig, ShieldCheck } from "lucide-react";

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
  const attention = active.filter((p) => p.health !== "on_track");
  const overdue = tasks.filter((t) => t.status !== "done" && t.dueDate && daysUntil(t.dueDate) < 0);
  const mine = tasks
    .filter((t) => t.assigneeId === user.id && t.status !== "done")
    .sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"));

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.fullName.split(" ")[0]}`}
        description={`${active.length} active projects across ${new Set(active.map((p) => p.organizationId)).size} clients.`}
      />

      <MetricStrip
        className="mb-6"
        items={[
          { label: "Active projects", value: active.length, href: "/admin/projects" },
          { label: "Needs attention", value: attention.length, hint: "at risk or off track", tone: attention.length ? "danger" : "default", href: "/admin/projects?view=attention" },
          { label: "Awaiting client approval", value: approvals.length, href: "/admin/approvals" },
          { label: "Overdue tasks", value: overdue.length, tone: overdue.length ? "warning" : "default", href: "/admin/tasks?view=overdue" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Projects needing attention" action={{ label: "All projects", href: "/admin/projects" }}>
            {attention.length ? (
              <ProjectTable projects={attention} people={peopleById} orgs={orgsById} />
            ) : (
              <EmptyState compact icon={ShieldCheck} title="Every project is on track" />
            )}
          </Panel>
          <Panel title="Your open tasks" action={{ label: "All tasks", href: "/admin/tasks" }}>
            <TaskTable tasks={mine} people={peopleById} projects={projectsById} showVisibility emptyTitle="No tasks assigned to you" />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Awaiting client decision" action={{ label: "View", href: "/admin/approvals" }}>
            {approvals.length ? (
              <ul className="divide-y divide-line-subtle">
                {approvals.map((a) => {
                  const p = projectsById.get(a.projectId);
                  return (
                    <li key={a.id} className="px-4 py-3">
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
          {showActivity && (
            <Panel title="Recent activity" action={{ label: "Activity log", href: "/admin/activity" }}>
              <ActivityFeed events={activity} people={peopleById} projects={projectsById} />
            </Panel>
          )}
          {!showActivity && (
            <Panel title="Your projects">
              <ul className="divide-y divide-line-subtle">
                {active.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/projects/${p.id}`} className="block px-4 py-2.5 text-[13px] hover:bg-surface-subtle">
                      <div className="font-medium text-fg">{p.name}</div>
                      <div className="text-xs text-fg-muted">{orgsById.get(p.organizationId)?.name}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
