import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";
import { PageHeader } from "@/components/layout/page-header";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Invite someone" };

const ROLES = new Set(["client_admin", "client_member", "project_manager", "team_member", "super_admin"]);

export default async function InvitePage({ searchParams }: { searchParams: Promise<{ organization?: string; role?: string }> }) {
  const { organization, role } = await searchParams;
  const { repo } = await requireCapability("admin.users.manage");
  const orgs = await repo.listOrganizations();
  const clients = orgs.filter((o) => o.status !== "archived").map((o) => ({ id: o.id, name: o.name }));

  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Users" title="Invite someone" description="Give a client's people or a Lean System colleague access to the workspace." />
      <InviteForm
        clients={clients}
        defaultOrganizationId={organization && clients.some((c) => c.id === organization) ? organization : ""}
        defaultRole={role && ROLES.has(role) ? role : "client_admin"}
        demo={isDemoMode}
      />
    </div>
  );
}
