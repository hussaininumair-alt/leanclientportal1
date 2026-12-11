import { requireArea } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";
import { DemoBanner } from "@/components/layout/demo-banner";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, organization, repo, mode } = await requireArea("workspace");
  const [approvals, threads, notifications, settings] = await Promise.all([
    repo.listApprovals({ status: "pending" }),
    repo.listThreads(),
    repo.listNotifications(),
    repo.getPlatformSettings(),
  ]);

  return (
    <AppShell
      area="workspace"
      user={{ name: user.fullName, email: user.email, role: user.role }}
      context={{ title: organization?.name ?? "Client workspace", subtitle: settings.workspaceName }}
      productName={settings.workspaceName}
      supportEmail={settings.supportEmail}
      counts={{
        approvals: approvals.length,
        messages: threads.filter((t) => t.unread).length,
        notifications: notifications.filter((n) => !n.readAt).length,
      }}
      banner={mode === "demo" ? <DemoBanner user={user} /> : null}
    >
      {children}
    </AppShell>
  );
}
