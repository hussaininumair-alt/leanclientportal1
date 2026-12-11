"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { env } from "@/lib/env";
import { requireCapability, requireSession } from "@/lib/auth/session";
import { WorkError } from "@/lib/data/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/shared/form";

/** Settings forms stay on the page; `savedAt` changes on each successful save. */
export interface SettingsState extends FormState {
  savedAt?: number;
}

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));
}

function failure(e: unknown, values: FormState["values"], fallback: string): SettingsState {
  if (e instanceof WorkError) {
    return e.field ? { error: null, fieldErrors: { [e.field]: e.message }, values } : { error: e.message, values };
  }
  return { error: fallback, values };
}

// ─── Platform settings (Super Admin) ────────────────────────────────
const platformSchema = z.object({
  workspaceName: z.string().trim().min(2, "Enter a workspace name.").max(60, "Keep the name under 60 characters."),
  supportEmail: z.union([z.literal(""), z.email("Enter a valid email address, or leave it empty.").max(254)]),
  clientUploadsEnabled: z.enum(["on", ""]),
  defaultAccountManagerId: z.string(),
});
const PLATFORM_FIELDS = ["workspaceName", "supportEmail", "clientUploadsEnabled", "defaultAccountManagerId"];

export async function savePlatformSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const values = Object.fromEntries(PLATFORM_FIELDS.map((k) => [k, String(form.get(k) ?? "").trim()]));
  const { repo } = await requireCapability("admin.settings.manage");
  const parsed = platformSchema.safeParse(values);
  if (!parsed.success) return { error: null, fieldErrors: fieldErrorsOf(parsed.error), values };
  const v = parsed.data;
  try {
    await repo.savePlatformSettings({
      workspaceName: v.workspaceName,
      supportEmail: v.supportEmail || null,
      clientUploadsEnabled: v.clientUploadsEnabled === "on",
      defaultAccountManagerId: v.defaultAccountManagerId || null,
    });
  } catch (e) {
    return failure(e, values, "The settings couldn't be saved. Please try again.");
  }
  revalidatePath("/", "layout");
  return { error: null, values, savedAt: Date.now() };
}

// ─── Own profile (everyone) ─────────────────────────────────────────
const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(120, "Keep your name under 120 characters."),
  title: z.string().trim().max(120, "Keep your job title under 120 characters."),
});

export async function updateProfile(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const values = { fullName: String(form.get("fullName") ?? ""), title: String(form.get("title") ?? "") };
  const { repo } = await requireSession();
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { error: null, fieldErrors: fieldErrorsOf(parsed.error), values };
  try {
    await repo.updateMyProfile({ fullName: parsed.data.fullName, title: parsed.data.title || null });
  } catch (e) {
    return failure(e, values, "Your profile couldn't be saved. Please try again.");
  }
  revalidatePath("/", "layout");
  return { error: null, values, savedAt: Date.now() };
}

// ─── Password (everyone, Supabase mode) ─────────────────────────────
const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match." })
  .refine((v) => v.password !== v.current, { path: ["password"], message: "Choose a password you haven't used here." });

export async function changePassword(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { user, mode } = await requireSession();
  if (mode === "demo") return { error: "Demo accounts don't have passwords." };
  const parsed = passwordSchema.safeParse({
    current: String(form.get("current") ?? ""),
    password: String(form.get("password") ?? ""),
    confirm: String(form.get("confirm") ?? ""),
  });
  // Passwords are never echoed back into the form.
  if (!parsed.success) return { error: null, fieldErrors: fieldErrorsOf(parsed.error) };

  // Confirm the current password on a separate, throwaway client so the
  // person's own session is untouched, then end that extra session.
  const check = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInError } = await check.auth.signInWithPassword({ email: user.email, password: parsed.data.current });
  if (signInError) {
    if (/rate|too many/i.test(signInError.message)) return { error: "Too many attempts. Wait a few minutes and try again." };
    return { error: null, fieldErrors: { current: "That isn't your current password." } };
  }
  await check.auth.signOut({ scope: "local" });

  const db = await createSupabaseServerClient();
  const { error } = await db.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (/different from the old password/i.test(error.message)) {
      return { error: null, fieldErrors: { password: "Choose a password you haven't used here." } };
    }
    if (/weak|pwned|leaked/i.test(error.message)) {
      return { error: null, fieldErrors: { password: "That password is too easy to guess. Choose a stronger one." } };
    }
    console.error("[settings] password change failed", error.message);
    return { error: "Your password couldn't be changed. Please try again." };
  }
  return { error: null, savedAt: Date.now() };
}
