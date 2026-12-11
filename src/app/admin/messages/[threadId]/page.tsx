import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { ThreadView } from "@/components/messages/thread-view";

export const metadata: Metadata = { title: "Conversation" };

export default async function AdminThreadPage({ params }: { params: Promise<{ threadId: string }> }) {
  const [{ threadId }, { user, repo, mode }] = await Promise.all([params, requireArea("admin")]);
  const [data, people] = await Promise.all([repo.getThread(threadId), repo.listUsers()]);
  if (!data) notFound();
  const [project, organization] = await Promise.all([
    data.thread.projectId ? repo.getProject(data.thread.projectId) : null,
    repo.getOrganization(data.thread.organizationId),
  ]);
  return (
    <ThreadView
      area="admin"
      data={data}
      viewer={user}
      people={indexById(people)}
      project={project}
      organization={organization}
      live={mode === "supabase"}
    />
  );
}
