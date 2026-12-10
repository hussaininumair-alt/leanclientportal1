import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { FileTable } from "@/components/domain/file-table";
import { FileUploader } from "@/components/work/file-uploader";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const { project: projectParam } = await searchParams;
  const { user, repo } = await requireArea("workspace");
  const [files, projects, people] = await Promise.all([repo.listFiles(), repo.listProjects(), repo.listUsers()]);
  const uploadable = projects.filter((p) => p.status !== "completed").map((p) => ({ id: p.id, name: p.name }));
  return (
    <>
      <PageHeader
        title="Files"
        description="Documents and assets shared between your team and Lean System. Stored privately per project."
      />
      <div className="space-y-4">
        {uploadable.length > 0 && (
          <FileUploader projects={uploadable} defaultProjectId={uploadable.some((p) => p.id === projectParam) ? projectParam : undefined} />
        )}
        <Panel>
          <FileTable files={files} people={indexById(people)} projects={indexById(projects)} canDelete={(f) => f.uploadedById === user.id} />
        </Panel>
      </div>
    </>
  );
}
