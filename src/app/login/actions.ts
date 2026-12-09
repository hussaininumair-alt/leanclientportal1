"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemoMode } from "@/lib/env";
import { homePathFor } from "@/lib/auth/permissions";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SignInState = { error: string | null };

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

/** Only allow same-site relative redirects. */
function safeNext(value: FormDataEntryValue | null): string | null {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : null;
}

export async function signInWithPassword(_: SignInState, form: FormData): Promise<SignInState> {
  if (isDemoMode) return { error: "Password sign-in is disabled in demonstration mode." };
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid details." };

  const db = await createSupabaseServerClient();
  const { data, error } = await db.auth.signInWithPassword(parsed.data);
  if (error) {
    // Only genuine credential failures get the credential message; anything
    // else (network, outage, rate limit) must not look like a wrong password.
    if (error.code === "invalid_credentials" || error.status === 400) return { error: "Email or password is incorrect." };
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again." };
    console.error("signInWithPassword failed", error);
    return { error: "We couldn't reach the sign-in service. Please try again shortly." };
  }
  if (!data.user) return { error: "Email or password is incorrect." };

  const { data: profile } = await db.from("profiles").select("role,status").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.status !== "active") {
    await db.auth.signOut();
    return { error: "Your account is not active. Contact your Lean System project manager." };
  }
  redirect(safeNext(form.get("next")) ?? homePathFor(profile.role));
}

export async function signInAsDemoPersona(form: FormData): Promise<void> {
  if (!isDemoMode) throw new Error("Demo personas are unavailable.");
  const { findDemoUser } = await import("@/lib/data/demo-repository");
  const user = findDemoUser(String(form.get("userId") ?? ""));
  if (!user) redirect("/login");
  (await cookies()).set(DEMO_SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect(homePathFor(user.role));
}

export async function signOut(): Promise<void> {
  if (isDemoMode) {
    (await cookies()).delete(DEMO_SESSION_COOKIE);
  } else {
    const db = await createSupabaseServerClient();
    await db.auth.signOut();
  }
  redirect("/login");
}
