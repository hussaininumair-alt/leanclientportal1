import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireArea } from "@/lib/auth/session";
import { indexById } from "@/lib/data/lookup";
import { ThreadView } from "@/components/messages/thread-view";

export const metadata: Metadata = { title: "Conversation" };

export default async function WorkspaceThreadPage({ params }: { params: Promise<{ threadId: string }> }) {
  const [{ threadId }, { user, organization, repo, mode }] = await Promise.all([params, requireArea("workspace")]);
  const [data, people] = await Promise.all([repo.getThread(threadId), repo.listUsers()]);
  if (!data) notFound();
  const project = data.thread.projectId ? await repo.getProject(data.thread.projectId) : null;
  return (
    <ThreadView
      area="workspace"
      data={data}
      viewer={user}
      people={indexById(people)}
      project={project}
      organization={organization}
      live={mode === "supabase"}
    />
  );
}
