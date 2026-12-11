import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth/session";
import { PageHeader } from "@/components/layout/page-header";
import { NewThreadForm } from "@/components/messages/new-thread-form";

export const metadata: Metadata = { title: "New message" };

export default async function NewWorkspaceThreadPage({ searchParams }: { searchParams: Promise<{ project?: string; kind?: string }> }) {
  const [{ project, kind }, { user, organization, repo }] = await Promise.all([searchParams, requireCapability("workspace.message")]);
  const orgId = user.organizationId!;
  const projects = await repo.listProjects({ organizationId: orgId });
  const isRequest = kind === "request";
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/workspace/messages" className="mb-3 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ChevronLeft className="size-3.5" /> Messages & requests
      </Link>
      <PageHeader
        title={isRequest ? "New change request" : "New message"}
        description="Write to your Lean System team. Replies appear in Messages & requests, and we'll notify you."
      />
      <NewThreadForm
        area="workspace"
        groups={[{ label: organization?.name ?? "Your company", organizationId: orgId, projects: projects.map((p) => ({ id: p.id, name: p.name })) }]}
        defaultAbout={projects.some((p) => p.id === project) ? `prj:${project}` : `org:${orgId}`}
        defaultKind={isRequest ? "request" : "message"}
      />
    </div>
  );
}
