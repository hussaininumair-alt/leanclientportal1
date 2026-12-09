import { requireArea } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";
import { DemoBanner } from "@/components/layout/demo-banner";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, repo, mode } = await requireArea("admin");
  const [approvals, myTasks, notifications] = await Promise.all([
    repo.listApprovals({ status: "pending" }),
    repo.listTasks({ assigneeId: user.id }),
    repo.listNotifications(),
  ]);

  return (
    <AppShell
      area="admin"
      user={{ name: user.fullName, email: user.email, role: user.role }}
      context={{ title: "Lean System", subtitle: "Administration" }}
      counts={{
        approvals: approvals.length,
        tasks: myTasks.filter((t) => t.status !== "done").length,
        notifications: notifications.filter((n) => !n.readAt).length,
      }}
      banner={mode === "demo" ? <DemoBanner user={user} /> : null}
    >
      {children}
    </AppShell>
  );
}
