import { Download, FileArchive, FileImage, FileSpreadsheet, FileText, File as FileIcon, FolderClosed } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { formatBytes, formatRelative } from "@/lib/format";
import type { FileAsset, Project, UserProfile } from "@/types/domain";

function iconFor(mime: string) {
  if (mime.startsWith("image/")) return FileImage;
  if (mime === "application/pdf") return FileText;
  if (mime.includes("zip")) return FileArchive;
  if (mime.includes("sheet") || mime.includes("csv")) return FileSpreadsheet;
  return FileIcon;
}

export function FileTable({
  files,
  people,
  projects,
}: {
  files: FileAsset[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
}) {
  if (!files.length) return <EmptyState icon={FolderClosed} title="No files yet" description="Files shared by you or the Lean team will appear here." />;
  return (
    <Table>
      <THead>
        <tr>
          <TH>Name</TH>
          <TH>Project</TH>
          <TH>Uploaded by</TH>
          <TH className="text-right">Size</TH>
          <TH className="text-right">Added</TH>
          <TH className="w-10" aria-label="Actions" />
        </tr>
      </THead>
      <TBody>
        {files.map((f) => {
          const Icon = iconFor(f.mimeType);
          const by = people.get(f.uploadedById);
          return (
            <TR key={f.id}>
              <TD className="max-w-80">
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4 shrink-0 text-fg-muted" strokeWidth={1.75} />
                  <span className="truncate font-medium text-fg">{f.name}</span>
                </span>
              </TD>
              <TD className="whitespace-nowrap text-xs">{projects.get(f.projectId)?.name}</TD>
              <TD>
                {by && (
                  <span className="flex items-center gap-2 whitespace-nowrap text-xs">
                    <Avatar name={by.fullName} size="xs" />
                    {by.fullName}
                  </span>
                )}
              </TD>
              <TD className="tabular whitespace-nowrap text-right text-xs text-fg-muted">{formatBytes(f.sizeBytes)}</TD>
              <TD className="whitespace-nowrap text-right text-xs text-fg-muted">{formatRelative(f.uploadedAt)}</TD>
              <TD>
                {/* Signed URL download is generated server-side in the Files phase */}
                <span title="Downloads enabled with Supabase Storage" className="flex justify-end text-fg-subtle">
                  <Download className="size-4" />
                </span>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
