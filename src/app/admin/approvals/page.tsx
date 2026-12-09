import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { ApprovalList } from "@/components/domain/approval-list";

export const metadata: Metadata = { title: "Approvals" };

export default async function AdminApprovals({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { repo } = await requireArea("admin");
  const [approvals, projects, people] = await Promise.all([repo.listApprovals(), repo.listProjects(), repo.listUsers()]);
  const groups = {
    pending: approvals.filter((a) => a.status === "pending"),
    changes: approvals.filter((a) => a.status === "changes_requested"),
    approved: approvals.filter((a) => a.status === "approved"),
  };
  const current = (view && view in groups ? view : "pending") as keyof typeof groups;

  return (
    <>
      <PageHeader title="Approvals" description="Client sign-off requests. Only client admins can approve or request changes." />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "pending", label: "Awaiting client", href: "/admin/approvals", count: groups.pending.length },
          { value: "changes", label: "Changes requested", href: "/admin/approvals?view=changes", count: groups.changes.length },
          { value: "approved", label: "Approved", href: "/admin/approvals?view=approved", count: groups.approved.length },
        ]}
      />
      <Panel>
        <ApprovalList
          approvals={groups[current]}
          people={indexById(people)}
          projects={indexById(projects)}
          canDecide={false}
          lockedLabel="Waiting on client admin"
          projectHrefBase="/admin/projects"
        />
      </Panel>
    </>
  );
}
