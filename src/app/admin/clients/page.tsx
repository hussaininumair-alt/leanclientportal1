import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CircleCheck, FolderPlus, Plus, UserPlus } from "lucide-react";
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

export const metadata: Metadata = { title: "Clients" };

const SEGMENT = { agency: "Agency", developer: "Developer", consultant: "Consultancy", brokerage: "Brokerage" } as const;

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { created } = await searchParams;
  const { user, repo } = await requireCapability("admin.clients.view");
  const [orgs, projects, people] = await Promise.all([repo.listOrganizations(), repo.listProjects(), repo.listUsers()]);
  const peopleById = indexById(people);
  const activeProjects = countBy(projects.filter((p) => p.status !== "completed"), (p) => p.organizationId);
  const seats = countBy(people.filter((p) => p.organizationId), (p) => p.organizationId!);
  const createdOrg = created ? orgs.find((o) => o.id === created) : undefined;
  const canManage = can(user.role, "admin.clients.manage");

  return (
    <>
      <PageHeader
        title="Clients"
        description="Each client has a separate, private workspace. Their people only ever see their own projects."
        actions={
          canManage && (
            <Button variant="primary" asChild>
              <Link href="/admin/clients/new">
                <Plus /> Add client
              </Link>
            </Button>
          )
        }
      />
      {createdOrg && (
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-success/20 bg-success-soft px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-start gap-2.5 text-success">
            <CircleCheck className="mt-0.5 size-4 shrink-0" />
            <div className="text-[13px]">
              <span className="font-medium">{createdOrg.name} has been added.</span>{" "}
              <span className="text-fg-secondary">Next, invite their people and set up their first project.</span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2 sm:ml-auto">
            {can(user.role, "admin.users.manage") && (
              <Button asChild size="sm">
                <Link href={`/admin/users/invite?organization=${createdOrg.id}`}>
                  <UserPlus /> Invite people
                </Link>
              </Button>
            )}
            {can(user.role, "admin.projects.manage") && (
              <Button asChild size="sm" variant="primary">
                <Link href={`/admin/projects/new?organization=${createdOrg.id}`}>
                  <FolderPlus /> New project
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
      <Panel>
        {orgs.length ? (
          <Table>
            <THead>
              <tr>
                <TH>Client</TH>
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
          <EmptyState
            icon={Building2}
            title="No clients yet"
            description="Add your first client, then invite their people and set up a project."
            action={
              canManage && (
                <Button variant="primary" asChild>
                  <Link href="/admin/clients/new">
                    <Plus /> Add client
                  </Link>
                </Button>
              )
            }
          />
        )}
      </Panel>
    </>
  );
}
