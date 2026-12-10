import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { daysUntil } from "@/lib/format";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { TaskTable } from "@/components/domain/task-list";
import { can } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Tasks" };

export default async function AdminTasks({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { user, repo } = await requireArea("admin");
  const [tasks, projects, people] = await Promise.all([repo.listTasks(), repo.listProjects(), repo.listUsers()]);
  const open = tasks.filter((t) => t.status !== "done");
  const groups = {
    mine: open.filter((t) => t.assigneeId === user.id),
    open,
    overdue: open.filter((t) => t.dueDate && daysUntil(t.dueDate) < 0),
    blocked: open.filter((t) => t.status === "blocked"),
    client: open.filter((t) => t.ownerSide === "client"),
    done: tasks.filter((t) => t.status === "done"),
  };
  const current = (view && view in groups ? view : "mine") as keyof typeof groups;
  const manage = can(user.role, "admin.tasks.assign");
  const sorted = [...groups[current]].sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"));

  return (
    <>
      <PageHeader
        title="Tasks"
        description={
          manage
            ? "Delivery work across all projects. Add tasks from a project's page. Internal tasks are never shown to clients."
            : "Delivery work on your projects. Update the status of tasks assigned to you."
        }
      />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "mine", label: "Assigned to me", href: "/admin/tasks", count: groups.mine.length },
          { value: "open", label: "All open", href: "/admin/tasks?view=open", count: groups.open.length },
          { value: "overdue", label: "Overdue", href: "/admin/tasks?view=overdue", count: groups.overdue.length },
          { value: "blocked", label: "Blocked", href: "/admin/tasks?view=blocked", count: groups.blocked.length },
          { value: "client", label: "Waiting on client", href: "/admin/tasks?view=client", count: groups.client.length },
          { value: "done", label: "Done", href: "/admin/tasks?view=done", count: groups.done.length },
        ]}
      />
      <Panel>
        <TaskTable
          tasks={sorted}
          people={indexById(people)}
          projects={indexById(projects)}
          showVisibility
          statusControl={(t) => (manage || t.assigneeId === user.id ? "select" : null)}
          hrefFor={manage ? (t) => `/admin/projects/${t.projectId}/tasks/${t.id}` : undefined}
        />
      </Panel>
    </>
  );
}
