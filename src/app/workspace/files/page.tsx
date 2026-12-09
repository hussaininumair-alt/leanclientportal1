import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { FileTable } from "@/components/domain/file-table";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage() {
  const { repo } = await requireArea("workspace");
  const [files, projects, people] = await Promise.all([repo.listFiles(), repo.listProjects(), repo.listUsers()]);
  return (
    <>
      <PageHeader
        title="Files"
        description="Documents and assets shared between your team and Lean System. Stored privately per project."
        actions={
          <Button variant="primary" disabled title="Uploads are enabled once Supabase Storage is connected">
            <Upload /> Upload
          </Button>
        }
      />
      <Panel>
        <FileTable files={files} people={indexById(people)} projects={indexById(projects)} />
      </Panel>
    </>
  );
}
