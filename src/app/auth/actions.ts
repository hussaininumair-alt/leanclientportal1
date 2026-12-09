"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isDemoMode } from "@/lib/env";
import { homePathFor } from "@/lib/auth/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/shared/form";

const OTP_TYPES: EmailOtpType[] = ["invite", "recovery", "magiclink", "email"];

/**
 * Claim a single-use link. Runs on a button press, not on page load, so
 * link previews (WhatsApp, mail scanners) can't use the token up first.
 */
export async function confirmLink(form: FormData): Promise<void> {
  if (isDemoMode) redirect("/login");
  const tokenHash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "") as EmailOtpType;
  if (!tokenHash || !OTP_TYPES.includes(type)) redirect("/auth/set-password?error=invalid");

  const db = await createSupabaseServerClient();
  const { error } = await db.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) redirect("/auth/set-password?error=expired");
  redirect("/auth/set-password");
}

const passwordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match." });

export async function setPassword(_prev: FormState, form: FormData): Promise<FormState> {
  if (isDemoMode) redirect("/login");
  const parsed = passwordSchema.safeParse({ password: String(form.get("password") ?? ""), confirm: String(form.get("confirm") ?? "") });
  if (!parsed.success) {
    return { error: null, fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }

  const db = await createSupabaseServerClient();
  const { data: auth } = await db.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return { error: "This link has expired. Ask Lean System to send you a new invitation." };

  const { error: pwError } = await db.auth.updateUser({ password: parsed.data.password });
  if (pwError && !/different from the old password/i.test(pwError.message)) {
    if (/weak|pwned|leaked/i.test(pwError.message)) {
      return { error: null, fieldErrors: { password: "That password is too easy to guess. Choose a stronger one." } };
    }
    return { error: "Your password couldn't be saved. Please try again." };
  }

  // Activate an invited account. An already active account (password reset) is fine.
  const { data: profile } = await db.from("profiles").select("role, status").eq("id", userId).maybeSingle();
  if (profile?.status === "invited") {
    const { error } = await db.rpc("accept_invitation");
    if (error) return { error: "Your account couldn't be activated. Contact Lean System and we'll sort it out." };
  } else if (profile?.status !== "active") {
    return { error: "Your account isn't active. Contact Lean System." };
  }
  redirect(profile ? homePathFor(profile.role) : "/login");
}
