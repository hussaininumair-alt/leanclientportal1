import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MilestoneForm } from "@/components/work/milestone-form";
import { DeleteButton } from "@/components/work/delete-button";
import { deleteMilestone } from "../../work-actions";
import { loadWorkContext, WorkHeader } from "../../work-context";

export const metadata: Metadata = { title: "Edit milestone" };

export default async function EditMilestonePage({ params }: { params: Promise<{ projectId: string; milestoneId: string }> }) {
  const { projectId, milestoneId } = await params;
  const ctx = await loadWorkContext(projectId, "admin.milestones.manage");
  const milestone = ctx.milestones.find((m) => m.id === milestoneId);
  if (!milestone) notFound();
  const linked = ctx.tasks.filter((t) => t.milestoneId === milestone.id).length;
  return (
    <div className="mx-auto max-w-4xl">
      <WorkHeader
        projectId={projectId}
        projectName={ctx.project.name}
        title="Edit milestone"
        description={linked ? `${linked} task${linked === 1 ? "" : "s"} linked. Deleting the milestone keeps them.` : undefined}
      />
      <MilestoneForm
        projectId={projectId}
        clientName={ctx.clientName}
        milestone={milestone}
        defaultStartDate={milestone.startDate}
        defaultDueDate={milestone.dueDate}
        footerExtra={<DeleteButton action={deleteMilestone} label="Delete" confirmLabel="Delete milestone" />}
      />
    </div>
  );
}
