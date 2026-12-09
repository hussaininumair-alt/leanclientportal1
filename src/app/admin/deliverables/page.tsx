import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { DeliverableTable } from "@/components/domain/deliverable-table";

export const metadata: Metadata = { title: "Deliverables" };

export default async function AdminDeliverables({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { repo } = await requireCapability("admin.deliverables.manage");
  const [deliverables, projects] = await Promise.all([repo.listDeliverables(), repo.listProjects()]);
  const groups = {
    all: deliverables,
    internal: deliverables.filter((d) => ["draft", "internal_review"].includes(d.status)),
    client: deliverables.filter((d) => ["awaiting_approval", "changes_requested"].includes(d.status)),
    done: deliverables.filter((d) => ["approved", "delivered"].includes(d.status)),
  };
  const current = (view && view in groups ? view : "all") as keyof typeof groups;

  return (
    <>
      <PageHeader title="Deliverables" description="Drafts and internal reviews stay hidden from clients until shared." />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "all", label: "All", href: "/admin/deliverables", count: groups.all.length },
          { value: "internal", label: "Internal", href: "/admin/deliverables?view=internal", count: groups.internal.length },
          { value: "client", label: "With client", href: "/admin/deliverables?view=client", count: groups.client.length },
          { value: "done", label: "Approved & delivered", href: "/admin/deliverables?view=done", count: groups.done.length },
        ]}
      />
      <Panel>
        <DeliverableTable deliverables={groups[current]} projects={indexById(projects)} />
      </Panel>
    </>
  );
}
