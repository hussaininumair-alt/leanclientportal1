import type { Metadata } from "next";
import { Building2, Plus } from "lucide-react";
import { requireCapability } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { indexById, countBy } from "@/lib/data/lookup";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/shared/states";
import { ORG_STATUS, StatusBadge } from "@/components/shared/status";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Organizations" };

const SEGMENT = { agency: "Agency", developer: "Developer", consultant: "Consultancy", brokerage: "Brokerage" } as const;

export default async function ClientsPage() {
  const { user, repo } = await requireCapability("admin.clients.view");
  const [orgs, projects, people] = await Promise.all([repo.listOrganizations(), repo.listProjects(), repo.listUsers()]);
  const peopleById = indexById(people);
  const activeProjects = countBy(projects.filter((p) => p.status !== "completed"), (p) => p.organizationId);
  const seats = countBy(people.filter((p) => p.organizationId), (p) => p.organizationId!);

  return (
    <>
      <PageHeader
        title="Client organizations"
        description="Each organization is a fully isolated workspace. Client users only ever see their own organization's data."
        actions={
          can(user.role, "admin.clients.manage") && (
            <Button variant="primary" disabled title="Organization onboarding ships in the next phase">
              <Plus /> Add organization
            </Button>
          )
        }
      />
      <Panel>
        {orgs.length ? (
          <Table>
            <THead>
              <tr>
                <TH>Organization</TH>
                <TH>Segment</TH>
                <TH>Status</TH>
                <TH className="text-right">Active projects</TH>
                <TH className="text-right">Users</TH>
                <TH>Account manager</TH>
                <TH className="text-right">Client since</TH>
              </tr>
            </THead>
            <TBody>
              {orgs.map((o) => {
                const am = o.accountManagerId ? peopleById.get(o.accountManagerId) : undefined;
                return (
                  <TR key={o.id}>
                    <TD>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-7 items-center justify-center rounded-md border border-line bg-surface-subtle text-2xs font-semibold text-fg-secondary">
                          {o.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="font-medium text-fg">{o.name}</div>
                          <div className="text-xs text-fg-muted">{o.city}</div>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-xs">{SEGMENT[o.segment]}</TD>
                    <TD>
                      <StatusBadge meta={ORG_STATUS[o.status]} />
                    </TD>
                    <TD className="tabular text-right">{activeProjects[o.id] ?? 0}</TD>
                    <TD className="tabular text-right">{seats[o.id] ?? 0}</TD>
                    <TD>
                      {am && (
                        <span className="flex items-center gap-2 whitespace-nowrap text-xs">
                          <Avatar name={am.fullName} size="xs" />
                          {am.fullName}
                        </span>
                      )}
                    </TD>
                    <TD className="whitespace-nowrap text-right text-xs text-fg-muted">{formatDate(o.createdAt, { year: true })}</TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : (
          <EmptyState icon={Building2} title="No client organizations yet" />
        )}
      </Panel>
    </>
  );
}
