"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, initialFormState, type FormState } from "@/components/shared/form";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { setPassword } from "../actions";

/**
 * Invitation emails from Supabase land here with the session in the URL
 * fragment (#access_token=…), which the server can't see. Pick it up in the
 * browser, store it as cookies, then re-render with the session.
 */
const noSubscribe = () => () => {};

function useFragmentSession(hasSession: boolean): "none" | "working" | "failed" | "unknown" {
  const router = useRouter();
  // The fragment only exists in the browser; null during server render and hydration.
  const hash = React.useSyncExternalStore(noSubscribe, () => window.location.hash, () => null);
  const [failed, setFailed] = React.useState(false);
  const tokens = React.useMemo(() => {
    if (!hash) return null;
    const params = new URLSearchParams(hash.slice(1));
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    return access_token && refresh_token ? { access_token, refresh_token } : null;
  }, [hash]);

  React.useEffect(() => {
    if (hasSession || !tokens) return;
    history.replaceState(null, "", window.location.pathname + window.location.search);
    createSupabaseBrowserClient()
      .auth.setSession(tokens)
      .then(({ error }) => {
        if (error) setFailed(true);
        else router.refresh();
      });
  }, [hasSession, tokens, router]);

  if (hash === null) return "unknown";
  if (failed) return "failed";
  return tokens ? "working" : "none";
}

export function SetPasswordForm({
  hasSession,
  linkError,
  name,
  email,
  invited,
}: {
  hasSession: boolean;
  linkError: string | null;
  name: string;
  email: string;
  invited: boolean;
}) {
  const fragment = useFragmentSession(hasSession);
  const [state, action, pending] = useActionState<FormState, FormData>(setPassword, initialFormState);
  const fe = state.fieldErrors ?? {};

  if (!hasSession && (fragment === "working" || fragment === "unknown")) {
    return (
      <p className="flex items-center gap-2 text-[15px] text-fg-secondary">
        <Loader2 className="size-4 animate-spin" /> Opening your invitation…
      </p>
    );
  }

  if (!hasSession) {
    return (
      <>
        <h1 className="text-[28px] font-medium leading-tight tracking-[-0.025em]">This link has expired</h1>
        <p className="mt-2 text-[15px] text-fg-secondary">
          {linkError === "invalid"
            ? "The link is incomplete."
            : "Invitation links work once and expire after a while."}{" "}
          Ask Lean System to send you a new one.
        </p>
        <Button asChild variant="secondary" className="mt-8">
          <a href="/login">Go to sign in</a>
        </Button>
      </>
    );
  }

  const firstName = name.split(" ")[0];
  return (
    <>
      <h1 className="text-[28px] font-medium leading-tight tracking-[-0.025em]">
        {invited ? `Welcome${firstName ? `, ${firstName}` : ""}` : "Choose a new password"}
      </h1>
      <p className="mt-2 text-[15px] text-fg-secondary">
        {invited ? "Choose a password to finish setting up your account." : "Choose a new password for your account."}
        {email && <span className="mt-1 block text-[13px] text-fg-muted">{email}</span>}
      </p>
      <form action={action} noValidate className="mt-8 space-y-5">
        {/* Lets password managers save the right account. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <Field label="Password" htmlFor="password" error={fe.password} hint="At least 8 characters.">
          <Input id="password" name="password" type="password" autoComplete="new-password" autoFocus aria-invalid={!!fe.password} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={fe.confirm}>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" aria-invalid={!!fe.confirm} />
        </Field>
        <FormError message={state.error} />
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {invited ? "Set password and continue" : "Save password"}
        </Button>
      </form>
    </>
  );
}
