import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isClientRole } from "@/lib/auth/permissions";
import { OnboardingError, type InviteUserInput, type InviteUserResult } from "@/lib/data/repository";
import * as map from "@/lib/data/mappers";
import type { UserProfile } from "@/types/domain";

/**
 * Invite someone to Lean Workspace (Supabase mode).
 *
 * Uses the secret key, which bypasses RLS, so the caller's permission is
 * checked here as well as in the server action. Steps:
 *  1. create the Auth user and either send Supabase's invitation email or
 *     generate a single-use link to share;
 *  2. set the profile's role, organization and invitation stamp.
 * The profile stays "invited" until the person sets a password and calls
 * public.accept_invitation(). If step 2 fails the Auth user is removed.
 */
export async function inviteUserWithSupabase(inviter: UserProfile, input: InviteUserInput): Promise<InviteUserResult> {
  if (inviter.role !== "super_admin") throw new OnboardingError("forbidden");

  const email = input.email.trim().toLowerCase();
  const clientRole = isClientRole(input.role);
  if (clientRole && !input.organizationId) throw new OnboardingError("invalid", "Choose the client this person belongs to.");
  const organizationId = clientRole ? input.organizationId : null;

  let admin: ReturnType<typeof createSupabaseAdminClient>;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    throw new OnboardingError(
      "not_configured",
      "Invitations need the Supabase secret key. Add SUPABASE_SECRET_KEY to the app's environment variables and redeploy.",
    );
  }

  if (organizationId) {
    const { data: org } = await admin.from("organizations").select("id").eq("id", organizationId).maybeSingle();
    if (!org) throw new OnboardingError("not_found", "That client no longer exists.");
  }
  const { data: existing } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existing) throw new OnboardingError("email_taken", "Someone with this email already has an account.");

  const metadata = { full_name: input.fullName.trim() };
  let userId: string;
  let link: string | null = null;

  if (input.delivery === "link") {
    const { data, error } = await admin.auth.admin.generateLink({
      type: "invite",
      email,
      options: { data: metadata, redirectTo: `${input.appOrigin}/auth/set-password` },
    });
    if (error || !data.user) {
      console.error("[invite] generateLink failed", error);
      throw toOnboardingError(error?.message);
    }
    userId = data.user.id;
    // Our own confirm route verifies the token server-side, so the link works
    // without adding it to Supabase's redirect allow list.
    link = `${input.appOrigin}/auth/confirm?type=invite&token_hash=${encodeURIComponent(data.properties.hashed_token)}`;
  } else {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: metadata,
      redirectTo: `${input.appOrigin}/auth/set-password`,
    });
    if (error || !data.user) {
      // A failed send can still leave an Auth user behind; remove it so the
      // invitation can be retried.
      const { data: orphan } = await admin.from("profiles").select("id, invited_at").eq("email", email).maybeSingle();
      if (orphan && !orphan.invited_at) await admin.auth.admin.deleteUser(orphan.id);
      throw toOnboardingError(error?.message, true);
    }
    userId = data.user.id;
  }

  const { data: row, error: updateError } = await admin
    .from("profiles")
    .update({
      full_name: input.fullName.trim(),
      role: input.role,
      organization_id: organizationId,
      title: input.title?.trim() || null,
      status: "invited",
      invited_by: inviter.id,
      invited_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select("*")
    .single();
  if (updateError || !row) {
    console.error("[invite] profile update failed", updateError);
    await admin.auth.admin.deleteUser(userId);
    throw new OnboardingError("unknown", "The invitation couldn't be completed. Nothing was saved; please try again.");
  }

  return { user: map.profile(row), link };
}

function toOnboardingError(message = "", sendingEmail = false): OnboardingError {
  if (/already (been )?registered|already exists|email_exists/i.test(message)) {
    return new OnboardingError("email_taken", "Someone with this email already has an account.");
  }
  if (/rate limit/i.test(message)) {
    return new OnboardingError(
      "email_failed",
      "Supabase's email limit was reached, so the invitation wasn't sent. Use “Create a link” instead, or set up your own email sender in Supabase.",
    );
  }
  if (sendingEmail) {
    return new OnboardingError(
      "email_failed",
      "The invitation email couldn't be sent. Use “Create a link” instead, or check the email settings in Supabase.",
    );
  }
  if (/invalid.*email|email.*invalid/i.test(message)) return new OnboardingError("invalid", "That email address isn't valid.");
  return new OnboardingError("unknown", "The invitation couldn't be created. Please try again.");
}
