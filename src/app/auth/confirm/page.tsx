import type { Metadata } from "next";
import { Wordmark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { confirmLink } from "../actions";

export const metadata: Metadata = { title: "Accept invitation" };

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash = "", type = "invite" } = await searchParams;
  const invite = type === "invite";

  return (
    <AuthCard>
      <h1 className="text-[28px] font-medium leading-tight tracking-[-0.025em]">
        {invite ? (
          <>
            You&apos;re <span className="serif-accent">invited.</span>
          </>
        ) : (
          "Continue to Lean Workspace"
        )}
      </h1>
      <p className="mt-2 text-[15px] text-fg-secondary">
        {invite
          ? "Lean System has given you access to Lean Workspace. Accept the invitation, then choose a password."
          : "Continue, then choose a new password."}
      </p>
      <form action={confirmLink} className="mt-8">
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type} />
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!token_hash}>
          {invite ? "Accept invitation" : "Continue"}
        </Button>
      </form>
      {!token_hash && <p className="mt-3 text-[13px] text-danger">This link is incomplete. Open it again from your invitation.</p>}
    </AuthCard>
  );
}

export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <div className="w-full max-w-sm">
        <Wordmark className="mb-10 text-ink" />
        {children}
      </div>
    </main>
  );
}
