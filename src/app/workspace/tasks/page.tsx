import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { TaskTable } from "@/components/domain/task-list";
import { MILESTONE_STATUS, StatusBadge } from "@/components/shared/status";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Tasks & milestones" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = "actions" } = await searchParams;
  const { repo } = await requireArea("workspace");
  const [tasks, milestones, projects, people] = await Promise.all([
    repo.listTasks(),
    repo.listMilestones(),
    repo.listProjects(),
    repo.listUsers(),
  ]);
  const peopleById = indexById(people);
  const projectsById = indexById(projects);
  const actions = tasks.filter((t) => t.ownerSide === "client" && t.status !== "done");
  const lean = tasks.filter((t) => t.ownerSide === "lean" && t.status !== "done");
  const finished = tasks
    .filter((t) => t.ownerSide === "client" && t.status === "done")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const liveMilestones = milestones.filter((m) => projectsById.get(m.projectId)?.status !== "completed");

  const tabs = [
    { value: "actions", label: "Your action items", href: "/workspace/tasks", count: actions.length },
    { value: "lean", label: "In progress at Lean", href: "/workspace/tasks?view=lean", count: lean.length },
    { value: "milestones", label: "Milestones", href: "/workspace/tasks?view=milestones", count: liveMilestones.length },
    { value: "done", label: "Done", href: "/workspace/tasks?view=done", count: finished.length },
  ];
  const current = tabs.some((t) => t.value === view) ? view : "actions";

  return (
    <>
      <PageHeader title="Tasks & milestones" description="What your team owns, what Lean System is working on, and the milestones ahead." />
      <LinkTabs className="mb-4" active={current} items={tabs} />
      <Panel>
        {current === "milestones" ? (
          <Table>
            <THead>
              <tr>
                <TH>Milestone</TH>
                <TH>Project</TH>
                <TH>Status</TH>
                <TH className="text-right">Dates</TH>
              </tr>
            </THead>
            <TBody>
              {liveMilestones.map((m) => (
                <TR key={m.id}>
                  <TD className="font-medium text-fg">{m.title}</TD>
                  <TD className="text-xs">{projectsById.get(m.projectId)?.name}</TD>
                  <TD>
                    <StatusBadge meta={MILESTONE_STATUS[m.status]} />
                  </TD>
                  <TD className="tabular whitespace-nowrap text-right text-xs text-fg-muted">
                    {formatDate(m.startDate)} – {formatDate(m.dueDate)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : (
          <TaskTable
            tasks={current === "lean" ? lean : current === "done" ? finished : actions}
            people={peopleById}
            projects={projectsById}
            statusControl={(t) => (t.ownerSide === "client" ? "check" : null)}
            emptyTitle={current === "lean" ? "No open tasks" : current === "done" ? "Nothing completed yet" : "Nothing needed from your team"}
            emptyDescription={current === "actions" ? "When Lean System needs something from you, it appears here." : undefined}
          />
        )}
      </Panel>
    </>
  );
}
