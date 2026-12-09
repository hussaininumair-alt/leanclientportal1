import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireArea } from "@/lib/auth/session";
import { ProjectDetail } from "@/components/domain/project-detail";

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const { repo } = await requireArea("admin");
  const project = await repo.getProject(projectId);
  return { title: project?.name ?? "Project" };
}

export default async function AdminProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { repo } = await requireArea("admin");
  const project = await repo.getProject(projectId);
  if (!project) notFound();
  const organization = await repo.getOrganization(project.organizationId);
  return <ProjectDetail project={project} repo={repo} audience="internal" organization={organization} />;
}
