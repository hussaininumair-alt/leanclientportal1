import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { LinkTabs } from "@/components/ui/tabs";
import { ThreadList } from "@/components/domain/feeds";
import { LiveThread } from "@/components/messages/live-thread";

export const metadata: Metadata = { title: "Messages" };

const VIEWS = ["reply", "waiting", "requests", "resolved"] as const;
type View = (typeof VIEWS)[number];

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [{ view }, { user, repo, mode }] = await Promise.all([searchParams, requireArea("admin")]);
  const [threads, projects, people, organizations] = await Promise.all([
    repo.listThreads(),
    repo.listProjects(),
    repo.listUsers(),
    repo.listOrganizations(),
  ]);
  const current: View = VIEWS.includes(view as View) ? (view as View) : "reply";
  const groups: Record<View, typeof threads> = {
    reply: threads.filter((t) => t.status === "awaiting_lean" || t.status === "open"),
    waiting: threads.filter((t) => t.status === "awaiting_client"),
    requests: threads.filter((t) => t.kind === "request" && t.status !== "resolved"),
    resolved: threads.filter((t) => t.status === "resolved"),
  };
  const EMPTY: Record<View, { title: string; description: string }> = {
    reply: { title: "Nothing needs a reply", description: "New client messages and replies land here." },
    waiting: { title: "Nothing waiting on clients", description: "Conversations where Lean spoke last appear here." },
    requests: { title: "No open requests", description: "Change requests raised by clients appear here until resolved." },
    resolved: { title: "Nothing resolved yet", description: "Resolved conversations are kept here." },
  };

  return (
    <>
      <PageHeader
        title="Messages"
        description="Conversations and change requests from every client you work with."
        actions={
          <Button asChild variant="primary">
            <Link href="/admin/messages/new">
              <Plus /> New message
            </Link>
          </Button>
        }
      />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "reply", label: "Needs reply", href: "/admin/messages", count: groups.reply.length },
          { value: "waiting", label: "Waiting on client", href: "/admin/messages?view=waiting", count: groups.waiting.length },
          { value: "requests", label: "Requests", href: "/admin/messages?view=requests", count: groups.requests.length },
          { value: "resolved", label: "Resolved", href: "/admin/messages?view=resolved", count: groups.resolved.length },
        ]}
      />
      <LiveThread viewerId={user.id} live={mode === "supabase"} />
      <Panel>
        <ThreadList
          area="admin"
          threads={groups[current]}
          people={indexById(people)}
          projects={indexById(projects)}
          organizations={indexById(organizations)}
          empty={EMPTY[current]}
        />
      </Panel>
    </>
  );
}
