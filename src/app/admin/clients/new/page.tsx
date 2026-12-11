import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth/session";
import { isInternalRole } from "@/lib/auth/permissions";
import { PageHeader } from "@/components/layout/page-header";
import { ClientForm } from "./client-form";

export const metadata: Metadata = { title: "Add client" };

export default async function NewClientPage() {
  const { user, repo } = await requireCapability("admin.clients.manage");
  const [people, settings] = await Promise.all([repo.listUsers({ internal: true }), repo.getPlatformSettings()]);
  const staff = people
    .filter((p) => isInternalRole(p.role) && p.status === "active")
    .map((p) => ({ id: p.id, name: p.fullName }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Clients"
        title="Add a client"
        description="Next you can invite the client's people and set up their first project."
      />
      <ClientForm
        staff={staff}
        defaultManagerId={staff.some((s) => s.id === settings.defaultAccountManagerId) ? settings.defaultAccountManagerId! : user.id}
      />
    </div>
  );
}
