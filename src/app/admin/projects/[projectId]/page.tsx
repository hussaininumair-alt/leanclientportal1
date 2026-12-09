import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireArea } from "@/lib/auth/session";
import { ProjectDetail } from "@/components/domain/project-detail";
import { Notice } from "@/components/shared/states";
import { CircleCheck } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const { repo } = await requireArea("admin");
  const project = await repo.getProject(projectId);
  return { title: project?.name ?? "Project" };
}

export default async function AdminProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ projectId }, { created }] = await Promise.all([params, searchParams]);
  const { repo } = await requireArea("admin");
  const project = await repo.getProject(projectId);
  if (!project) notFound();
  const organization = await repo.getOrganization(project.organizationId);
  return (
    <>
      {created && (
        <div className="mb-5">
          <Notice tone="success" icon={CircleCheck}>
            <span className="font-medium">Project created.</span> {organization?.name ?? "The client"}&apos;s people can see it in their workspace now.
          </Notice>
        </div>
      )}
      <ProjectDetail project={project} repo={repo} audience="internal" organization={organization} />
    </>
  );
}
