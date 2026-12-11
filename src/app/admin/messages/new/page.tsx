import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireArea } from "@/lib/auth/session";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/states";
import { NewThreadForm, type AboutGroup } from "@/components/messages/new-thread-form";

export const metadata: Metadata = { title: "New message" };

export default async function NewAdminThreadPage({ searchParams }: { searchParams: Promise<{ org?: string; project?: string }> }) {
  const [{ org, project }, { repo }] = await Promise.all([searchParams, requireArea("admin")]);
  const [organizations, projects] = await Promise.all([repo.listOrganizations(), repo.listProjects()]);
  const groups: AboutGroup[] = organizations.map((o) => ({
    label: o.name,
    organizationId: o.id,
    projects: projects.filter((p) => p.organizationId === o.id).map((p) => ({ id: p.id, name: p.name })),
  }));
  const defaultAbout = projects.some((p) => p.id === project)
    ? `prj:${project}`
    : organizations.some((o) => o.id === org)
      ? `org:${org}`
      : "";
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/admin/messages" className="mb-3 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ChevronLeft className="size-3.5" /> Messages
      </Link>
      <PageHeader title="New message" description="Start a conversation with a client. Everyone at the client can read and reply." />
      {groups.length ? (
        <NewThreadForm area="admin" groups={groups} defaultAbout={defaultAbout} />
      ) : (
        <div className="rounded-2xl border border-line bg-surface">
          <EmptyState title="No clients yet" description="Add a client before starting a conversation." />
        </div>
      )}
    </div>
  );
}
