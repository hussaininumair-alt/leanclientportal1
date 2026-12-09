import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthCard } from "../confirm/page";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Choose a password" };

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (isDemoMode) redirect("/login");
  const { error } = await searchParams;
  const db = await createSupabaseServerClient();
  const { data: auth } = await db.auth.getClaims();
  const userId = auth?.claims.sub;
  const { data: profile } = userId
    ? await db.from("profiles").select("full_name, email, status").eq("id", userId).maybeSingle()
    : { data: null };

  return (
    <AuthCard>
      <SetPasswordForm
        hasSession={!!userId}
        linkError={error ?? null}
        name={profile?.full_name ?? ""}
        email={profile?.email ?? ""}
        invited={profile?.status === "invited"}
      />
    </AuthCard>
  );
}
