import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, UserPlus, UsersRound } from "lucide-react";
import { EmptyState } from "@/components/shared/states";
import { requireCapability } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { indexById } from "@/lib/data/lookup";
import { formatRelative } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { LinkTabs } from "@/components/ui/tabs";
import { StatusBadge, USER_STATUS } from "@/components/shared/status";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { InviteActions } from "./invite-actions";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; invited?: string }>;
}) {
  const { view, invited } = await searchParams;
  const { user: me, repo, mode } = await requireCapability("admin.users.manage");
  const [users, orgs] = await Promise.all([
    repo.listUsers(),
    repo.listOrganizations(),
  ]);
  const orgsById = indexById(orgs);
  const groups = {
    clients: users.filter((u) => u.organizationId),
    internal: users.filter((u) => !u.organizationId),
    pending: users.filter((u) => u.status !== "active"),
  };
  const current = (
    view && view in groups ? view : "clients"
  ) as keyof typeof groups;
  const invitedUser = invited ? users.find((u) => u.id === invited) : undefined;
  const showActions = groups[current].some((u) => u.status === "invited" && u.id !== me.id);

  return (
    <>
      <PageHeader
        title="Users"
        description="Invite people, assign roles and control access. Roles are enforced by the database, not just this screen."
        actions={
          <Button variant="primary" asChild>
            <Link href="/admin/users/invite">
              <UserPlus /> Invite someone
            </Link>
          </Button>
        }
      />
      {invitedUser && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-success/20 bg-success-soft px-5 py-4 text-[13px] text-success">
          <CircleCheck className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-medium">
              Invitation sent to {invitedUser.email}.
            </span>{" "}
            <span className="text-fg-secondary">
              They&apos;ll appear as active once they open it and choose a
              password.
            </span>
          </span>
        </div>
      )}
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          {
            value: "clients",
            label: "Client users",
            href: "/admin/users",
            count: groups.clients.length,
          },
          {
            value: "internal",
            label: "Lean team",
            href: "/admin/users?view=internal",
            count: groups.internal.length,
          },
          {
            value: "pending",
            label: "Invited & suspended",
            href: "/admin/users?view=pending",
            count: groups.pending.length,
          },
        ]}
      />
      <Panel>
        {groups[current].length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title={
              current === "pending"
                ? "No one is waiting to join"
                : current === "internal"
                  ? "No team members yet"
                  : "No client users yet"
            }
            description={
              current === "clients"
                ? "Invite a client's people once you've added the client."
                : undefined
            }
          />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Name</TH>
                <TH>Organization</TH>
                <TH>Role</TH>
                <TH>Status</TH>
                <TH className="text-right">Last active</TH>
                {showActions && <TH className="text-right">Invitation</TH>}
              </tr>
            </THead>
            <TBody>
              {groups[current].map((u) => (
                <TR key={u.id}>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.fullName} size="md" className="size-7" />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-fg">
                          {u.fullName}
                        </div>
                        <div className="truncate text-xs text-fg-muted">
                          {u.email}
                        </div>
                      </div>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap text-xs">
                    {u.organizationId
                      ? orgsById.get(u.organizationId)?.name
                      : "Lean System"}
                  </TD>
                  <TD>
                    <Badge tone="outline">{ROLE_LABELS[u.role]}</Badge>
                  </TD>
                  <TD>
                    <StatusBadge meta={USER_STATUS[u.status]} />
                    {u.status === "invited" && u.invitedAt && (
                      <div className="mt-1 whitespace-nowrap text-2xs text-fg-muted">Sent {formatRelative(u.invitedAt)}</div>
                    )}
                  </TD>
                  <TD className="whitespace-nowrap text-right text-xs text-fg-muted">
                    {u.lastActiveAt ? formatRelative(u.lastActiveAt) : "Never"}
                  </TD>
                  {showActions && (
                    <TD className="text-right">
                      {u.status === "invited" && u.id !== me.id && (
                        <InviteActions userId={u.id} name={u.fullName} email={u.email} demo={mode === "demo"} />
                      )}
                    </TD>
                  )}
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
