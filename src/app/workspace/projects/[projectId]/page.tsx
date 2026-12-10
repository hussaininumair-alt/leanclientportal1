import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireArea } from "@/lib/auth/session";
import { ProjectDetail } from "@/components/domain/project-detail";

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const { repo } = await requireArea("workspace");
  const project = await repo.getProject(projectId);
  return { title: project?.name ?? "Project" };
}

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { user, repo, organization } = await requireArea("workspace");
  // Returns null for projects outside the viewer's organization (RLS) → 404, never 403, to avoid leaking existence.
  const project = await repo.getProject(projectId);
  if (!project) notFound();
  return <ProjectDetail project={project} repo={repo} audience="client" organization={organization} viewer={user} />;
}
