import type { Metadata } from "next";
import { Info } from "lucide-react";
import { requireArea } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { ApprovalList } from "@/components/domain/approval-list";
import { Notice } from "@/components/shared/states";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { user, repo } = await requireArea("workspace");
  const [approvals, projects, people] = await Promise.all([repo.listApprovals(), repo.listProjects(), repo.listUsers()]);
  const pending = approvals.filter((a) => a.status === "pending");
  const decided = approvals.filter((a) => a.status !== "pending");
  const current = view === "decided" ? "decided" : "pending";
  const canDecide = can(user.role, "workspace.approve");

  return (
    <>
      <PageHeader title="Approvals" description="Review work and give a clear decision so delivery can continue." />
      {!canDecide && (
        <div className="mb-4">
          <Notice icon={Info}>Approvals are decided by your organization&apos;s admin. You can review everything here.</Notice>
        </div>
      )}
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "pending", label: "Waiting for decision", href: "/workspace/approvals", count: pending.length },
          { value: "decided", label: "Decided", href: "/workspace/approvals?view=decided", count: decided.length },
        ]}
      />
      <Panel>
        <ApprovalList
          approvals={current === "pending" ? pending : decided}
          people={indexById(people)}
          projects={indexById(projects)}
          canDecide={canDecide}
          projectHrefBase="/workspace/projects"
        />
      </Panel>
    </>
  );
}
