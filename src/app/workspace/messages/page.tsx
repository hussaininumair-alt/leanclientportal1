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

export const metadata: Metadata = { title: "Messages & requests" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { user, repo, mode } = await requireArea("workspace");
  const [threads, projects, people] = await Promise.all([repo.listThreads(), repo.listProjects(), repo.listUsers()]);
  const current = view === "requests" || view === "resolved" ? view : "open";
  const open = threads.filter((t) => t.status !== "resolved");
  const requests = open.filter((t) => t.kind === "request");
  const resolved = threads.filter((t) => t.status === "resolved");
  const shown = current === "requests" ? requests : current === "resolved" ? resolved : open;

  return (
    <>
      <PageHeader
        title="Messages & requests"
        description="Talk to your Lean System team, or raise a change request against a project."
        actions={
          <>
            <Button asChild>
              <Link href="/workspace/messages/new?kind=request">Raise a request</Link>
            </Button>
            <Button asChild variant="primary">
              <Link href="/workspace/messages/new">
                <Plus /> New message
              </Link>
            </Button>
          </>
        }
      />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "open", label: "Open", href: "/workspace/messages", count: open.length },
          { value: "requests", label: "Requests", href: "/workspace/messages?view=requests", count: requests.length },
          { value: "resolved", label: "Resolved", href: "/workspace/messages?view=resolved", count: resolved.length },
        ]}
      />
      <LiveThread viewerId={user.id} live={mode === "supabase"} />
      <Panel>
        <ThreadList
          threads={shown}
          people={indexById(people)}
          projects={indexById(projects)}
          empty={
            current === "resolved"
              ? { title: "Nothing resolved yet", description: "Conversations you or the Lean team mark resolved appear here." }
              : current === "requests"
                ? { title: "No open requests", description: "Raise a request when you'd like something added or changed." }
                : undefined
          }
        />
      </Panel>
    </>
  );
}
