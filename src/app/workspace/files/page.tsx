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
  const [files, projects, people, settings] = await Promise.all([
    repo.listFiles(),
    repo.listProjects(),
    repo.listUsers(),
    repo.getPlatformSettings(),
  ]);
  const uploadable = projects.filter((p) => p.status !== "completed").map((p) => ({ id: p.id, name: p.name }));
  return (
    <>
      <PageHeader
        title="Files"
        description="Documents and assets shared between your team and Lean System. Stored privately per project."
      />
      <div className="space-y-4">
        {!settings.clientUploadsEnabled && (
          <p className="rounded-xl border border-line bg-surface-subtle px-4 py-3 text-[13px] text-fg-secondary">
            File uploads are turned off for client accounts. To share a file, send it to your Lean System team
            {settings.supportEmail ? (
              <>
                {" "}at{" "}
                <a href={`mailto:${settings.supportEmail}`} className="font-medium text-fg underline underline-offset-2">
                  {settings.supportEmail}
                </a>
              </>
            ) : null}
            .
          </p>
        )}
        {settings.clientUploadsEnabled && uploadable.length > 0 && (
          <FileUploader projects={uploadable} defaultProjectId={uploadable.some((p) => p.id === projectParam) ? projectParam : undefined} />
        )}
        <Panel>
          <FileTable files={files} people={indexById(people)} projects={indexById(projects)} canDelete={(f) => f.uploadedById === user.id} />
        </Panel>
      </div>
    </>
  );
}
