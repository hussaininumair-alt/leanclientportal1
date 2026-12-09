"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { ApprovalDecisionError, NOTE_MAX_LENGTH, type ApprovalDecisionErrorCode } from "@/lib/data/repository";

export type DecisionState = { error: string | null };

const input = z
  .object({
    approvalId: z.string().min(1).max(64),
    decision: z.enum(["approved", "changes_requested"]),
    note: z
      .string()
      .trim()
      .max(NOTE_MAX_LENGTH, `Keep the note under ${NOTE_MAX_LENGTH} characters.`)
      .transform((v) => v || null),
  })
  .refine((v) => v.decision === "approved" || v.note, {
    message: "Tell the team what needs to change.",
    path: ["note"],
  });

const MESSAGES: Record<ApprovalDecisionErrorCode, string> = {
  forbidden: "Only your organization's admin can decide approvals.",
  not_found: "This approval is no longer available.",
  already_decided: "This approval has already been decided. Refresh to see the latest status.",
  note_required: "Tell the team what needs to change.",
  note_too_long: `Keep the note under ${NOTE_MAX_LENGTH} characters.`,
  unknown: "We couldn't record your decision. Please try again.",
};

/**
 * Approve or request changes on a deliverable.
 * Authorization is checked here and again by the data layer
 * (public.decide_approval() in Supabase mode), which is authoritative.
 */
export async function decideApproval(_prev: DecisionState, form: FormData): Promise<DecisionState> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!can(session.user.role, "workspace.approve")) return { error: MESSAGES.forbidden };

  const parsed = input.safeParse({
    approvalId: form.get("approvalId"),
    decision: form.get("decision"),
    note: form.get("note") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? MESSAGES.unknown };

  try {
    await session.repo.decideApproval(parsed.data);
  } catch (err) {
    if (err instanceof ApprovalDecisionError) return { error: MESSAGES[err.code] };
    console.error("decideApproval failed", err);
    return { error: MESSAGES.unknown };
  }

  // Counts in both shells, overview panels, project pages and admin lists all change.
  revalidatePath("/workspace", "layout");
  revalidatePath("/admin", "layout");
  redirect(`/workspace/approvals?view=decided&decided=${encodeURIComponent(parsed.data.approvalId)}`);
}
