"use client";

import * as React from "react";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Field, FormSection } from "@/components/shared/form";
import { SaveBar } from "@/components/settings/save-bar";
import { changePassword, type SettingsState } from "@/lib/actions/settings";

export function PasswordForm({ disabledReason }: { disabledReason?: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(changePassword, { error: null });
  const fe = state.fieldErrors ?? {};
  const field = (id: "current" | "password" | "confirm", label: string, autoComplete: string, hint?: string) => (
    <Field label={label} htmlFor={id} error={fe[id]} hint={hint}>
      <Input
        id={id}
        name={id}
        type="password"
        required
        maxLength={72}
        autoComplete={autoComplete}
        disabled={!!disabledReason}
        aria-invalid={!!fe[id]}
      />
    </Field>
  );
  return (
    <form action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <FormSection title="Password" description={disabledReason ?? "You'll stay signed in on this device."}>
        {field("current", "Current password", "current-password")}
        {field("password", "New password", "new-password", "At least 8 characters.")}
        {field("confirm", "Confirm new password", "new-password")}
      </FormSection>
      <SaveBar label="Change password" pending={pending} error={state.error} savedAt={state.savedAt} />
    </form>
  );
}
