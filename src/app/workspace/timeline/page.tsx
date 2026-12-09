import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Timeline } from "@/components/domain/timeline";
import { EmptyState } from "@/components/shared/states";
import { CalendarRange } from "lucide-react";

export const metadata: Metadata = { title: "Timeline" };

export default async function TimelinePage() {
  const { repo } = await requireArea("workspace");
  const [projects, milestones] = await Promise.all([repo.listProjects(), repo.listMilestones()]);
  const active = projects.filter((p) => p.status !== "completed");
  return (
    <>
      <PageHeader title="Timeline" description="Milestones across your active projects. Dates update as soon as plans change." />
      <Panel>
        {active.length ? (
          <Timeline projects={active} milestones={milestones.filter((m) => active.some((p) => p.id === m.projectId))} hrefBase="/workspace/projects" />
        ) : (
          <EmptyState icon={CalendarRange} title="No active projects" />
        )}
      </Panel>
    </>
  );
}
