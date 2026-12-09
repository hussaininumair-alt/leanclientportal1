import Link from "next/link";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { requireArea } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { LinkTabs } from "@/components/ui/tabs";
import { ProjectTable } from "@/components/domain/project-list";

export const metadata: Metadata = { title: "Projects" };

export default async function AdminProjects({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { user, repo } = await requireArea("admin");
  const [projects, orgs, people] = await Promise.all([repo.listProjects(), repo.listOrganizations(), repo.listUsers()]);
  const groups = {
    active: projects.filter((p) => !["completed", "planning"].includes(p.status)),
    planning: projects.filter((p) => p.status === "planning"),
    attention: projects.filter((p) => p.status !== "completed" && p.health !== "on_track"),
    completed: projects.filter((p) => p.status === "completed"),
  };
  const current = (view && view in groups ? view : "active") as keyof typeof groups;

  return (
    <>
      <PageHeader
        title="Projects"
        description="All client engagements, their health and delivery teams."
        actions={
          can(user.role, "admin.projects.manage") && (
            <Button variant="primary" asChild>
              <Link href="/admin/projects/new">
                <Plus /> New project
              </Link>
            </Button>
          )
        }
      />
      <LinkTabs
        className="mb-4"
        active={current}
        items={[
          { value: "active", label: "In delivery", href: "/admin/projects", count: groups.active.length },
          { value: "planning", label: "Planning", href: "/admin/projects?view=planning", count: groups.planning.length },
          { value: "attention", label: "Needs attention", href: "/admin/projects?view=attention", count: groups.attention.length },
          { value: "completed", label: "Completed", href: "/admin/projects?view=completed", count: groups.completed.length },
        ]}
      />
      <Panel>
        <ProjectTable projects={groups[current]} people={indexById(people)} orgs={indexById(orgs)} />
      </Panel>
    </>
  );
}
