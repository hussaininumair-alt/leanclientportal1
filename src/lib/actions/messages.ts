"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { isClientRole } from "@/lib/auth/permissions";
import { MESSAGE_MAX_LENGTH, SUBJECT_MAX_LENGTH, WorkError } from "@/lib/data/repository";
import type { FormState } from "@/components/shared/form";

/** Reply form state; `sentAt` changes on each successful send so the form can clear itself. */
export interface ReplyState extends FormState {
  sentAt?: number;
}

const body = z
  .string()
  .trim()
  .min(1, "Write a message first.")
  .max(MESSAGE_MAX_LENGTH, "Keep messages under 10,000 characters.");

function refreshMessages(threadId?: string) {
  if (threadId) {
    revalidatePath(`/workspace/messages/${threadId}`);
    revalidatePath(`/admin/messages/${threadId}`);
  }
  revalidatePath("/workspace", "layout");
  revalidatePath("/admin", "layout");
}

function messageOf(e: unknown, fallback: string): string {
  return e instanceof WorkError ? e.message : fallback;
}

export async function sendReply(_prev: ReplyState, form: FormData): Promise<ReplyState> {
  const threadId = String(form.get("threadId") ?? "");
  const values = { body: String(form.get("body") ?? "") };
  const parsed = body.safeParse(values.body);
  if (!threadId) return { error: "That conversation couldn't be found.", values };
  if (!parsed.success) return { error: null, fieldErrors: { body: parsed.error.issues[0]?.message ?? "Write a message first." }, values };
  const { repo } = await requireSession();
  try {
    await repo.postMessage(threadId, parsed.data);
  } catch (e) {
    return { error: messageOf(e, "Your message couldn't be sent. Please try again."), values };
  }
  refreshMessages(threadId);
  return { error: null, sentAt: Date.now() };
}

const startSchema = z.object({
  about: z.string().regex(/^(org|prj):.+$/, "Choose what this is about."),
  kind: z.enum(["message", "request"]),
  subject: z
    .string()
    .trim()
    .min(2, "Enter a subject.")
    .max(SUBJECT_MAX_LENGTH, "Keep the subject under 200 characters."),
  body,
});

const START_FIELDS = ["about", "kind", "subject", "body"];

/**
 * `about` is "org:<organizationId>" for a general conversation or
 * "prj:<projectId>" for one about a project. The project's client is looked
 * up from what the viewer can see, so the form can't pair a project with a
 * different client.
 */
export async function startConversation(_prev: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(START_FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  const { user, repo } = await requireSession();
  const client = isClientRole(user.role);
  const parsed = startSchema.safeParse({ ...values, kind: client ? values.kind || "message" : "message" });
  if (!parsed.success) {
    return { error: null, fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])), values };
  }
  const v = parsed.data;
  const [type, id] = [v.about.slice(0, 3), v.about.slice(4)];
  let organizationId: string;
  let projectId: string | null = null;
  if (type === "prj") {
    const project = await repo.getProject(id);
    if (!project) return { error: null, fieldErrors: { about: "That project isn't available." }, values };
    organizationId = project.organizationId;
    projectId = project.id;
  } else {
    organizationId = id;
  }
  if (client && organizationId !== user.organizationId) {
    return { error: null, fieldErrors: { about: "Choose one of your projects." }, values };
  }

  let threadId: string;
  try {
    const thread = await repo.startThread({ organizationId, projectId, kind: v.kind, subject: v.subject, body: v.body });
    threadId = thread.id;
  } catch (e) {
    if (e instanceof WorkError && e.field) return { error: null, fieldErrors: { [e.field]: e.message }, values };
    return { error: messageOf(e, "The conversation couldn't be started. Please try again."), values };
  }
  refreshMessages();
  redirect(`${client ? "/workspace" : "/admin"}/messages/${encodeURIComponent(threadId)}`);
}

export async function changeThreadStatus(threadId: string, status: "resolved" | "open"): Promise<{ error: string | null }> {
  if (!threadId || (status !== "resolved" && status !== "open")) return { error: "That status isn't valid." };
  const { repo } = await requireSession();
  try {
    await repo.setThreadStatus(threadId, status);
  } catch (e) {
    return { error: messageOf(e, "The conversation couldn't be updated. Please try again.") };
  }
  refreshMessages(threadId);
  return { error: null };
}

/** Called when a thread is opened with unread messages, so the unread counts update. */
export async function markRead(threadId: string): Promise<void> {
  if (!threadId) return;
  const { repo } = await requireSession();
  await repo.markThreadRead(threadId);
  revalidatePath("/workspace", "layout");
  revalidatePath("/admin", "layout");
}
