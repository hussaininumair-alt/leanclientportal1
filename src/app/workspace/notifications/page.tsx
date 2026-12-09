import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { NotificationList } from "@/components/domain/feeds";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const { repo } = await requireArea("workspace");
  const notifications = await repo.listNotifications();
  const unread = notifications.filter((n) => !n.readAt).length;
  return (
    <>
      <PageHeader title="Notifications" description={unread ? `${unread} unread` : "You're all caught up."} />
      <Panel>
        <NotificationList notifications={notifications} />
      </Panel>
    </>
  );
}
