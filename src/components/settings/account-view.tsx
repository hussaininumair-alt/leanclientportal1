import { PageHeader } from "@/components/layout/page-header";
import { ProfileForm } from "@/components/settings/profile-form";
import { PasswordForm } from "@/components/settings/password-form";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import type { Session } from "@/lib/auth/session";

/** Your own account: profile and password. Same page in both areas. */
export function AccountView({ session }: { session: Session }) {
  const { user, organization, mode } = session;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Account settings"
        description={organization ? `Your account at ${organization.name}.` : "Your Lean System account."}
      />
      <ProfileForm fullName={user.fullName} title={user.title} email={user.email} roleLabel={ROLE_LABELS[user.role]} />
      <PasswordForm disabledReason={mode === "demo" ? "Demo accounts sign in without a password." : undefined} />
    </div>
  );
}
