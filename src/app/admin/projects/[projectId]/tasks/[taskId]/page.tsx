import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TaskForm } from "@/components/work/task-form";
import { DeleteButton } from "@/components/work/delete-button";
import { deleteTask } from "../../work-actions";
import { loadWorkContext, WorkHeader } from "../../work-context";

export const metadata: Metadata = { title: "Edit task" };

export default async function EditTaskPage({ params }: { params: Promise<{ projectId: string; taskId: string }> }) {
  const { projectId, taskId } = await params;
  const ctx = await loadWorkContext(projectId, "admin.tasks.assign");
  const task = ctx.tasks.find((t) => t.id === taskId);
  if (!task) notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <WorkHeader projectId={projectId} projectName={ctx.project.name} title="Edit task" />
      <TaskForm
        projectId={projectId}
        clientName={ctx.clientName}
        task={task}
        milestones={ctx.milestones.map((m) => ({ id: m.id, title: m.title }))}
        team={ctx.team}
        clientPeople={ctx.clientPeople}
        footerExtra={<DeleteButton action={deleteTask} label="Delete" confirmLabel="Delete task" />}
      />
    </div>
  );
}
