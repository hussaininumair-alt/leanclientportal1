import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { PROJECT_HEALTH, PROJECT_STATUS, StatusBadge } from "@/components/shared/status";
import { ProgressRing } from "@/components/dashboard/progress-ring";
import { formatDate } from "@/lib/format";
import type { Organization, Project, UserProfile } from "@/types/domain";

const ringTone = (p: Project) =>
  p.status === "completed" ? "success" : p.health === "off_track" ? "danger" : p.health === "at_risk" ? "warning" : "default";

/** Project summary table: name, client, lead, due date, status and a progress ring. */
export function ProjectSummary({
  projects,
  people,
  orgs,
  hrefBase,
  emptyDescription,
}: {
  projects: Project[];
  people: Map<string, UserProfile>;
  orgs?: Map<string, Organization>;
  hrefBase: string;
  emptyDescription: string;
}) {
  if (!projects.length) return <EmptyState compact icon={FolderKanban} title="No projects yet" description={emptyDescription} />;
  return (
    <Table>
      <THead>
        <tr>
          <TH>Project</TH>
          {orgs && <TH className="hidden lg:table-cell">Client</TH>}
          <TH className="hidden 2xl:table-cell">Project lead</TH>
          <TH className="hidden md:table-cell">Due date</TH>
          <TH className="hidden sm:table-cell">Status</TH>
          <TH className="text-right">Progress</TH>
        </tr>
      </THead>
      <TBody>
        {projects.map((p) => {
          const lead = p.leadId ? people.get(p.leadId) : undefined;
          const status = p.status !== "completed" && p.health !== "on_track" ? PROJECT_HEALTH[p.health] : PROJECT_STATUS[p.status];
          return (
            <TR key={p.id}>
              <TD className="max-w-56">
                <Link href={`${hrefBase}/${p.id}`} className="block truncate font-medium text-fg hover:underline">
                  {p.name}
                </Link>
              </TD>
              {orgs && <TD className="hidden max-w-48 truncate lg:table-cell">{orgs.get(p.organizationId)?.name ?? "—"}</TD>}
              <TD className="hidden 2xl:table-cell">
                {lead ? (
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <Avatar name={lead.fullName} size="xs" />
                    {lead.fullName}
                  </span>
                ) : (
                  <span className="text-fg-subtle">Unassigned</span>
                )}
              </TD>
              <TD className="tabular hidden whitespace-nowrap md:table-cell">{formatDate(p.dueDate)}</TD>
              <TD className="hidden sm:table-cell">
                <StatusBadge meta={status} dot={false} />
              </TD>
              <TD className="text-right">
                <ProgressRing value={p.progress} tone={ringTone(p)} />
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
