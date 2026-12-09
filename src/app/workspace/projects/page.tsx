import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { LinkTabs } from "@/components/ui/tabs";
import { ProjectRows } from "@/components/domain/project-list";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = "active" } = await searchParams;
  const { repo } = await requireArea("workspace");
  const [projects, people] = await Promise.all([repo.listProjects(), repo.listUsers()]);
  const active = projects.filter((p) => p.status !== "completed");
  const completed = projects.filter((p) => p.status === "completed");
  const shown = view === "completed" ? completed : active;

  return (
    <>
      <PageHeader title="Projects" description="Every engagement Lean System is delivering for your organization." />
      <LinkTabs
        className="mb-4"
        active={view === "completed" ? "completed" : "active"}
        items={[
          { value: "active", label: "Active", href: "/workspace/projects", count: active.length },
          { value: "completed", label: "Completed", href: "/workspace/projects?view=completed", count: completed.length },
        ]}
      />
      <Panel>
        <ProjectRows projects={shown} people={indexById(people)} hrefBase="/workspace/projects" />
      </Panel>
    </>
  );
}
