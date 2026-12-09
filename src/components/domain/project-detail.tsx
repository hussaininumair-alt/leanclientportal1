import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { HealthDot, PROJECT_STATUS, SERVICE_LINE, StatusBadge } from "@/components/shared/status";
import { MilestoneTrack } from "@/components/domain/milestone-list";
import { TaskTable } from "@/components/domain/task-list";
import { DeliverableTable } from "@/components/domain/deliverable-table";
import { ActivityFeed } from "@/components/domain/feeds";
import { EmptyState } from "@/components/shared/states";
import { formatBytes, formatDate } from "@/lib/format";
import { indexById } from "@/lib/data/lookup";
import type { WorkspaceRepository } from "@/lib/data/repository";
import type { Organization, Project } from "@/types/domain";

/**
 * Project detail, shared by both interfaces. `audience` controls internal
 * affordances; the data itself is already filtered by the repository/RLS.
 */
export async function ProjectDetail({
  project,
  repo,
  audience,
  organization,
}: {
  project: Project;
  repo: WorkspaceRepository;
  audience: "client" | "internal";
  organization: Organization | null;
}) {
  const [milestones, tasks, deliverables, files, activity, people] = await Promise.all([
    repo.listMilestones({ projectId: project.id }),
    repo.listTasks({ projectId: project.id }),
    repo.listDeliverables({ projectId: project.id }),
    repo.listFiles({ projectId: project.id }),
    repo.listActivity({ projectId: project.id, limit: 8 }),
    repo.listUsers(),
  ]);
  const peopleById = indexById(people);
  const projectsById = new Map([[project.id, project]]);
  const base = audience === "client" ? "/workspace" : "/admin";
  const lead = project.leadId ? peopleById.get(project.leadId) : undefined;
  const openTasks = tasks.filter((t) => t.status !== "done");

  return (
    <>
      <Link href={`${base}/projects`} className="mb-3 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ChevronLeft className="size-3.5" /> Projects
      </Link>
      <PageHeader
        eyebrow={
          <span className="font-mono">
            {project.code}
            {audience === "internal" && organization ? ` · ${organization.name}` : ""}
          </span>
        }
        title={project.name}
        description={project.description}
        actions={
          <div className="flex items-center gap-3">
            <HealthDot health={project.health} withLabel />
            <StatusBadge meta={PROJECT_STATUS[project.status]} />
          </div>
        }
      />

      {/* Facts row */}
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-[13px] shadow-xs md:grid-cols-5">
        {(
          [
            { label: "Service", value: SERVICE_LINE[project.serviceLine] },
            {
              label: "Project lead",
              value: lead ? (
                <span className="flex items-center gap-2">
                  <Avatar name={lead.fullName} size="xs" />
                  {lead.fullName}
                </span>
              ) : (
                "—"
              ),
            },
            { label: "Started", value: formatDate(project.startDate) },
            { label: "Target date", value: formatDate(project.dueDate) },
            {
              label: "Progress",
              value: (
                <span className="flex items-center gap-2">
                  <Progress value={project.progress} className="w-20" />
                  <span className="tabular text-fg-muted">{project.progress}%</span>
                </span>
              ),
            },
          ] satisfies { label: string; value: React.ReactNode }[]
        ).map(({ label, value }, i) => (
          <div key={label} className={i === 4 ? "col-span-2 bg-surface px-4 py-3 md:col-span-1" : "bg-surface px-4 py-3"}>
            <dt className="text-xs text-fg-muted">{label}</dt>
            <dd className="mt-1 font-medium text-fg">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Panel
            title={audience === "client" ? "Open tasks" : "Tasks"}
            description={audience === "client" ? "Work visible to your team" : `${openTasks.length} open · includes internal tasks`}
          >
            <TaskTable
              tasks={audience === "client" ? openTasks : tasks}
              people={peopleById}
              projects={projectsById}
              showProject={false}
              showVisibility={audience === "internal"}
              emptyTitle="No open tasks"
            />
          </Panel>
          <Panel title="Deliverables">
            <DeliverableTable deliverables={deliverables} projects={projectsById} showProject={false} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Milestones">
            {milestones.length ? <MilestoneTrack milestones={milestones} /> : <EmptyState compact title="No milestones yet" />}
          </Panel>
          <Panel title="Team">
            <ul className="space-y-2.5 px-4 py-3">
              {project.memberIds.map((id) => {
                const p = peopleById.get(id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-2.5">
                    <Avatar name={p.fullName} size="sm" />
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[13px] font-medium text-fg">{p.fullName}</div>
                      <div className="truncate text-xs text-fg-muted">{p.title}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Recent files" action={{ label: "All files", href: `${base === "/workspace" ? "/workspace/files" : "/admin/projects"}` }}>
            {files.length ? (
              <ul className="divide-y divide-line-subtle">
                {files.slice(0, 4).map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
                    <span className="truncate text-fg">{f.name}</span>
                    <span className="tabular shrink-0 text-xs text-fg-muted">{formatBytes(f.sizeBytes)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="No files yet" />
            )}
          </Panel>
          {activity.length > 0 && (
            <Panel title="Activity">
              <ActivityFeed events={activity} people={peopleById} projects={projectsById} showProject={false} />
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
