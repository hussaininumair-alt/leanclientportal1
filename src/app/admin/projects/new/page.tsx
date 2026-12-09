import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth/session";
import { isInternalRole, ROLE_LABELS } from "@/lib/auth/permissions";
import { PageHeader } from "@/components/layout/page-header";
import { ProjectForm } from "./project-form";

export const metadata: Metadata = { title: "New project" };

/** "Skyline Homes" → "SH"; "Meridian" → "MER". */
function prefixFor(name: string): string {
  const words = name.toUpperCase().replace(/[^A-Z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length >= 2) return words.slice(0, 3).map((w) => w[0]).join("");
  return (words[0] ?? "PRJ").slice(0, 3);
}

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ organization?: string }> }) {
  const { organization } = await searchParams;
  const { user, repo } = await requireCapability("admin.projects.manage");
  const [orgs, projects, people] = await Promise.all([repo.listOrganizations(), repo.listProjects(), repo.listUsers({ internal: true })]);

  const clients = orgs.filter((o) => o.status !== "archived").map((o) => ({ id: o.id, name: o.name }));
  const used = new Set(projects.map((p) => p.code));
  const codeSuggestions = Object.fromEntries(
    clients.map((c) => {
      const prefix = prefixFor(c.name);
      let n = 101 + projects.filter((p) => p.organizationId === c.id).length;
      while (used.has(`${prefix}-${n}`)) n++;
      return [c.id, `${prefix}-${n}`];
    }),
  );
  const staff = people
    .filter((p) => isInternalRole(p.role) && p.status === "active")
    .map((p) => ({ id: p.id, name: p.fullName, role: ROLE_LABELS[p.role] }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Projects" title="New project" description="The client's people see it in their workspace straight away." />
      <ProjectForm
        clients={clients}
        codeSuggestions={codeSuggestions}
        staff={staff}
        defaultOrganizationId={organization && clients.some((c) => c.id === organization) ? organization : ""}
        defaultLeadId={user.id}
        today={new Date().toISOString().slice(0, 10)}
      />
    </div>
  );
}
