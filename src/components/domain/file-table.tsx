import { Download, FileArchive, FileImage, FileSpreadsheet, FileText, File as FileIcon, FolderClosed } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { formatBytes, formatRelative } from "@/lib/format";
import { FileDeleteButton } from "@/components/work/file-actions";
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
  showProject = true,
  canDelete,
  emptyDescription = "Files shared by you or the Lean team will appear here.",
}: {
  files: FileAsset[];
  people: Map<string, UserProfile>;
  projects: Map<string, Project>;
  showProject?: boolean;
  /** Whether the viewer may delete a file (managers, or the uploader). */
  canDelete?: (file: FileAsset) => boolean;
  emptyDescription?: string;
}) {
  if (!files.length) return <EmptyState compact icon={FolderClosed} title="No files yet" description={emptyDescription} />;
  return (
    <Table>
      <THead>
        <tr>
          <TH>Name</TH>
          {showProject && <TH>Project</TH>}
          <TH>Uploaded by</TH>
          <TH className="text-right">Size</TH>
          <TH className="text-right">Added</TH>
          <TH className="w-20" aria-label="Actions" />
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
                  <a href={`/files/${f.id}`} className="truncate font-medium text-fg hover:underline underline-offset-2" title={`Download ${f.name}`}>
                    {f.name}
                  </a>
                </span>
              </TD>
              {showProject && <TD className="whitespace-nowrap text-xs">{projects.get(f.projectId)?.name}</TD>}
              <TD>
                {by ? (
                  <span className="flex items-center gap-2 whitespace-nowrap text-xs">
                    <Avatar name={by.fullName} size="xs" />
                    {by.fullName}
                  </span>
                ) : (
                  // Clients only see Lean staff assigned to their projects.
                  <span className="whitespace-nowrap text-xs text-fg-muted">Lean System</span>
                )}
              </TD>
              <TD className="tabular whitespace-nowrap text-right text-xs text-fg-muted">{formatBytes(f.sizeBytes)}</TD>
              <TD className="whitespace-nowrap text-right text-xs text-fg-muted">{formatRelative(f.uploadedAt)}</TD>
              <TD>
                <span className="flex items-center justify-end gap-0.5">
                  <a
                    href={`/files/${f.id}`}
                    aria-label={`Download ${f.name}`}
                    title="Download"
                    className="flex size-7 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
                  >
                    <Download className="size-3.5" />
                  </a>
                  {canDelete?.(f) && <FileDeleteButton fileId={f.id} name={f.name} />}
                </span>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
