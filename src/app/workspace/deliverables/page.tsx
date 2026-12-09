import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { DeliverableTable } from "@/components/domain/deliverable-table";

export const metadata: Metadata = { title: "Deliverables" };

export default async function DeliverablesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { repo } = await requireArea("workspace");
  const [deliverables, projects] = await Promise.all([repo.listDeliverables(), repo.listProjects()]);
  const inReview = deliverables.filter((d) => ["awaiting_approval", "changes_requested"].includes(d.status));
  const done = deliverables.filter((d) => ["approved", "delivered"].includes(d.status));
  const current = view === "review" || view === "done" ? view : "all";
  const shown = current === "review" ? inReview : current === "done" ? done : deliverables;

  return (
    <>
      <PageHeader title="Deliverables" description="Designs, builds, campaigns and reports shared by Lean System for your review." />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "all", label: "All", href: "/workspace/deliverables", count: deliverables.length },
          { value: "review", label: "In review", href: "/workspace/deliverables?view=review", count: inReview.length },
          { value: "done", label: "Approved & delivered", href: "/workspace/deliverables?view=done", count: done.length },
        ]}
      />
      <Panel>
        <DeliverableTable deliverables={shown} projects={indexById(projects)} />
      </Panel>
    </>
  );
}
