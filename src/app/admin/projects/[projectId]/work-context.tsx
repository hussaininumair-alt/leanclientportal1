import "server-only";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth/session";
import { isClientRole } from "@/lib/auth/permissions";
import { PageHeader } from "@/components/layout/page-header";
import type { Capability } from "@/lib/auth/permissions";

/** Everything the task and milestone forms need for one project. */
export async function loadWorkContext(projectId: string, capability: Capability) {
  const { repo } = await requireCapability(capability);
  const project = await repo.getProject(projectId);
  if (!project) notFound();
  const [organization, milestones, tasks, people] = await Promise.all([
    repo.getOrganization(project.organizationId),
    repo.listMilestones({ projectId }),
    repo.listTasks({ projectId }),
    repo.listUsers(),
  ]);
  const available = people.filter((p) => p.status !== "suspended");
  // Same rule as save_task(): managers, or team members on this project.
  const team = available
    .filter((p) => p.role === "super_admin" || p.role === "project_manager" || (p.role === "team_member" && project.memberIds.includes(p.id)))
    .map((p) => ({ id: p.id, name: p.fullName }));
  const clientPeople = available
    .filter((p) => isClientRole(p.role) && p.organizationId === project.organizationId)
    .map((p) => ({ id: p.id, name: p.status === "invited" ? `${p.fullName} (invited)` : p.fullName }));
  return {
    project,
    clientName: organization?.name ?? "the client",
    milestones,
    tasks,
    team,
    clientPeople,
  };
}

export function WorkHeader({ projectId, projectName, title, description }: { projectId: string; projectName: string; title: string; description?: string }) {
  return (
    <>
      <Link href={`/admin/projects/${projectId}`} className="mb-3 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ChevronLeft className="size-3.5" /> {projectName}
      </Link>
      <PageHeader title={title} description={description} />
    </>
  );
}
