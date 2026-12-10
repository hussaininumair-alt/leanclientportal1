import type { Metadata } from "next";
import { MilestoneForm } from "@/components/work/milestone-form";
import { loadWorkContext, WorkHeader } from "../../work-context";

export const metadata: Metadata = { title: "New milestone" };

export default async function NewMilestonePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const ctx = await loadWorkContext(projectId, "admin.milestones.manage");
  // Start where the last milestone ends, or at the project start.
  const last = [...ctx.milestones].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).at(-1);
  const start = last ? last.dueDate : ctx.project.startDate;
  return (
    <div className="mx-auto max-w-4xl">
      <WorkHeader projectId={projectId} projectName={ctx.project.name} title="New milestone" />
      <MilestoneForm
        projectId={projectId}
        clientName={ctx.clientName}
        defaultStartDate={start}
        defaultDueDate={start > ctx.project.dueDate ? start : ctx.project.dueDate}
      />
    </div>
  );
}
