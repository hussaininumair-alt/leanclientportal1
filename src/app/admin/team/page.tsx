import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth/session";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { can, ROLE_LABELS } from "@/lib/auth/permissions";
import { Button } from "@/components/ui/button";
import { daysUntil, formatRelative } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const { user, repo } = await requireCapability("admin.team.view");
  const [staff, projects, tasks] = await Promise.all([repo.listUsers({ internal: true }), repo.listProjects(), repo.listTasks()]);
  const open = tasks.filter((t) => t.status !== "done");

  return (
    <>
      <PageHeader
        title="Team"
        description="Lean System staff, their assignments and current workload."
        actions={
          can(user.role, "admin.users.manage") && (
            <Button variant="primary" asChild>
              <Link href="/admin/users/invite?role=team_member">
                <UserPlus /> Invite team member
              </Link>
            </Button>
          )
        }
      />
      <Panel>
        <Table>
          <THead>
            <tr>
              <TH>Member</TH>
              <TH>Role</TH>
              <TH className="text-right">Projects</TH>
              <TH className="w-48">Open tasks</TH>
              <TH className="text-right">Overdue</TH>
              <TH className="text-right">Last active</TH>
            </tr>
          </THead>
          <TBody>
            {staff.map((u) => {
              const mine = open.filter((t) => t.assigneeId === u.id);
              const overdue = mine.filter((t) => t.dueDate && daysUntil(t.dueDate) < 0).length;
              const projCount = projects.filter((p) => p.status !== "completed" && p.memberIds.includes(u.id)).length;
              const load = Math.min(mine.length / 6, 1);
              return (
                <TR key={u.id}>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.fullName} size="md" className="size-7" />
                      <div>
                        <div className="font-medium text-fg">{u.fullName}</div>
                        <div className="text-xs text-fg-muted">{u.title}</div>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <Badge tone="outline">{ROLE_LABELS[u.role]}</Badge>
                  </TD>
                  <TD className="tabular text-right">{projCount}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="flex h-1.5 w-28 gap-px overflow-hidden rounded-full bg-surface-muted">
                        <div className={cn("h-full rounded-full", load > 0.8 ? "bg-warning" : "bg-accent")} style={{ width: `${load * 100}%` }} />
                      </div>
                      <span className="tabular text-xs text-fg-muted">{mine.length}</span>
                    </div>
                  </TD>
                  <TD className={cn("tabular text-right", overdue ? "font-medium text-danger" : "text-fg-muted")}>{overdue}</TD>
                  <TD className="whitespace-nowrap text-right text-xs text-fg-muted">{u.lastActiveAt ? formatRelative(u.lastActiveAt) : "—"}</TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </Panel>
    </>
  );
}
