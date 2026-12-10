import type { Metadata } from "next";
import { TaskForm } from "@/components/work/task-form";
import { loadWorkContext, WorkHeader } from "../../work-context";

export const metadata: Metadata = { title: "New task" };

export default async function NewTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ milestone?: string; owner?: string }>;
}) {
  const [{ projectId }, { milestone, owner }] = await Promise.all([params, searchParams]);
  const ctx = await loadWorkContext(projectId, "admin.tasks.assign");
  const forClient = owner === "client";
  return (
    <div className="mx-auto max-w-4xl">
      <WorkHeader
        projectId={projectId}
        projectName={ctx.project.name}
        title={forClient ? "New action item" : "New task"}
        description={forClient ? `Something ${ctx.clientName} needs to do to keep the project moving.` : undefined}
      />
      <TaskForm
        projectId={projectId}
        clientName={ctx.clientName}
        milestones={ctx.milestones.map((m) => ({ id: m.id, title: m.title }))}
        team={ctx.team}
        clientPeople={ctx.clientPeople}
        defaultMilestoneId={ctx.milestones.some((m) => m.id === milestone) ? milestone : ""}
        defaultOwnerSide={forClient ? "client" : "lean"}
      />
    </div>
  );
}
