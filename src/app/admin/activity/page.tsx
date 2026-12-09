import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { ActivityFeed } from "@/components/domain/feeds";
import type { ActivityEvent } from "@/types/domain";

export const metadata: Metadata = { title: "Activity log" };

export default async function ActivityPage() {
  const { repo } = await requireCapability("admin.activity.view");
  const [events, projects, people] = await Promise.all([repo.listActivity({ limit: 200 }), repo.listProjects(), repo.listUsers()]);
  const peopleById = indexById(people);
  const projectsById = indexById(projects);

  const byDay = new Map<string, ActivityEvent[]>();
  for (const e of events) {
    const day = e.createdAt.slice(0, 10);
    byDay.set(day, [...(byDay.get(day) ?? []), e]);
  }

  return (
    <>
      <PageHeader title="Activity log" description="An append-only record of actions across all client workspaces." />
      <div className="space-y-6">
        {[...byDay.entries()].map(([day, list]) => (
          <Panel key={day} title={formatDate(day, { year: true })}>
            <ActivityFeed events={list} people={peopleById} projects={projectsById} />
          </Panel>
        ))}
      </div>
    </>
  );
}
