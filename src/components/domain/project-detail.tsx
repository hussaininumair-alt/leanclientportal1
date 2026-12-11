import Link from "next/link";
import { ChevronLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { can } from "@/lib/auth/permissions";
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
import { formatDate } from "@/lib/format";
import { FileTable } from "@/components/domain/file-table";
import { FileUploader } from "@/components/work/file-uploader";
import { indexById } from "@/lib/data/lookup";
import type { WorkspaceRepository } from "@/lib/data/repository";
import type { Organization, Project, Task, UserProfile } from "@/types/domain";

const STATUS_ORDER: Record<Task["status"], number> = { blocked: 0, in_progress: 1, in_review: 2, todo: 3, done: 4 };
const byUrgency = (a: Task, b: Task) =>
  STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");

/**
 * Project detail, shared by both interfaces. `audience` controls internal
 * affordances; the data itself is already filtered by the repository/RLS.
 */
export async function ProjectDetail({
  project,
  repo,
  audience,
  organization,
  viewer,
}: {
  project: Project;
  repo: WorkspaceRepository;
  audience: "client" | "internal";
  organization: Organization | null;
  viewer: UserProfile;
}) {
  const [milestones, tasks, deliverables, files, activity, people, settings] = await Promise.all([
    repo.listMilestones({ projectId: project.id }),
    repo.listTasks({ projectId: project.id }),
    repo.listDeliverables({ projectId: project.id }),
    repo.listFiles({ projectId: project.id }),
    repo.listActivity({ projectId: project.id, limit: 8 }),
    repo.listUsers(),
    repo.getPlatformSettings(),
  ]);
  const canUpload = project.status !== "completed" && (audience === "internal" || settings.clientUploadsEnabled);
  const peopleById = indexById(people);
  const projectsById = new Map([[project.id, project]]);
  const base = audience === "client" ? "/workspace" : "/admin";
  const lead = project.leadId ? peopleById.get(project.leadId) : undefined;
  const openTasks = tasks.filter((t) => t.status !== "done");
  const manageTasks = audience === "internal" && can(viewer.role, "admin.tasks.assign");
  const manageMilestones = audience === "internal" && can(viewer.role, "admin.milestones.manage");
  const statusControl = (t: Task): "select" | "check" | null => {
    if (audience === "client") return t.ownerSide === "client" ? "check" : null;
    if (manageTasks) return "select";
    return t.assigneeId === viewer.id ? "select" : null;
  };
  // Clients see their own action items first, then what Lean System is working on.
  const clientItems = tasks.filter((t) => t.ownerSide === "client").sort(byUrgency);
  const leanTasks = (audience === "client" ? openTasks.filter((t) => t.ownerSide === "lean") : tasks).sort(byUrgency);
  const taskCounts = new Map<string, { done: number; total: number }>();
  for (const t of tasks) {
    if (!t.milestoneId) continue;
    const c = taskCounts.get(t.milestoneId) ?? { done: 0, total: 0 };
    c.total++;
    if (t.status === "done") c.done++;
    taskCounts.set(t.milestoneId, c);
  }

  return (
    <>
      <Link href={`${base}/projects`} className="mb-3 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ChevronLeft className="size-3.5" /> Projects
      </Link>
      <PageHeader
        eyebrow={
          <span className="tabular">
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
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-[13px] md:grid-cols-5">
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
          {audience === "client" && clientItems.length > 0 && (
            <Panel title="Action items for your team" description="Tick them off as you go. Lean System is notified.">
              <TaskTable
                tasks={clientItems}
                people={peopleById}
                projects={projectsById}
                showProject={false}
                statusControl={statusControl}
              />
            </Panel>
          )}
          <Panel
            title={audience === "client" ? "What Lean System is working on" : "Tasks"}
            description={
              audience === "client"
                ? "Open work visible to your team"
                : `${openTasks.length} open of ${tasks.length} · includes internal tasks`
            }
            action={
              manageTasks ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                    <Link href={`/admin/projects/${project.id}/tasks/new?owner=client`}>Client action item</Link>
                  </Button>
                  <Button asChild variant="primary" size="sm">
                    <Link href={`/admin/projects/${project.id}/tasks/new`}>
                      <Plus /> Task
                    </Link>
                  </Button>
                </div>
              ) : undefined
            }
          >
            <TaskTable
              tasks={leanTasks}
              people={peopleById}
              projects={projectsById}
              showProject={false}
              showVisibility={audience === "internal"}
              statusControl={statusControl}
              hrefFor={manageTasks ? (t) => `/admin/projects/${project.id}/tasks/${t.id}` : undefined}
              emptyTitle={tasks.length || audience === "client" ? "No open tasks" : "No tasks yet"}
              emptyDescription={
                manageTasks && !tasks.length ? "Break the project into tasks. Progress updates as they're completed." : "Nothing to show right now."
              }
            />
          </Panel>
          <Panel title="Files" description={audience === "client" ? "Shared with Lean System for this project" : "Shared with the client"}>
            {canUpload && (
              <div className="border-b border-line-subtle p-4">
                <FileUploader projects={[{ id: project.id, name: project.name }]} compact />
              </div>
            )}
            <FileTable
              files={files}
              people={peopleById}
              projects={projectsById}
              showProject={false}
              canDelete={(f) => f.uploadedById === viewer.id || (audience === "internal" && can(viewer.role, "admin.projects.manage"))}
              emptyDescription="Nothing shared yet."
            />
          </Panel>
          <Panel title="Deliverables">
            <DeliverableTable deliverables={deliverables} projects={projectsById} showProject={false} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel
            title="Milestones"
            action={
              manageMilestones ? (
                <Button asChild variant="secondary" size="sm">
                  <Link href={`/admin/projects/${project.id}/milestones/new`}>
                    <Plus /> Add
                  </Link>
                </Button>
              ) : undefined
            }
          >
            {milestones.length ? (
              <MilestoneTrack
                milestones={milestones}
                taskCounts={taskCounts}
                hrefFor={manageMilestones ? (m) => `/admin/projects/${project.id}/milestones/${m.id}` : undefined}
              />
            ) : (
              <EmptyState
                compact
                title="No milestones yet"
                description={manageMilestones ? "Add the stages the client will follow on their timeline." : undefined}
              />
            )}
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
