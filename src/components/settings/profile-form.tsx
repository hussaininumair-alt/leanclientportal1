"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Field, FormSection, valueOf } from "@/components/shared/form";
import { SaveBar } from "@/components/settings/save-bar";
import { updateProfile, type SettingsState } from "@/lib/actions/settings";

export function ProfileForm({ fullName, title, email, roleLabel }: { fullName: string; title: string | null; email: string; roleLabel: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateProfile, { error: null });
  const fe = state.fieldErrors ?? {};
  return (
    <form key={state.savedAt ?? "initial"} action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <FormSection title="Profile" description="How you appear to others in projects and messages.">
        <Field label="Full name" htmlFor="fullName" error={fe.fullName}>
          <Input
            id="fullName"
            name="fullName"
            required
            maxLength={120}
            autoComplete="name"
            defaultValue={valueOf(state, "fullName", fullName)}
            aria-invalid={!!fe.fullName}
          />
        </Field>
        <Field label="Job title" htmlFor="title" optional error={fe.title}>
          <Input
            id="title"
            name="title"
            maxLength={120}
            autoComplete="organization-title"
            defaultValue={valueOf(state, "title", title ?? "")}
            aria-invalid={!!fe.title}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" hint="Ask Lean System to change it.">
            <Input id="email" value={email} readOnly disabled />
          </Field>
          <Field label="Role" htmlFor="role">
            <Input id="role" value={roleLabel} readOnly disabled />
          </Field>
        </div>
      </FormSection>
      <SaveBar label="Save profile" pending={pending} error={state.error} savedAt={state.savedAt} />
    </form>
  );
}
