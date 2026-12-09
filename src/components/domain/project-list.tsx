import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/states";
import { HealthDot, PROJECT_STATUS, SERVICE_LINE, StatusBadge } from "@/components/shared/status";
import { DueDate } from "@/components/shared/due-date";
import type { Organization, Project, UserProfile } from "@/types/domain";

const progressTone = (p: Project) => (p.health === "off_track" ? "danger" : p.health === "at_risk" ? "warning" : p.status === "completed" ? "success" : "accent");

/** Client-facing project list: calm rows, no internal metadata. */
export function ProjectRows({
  projects,
  people,
  hrefBase,
}: {
  projects: Project[];
  people: Map<string, UserProfile>;
  hrefBase: string;
}) {
  if (!projects.length) {
    return <EmptyState icon={FolderKanban} title="No projects yet" description="Projects appear here as soon as Lean System sets them up for your organization." />;
  }
  return (
    <ul className="divide-y divide-line-subtle">
      {projects.map((p) => {
        const lead = p.leadId ? people.get(p.leadId) : undefined;
        return (
          <li key={p.id}>
            <Link href={`${hrefBase}/${p.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-4 py-3.5 transition-colors hover:bg-surface-subtle md:grid-cols-[minmax(0,1fr)_140px_160px_90px]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <HealthDot health={p.health} />
                  <span className="truncate text-[13px] font-medium text-fg">{p.name}</span>
                  <span className="hidden font-mono text-2xs text-fg-subtle sm:inline">{p.code}</span>
                </div>
                <div className="mt-0.5 truncate pl-4 text-xs text-fg-muted">{SERVICE_LINE[p.serviceLine]}</div>
              </div>
              <div className="justify-self-end md:justify-self-start">
                <StatusBadge meta={PROJECT_STATUS[p.status]} />
              </div>
              <div className="col-span-2 flex items-center gap-2.5 pl-4 md:col-span-1 md:pl-0">
                <Progress value={p.progress} tone={progressTone(p)} className="w-full max-w-28" />
                <span className="tabular w-8 text-xs text-fg-muted">{p.progress}%</span>
              </div>
              <div className="hidden items-center justify-end gap-2 md:flex">
                <DueDate date={p.dueDate} />
                {lead && <Avatar name={lead.fullName} size="xs" />}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Internal project table with client, team and health. */
export function ProjectTable({
  projects,
  people,
  orgs,
}: {
  projects: Project[];
  people: Map<string, UserProfile>;
  orgs: Map<string, Organization>;
}) {
  if (!projects.length) return <EmptyState icon={FolderKanban} title="No projects match" description="Try a different filter." />;
  return (
    <Table>
      <THead>
        <tr>
          <TH>Project</TH>
          <TH>Client</TH>
          <TH>Status</TH>
          <TH>Health</TH>
          <TH className="w-40">Progress</TH>
          <TH>Team</TH>
          <TH className="text-right">Due</TH>
        </tr>
      </THead>
      <TBody>
        {projects.map((p) => (
          <TR key={p.id}>
            <TD className="max-w-72">
              <Link href={`/admin/projects/${p.id}`} className="block truncate font-medium text-fg hover:underline">
                {p.name}
              </Link>
              <div className="truncate font-mono text-2xs text-fg-subtle">
                {p.code} · {SERVICE_LINE[p.serviceLine]}
              </div>
            </TD>
            <TD className="whitespace-nowrap">{orgs.get(p.organizationId)?.name ?? "—"}</TD>
            <TD>
              <StatusBadge meta={PROJECT_STATUS[p.status]} />
            </TD>
            <TD>
              <HealthDot health={p.health} withLabel />
            </TD>
            <TD>
              <div className="flex items-center gap-2">
                <Progress value={p.progress} tone={progressTone(p)} />
                <span className="tabular w-8 text-xs text-fg-muted">{p.progress}%</span>
              </div>
            </TD>
            <TD>
              <AvatarStack names={p.memberIds.map((id) => people.get(id)?.fullName ?? "Unknown")} size="xs" />
            </TD>
            <TD className="text-right">
              <DueDate date={p.dueDate} />
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
