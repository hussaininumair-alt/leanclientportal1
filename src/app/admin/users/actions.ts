"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCapability } from "@/lib/auth/session";
import { isClientRole } from "@/lib/auth/permissions";
import { OnboardingError } from "@/lib/data/repository";
import { appOrigin } from "@/lib/app-url";
import type { FormState } from "@/components/shared/form";

export interface InviteState extends FormState {
  invited?: { name: string; email: string; link: string | null };
}

const ROLES = ["client_admin", "client_member", "project_manager", "team_member", "super_admin"] as const;

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter their name.").max(120, "Keep the name under 120 characters."),
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
    role: z.enum(ROLES, { error: "Choose a role." }),
    organizationId: z.string().trim(),
    title: z.string().trim().max(80, "Keep the job title under 80 characters."),
    delivery: z.enum(["email", "link"]),
  })
  .refine((v) => !isClientRole(v.role) || v.organizationId.length > 0, {
    path: ["organizationId"],
    message: "Choose the client this person belongs to.",
  });

export async function inviteUser(_prev: InviteState, form: FormData): Promise<InviteState> {
  const values = Object.fromEntries(
    ["fullName", "email", "role", "organizationId", "title", "delivery"].map((k) => [k, String(form.get(k) ?? "")]),
  );
  const { repo } = await requireCapability("admin.users.manage");

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { error: null, fieldErrors, values };
  }
  const v = parsed.data;

  let result;
  try {
    result = await repo.inviteUser({
      email: v.email,
      fullName: v.fullName,
      role: v.role,
      organizationId: isClientRole(v.role) ? v.organizationId : null,
      title: v.title || null,
      delivery: v.delivery,
      appOrigin: await appOrigin(),
    });
  } catch (e) {
    if (e instanceof OnboardingError && e.code === "email_taken") {
      return { error: null, fieldErrors: { email: e.message }, values };
    }
    return { error: e instanceof OnboardingError ? e.message : "The invitation couldn't be created. Please try again.", values };
  }

  revalidatePath("/admin", "layout");
  if (v.delivery === "email") {
    redirect(`/admin/users?view=pending&invited=${encodeURIComponent(result.user.id)}`);
  }
  return { error: null, invited: { name: result.user.fullName, email: result.user.email, link: result.link } };
}

// ─── Pending invitations ────────────────────────────────────────────
export async function resendInvite(userId: string, delivery: "email" | "link"): Promise<{ error: string | null; link?: string | null }> {
  if (!userId || (delivery !== "email" && delivery !== "link")) return { error: "That request isn't valid." };
  const { repo } = await requireCapability("admin.users.manage");
  try {
    const { link } = await repo.resendInvitation({ userId, delivery, appOrigin: await appOrigin() });
    revalidatePath("/admin/users");
    return { error: null, link };
  } catch (e) {
    return { error: e instanceof OnboardingError ? e.message : "The invitation couldn't be resent. Please try again." };
  }
}

export async function cancelInvite(userId: string): Promise<{ error: string | null }> {
  if (!userId) return { error: "That request isn't valid." };
  const { repo } = await requireCapability("admin.users.manage");
  try {
    await repo.cancelInvitation(userId);
  } catch (e) {
    return { error: e instanceof OnboardingError ? e.message : "The invitation couldn't be cancelled. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { error: null };
}
