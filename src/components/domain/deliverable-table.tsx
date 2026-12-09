import { PackageCheck } from "lucide-react";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { DELIVERABLE_STATUS, DELIVERABLE_TYPE, StatusBadge } from "@/components/shared/status";
import { DueDate } from "@/components/shared/due-date";
import { formatRelative } from "@/lib/format";
import type { Deliverable, Project } from "@/types/domain";

export function DeliverableTable({
  deliverables,
  projects,
  showProject = true,
}: {
  deliverables: Deliverable[];
  projects: Map<string, Project>;
  showProject?: boolean;
}) {
  if (!deliverables.length) {
    return <EmptyState icon={PackageCheck} title="No deliverables yet" description="Work shared for review will appear here." />;
  }
  return (
    <Table>
      <THead>
        <tr>
          <TH>Deliverable</TH>
          {showProject && <TH>Project</TH>}
          <TH>Type</TH>
          <TH>Status</TH>
          <TH className="text-right">Version</TH>
          <TH className="text-right">Due</TH>
          <TH className="text-right">Updated</TH>
        </tr>
      </THead>
      <TBody>
        {deliverables.map((d) => (
          <TR key={d.id}>
            <TD className="max-w-80 truncate font-medium text-fg">{d.title}</TD>
            {showProject && <TD className="whitespace-nowrap text-xs">{projects.get(d.projectId)?.name}</TD>}
            <TD className="text-xs">{DELIVERABLE_TYPE[d.type]}</TD>
            <TD>
              <StatusBadge meta={DELIVERABLE_STATUS[d.status]} />
            </TD>
            <TD className="tabular text-right font-mono text-xs text-fg-muted">v{d.version}</TD>
            <TD className="text-right">
              <DueDate date={["approved", "delivered"].includes(d.status) ? null : d.dueDate} />
            </TD>
            <TD className="whitespace-nowrap text-right text-xs text-fg-muted">{formatRelative(d.updatedAt)}</TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
