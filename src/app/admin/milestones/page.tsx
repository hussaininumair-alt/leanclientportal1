import type { Metadata } from "next";
import Link from "next/link";
import { requireArea } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { indexById } from "@/lib/data/lookup";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Timeline } from "@/components/domain/timeline";
import { MILESTONE_STATUS, StatusBadge } from "@/components/shared/status";
import { DueDate } from "@/components/shared/due-date";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Milestones" };

export default async function AdminMilestones() {
  const { user, repo } = await requireArea("admin");
  const manage = can(user.role, "admin.milestones.manage");
  const [milestones, projects, orgs] = await Promise.all([repo.listMilestones(), repo.listProjects(), repo.listOrganizations()]);
  const projectsById = indexById(projects);
  const orgsById = indexById(orgs);
  const active = projects.filter((p) => p.status !== "completed");
  const live = milestones
    .filter((m) => m.status !== "completed" && projectsById.get(m.projectId)?.status !== "completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <>
      <PageHeader
        title="Milestones"
        description={manage ? "Delivery schedule across every active engagement. Add milestones from a project's page." : "Delivery schedule across your projects."}
      />
      <div className="space-y-6">
        <Panel title="Schedule">
          <Timeline projects={active} milestones={milestones.filter((m) => active.some((p) => p.id === m.projectId))} hrefBase="/admin/projects" />
        </Panel>
        <Panel title="Open milestones" description={`${live.length} not yet completed`}>
          <Table>
            <THead>
              <tr>
                <TH>Milestone</TH>
                <TH>Project</TH>
                <TH>Client</TH>
                <TH>Status</TH>
                <TH>Window</TH>
                <TH className="text-right">Due</TH>
              </tr>
            </THead>
            <TBody>
              {live.map((m) => {
                const p = projectsById.get(m.projectId);
                return (
                  <TR key={m.id}>
                    <TD className="font-medium text-fg">
                      {manage ? (
                        <Link href={`/admin/projects/${m.projectId}/milestones/${m.id}`} className="hover:underline underline-offset-2">
                          {m.title}
                        </Link>
                      ) : (
                        m.title
                      )}
                    </TD>
                    <TD className="whitespace-nowrap text-xs">
                      {p && (
                        <Link href={`/admin/projects/${p.id}`} className="hover:underline">
                          {p.name}
                        </Link>
                      )}
                    </TD>
                    <TD className="whitespace-nowrap text-xs">{p ? orgsById.get(p.organizationId)?.name : ""}</TD>
                    <TD>
                      <StatusBadge meta={MILESTONE_STATUS[m.status]} />
                    </TD>
                    <TD className="tabular whitespace-nowrap text-xs text-fg-muted">
                      {formatDate(m.startDate)} – {formatDate(m.dueDate)}
                    </TD>
                    <TD className="text-right">
                      <DueDate date={m.dueDate} />
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Panel>
      </div>
    </>
  );
}
