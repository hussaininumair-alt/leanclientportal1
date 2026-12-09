"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { Check, CircleCheck, Copy, Loader2, Mail, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, FormError, FormSection, valueOf } from "@/components/shared/form";
import { cn } from "@/lib/utils";
import { inviteUser, type InviteState } from "../actions";

type RoleOption = { value: string; label: string; description: string; client: boolean };

const ROLES: RoleOption[] = [
  { value: "client_admin", label: "Client admin", description: "Sees their company's projects and approves work.", client: true },
  { value: "client_member", label: "Client member", description: "Sees their company's projects. Can't approve.", client: true },
  { value: "project_manager", label: "Project manager", description: "Runs projects, tasks, deliverables and approvals.", client: false },
  { value: "team_member", label: "Team member", description: "Works on the projects they're assigned to.", client: false },
  { value: "super_admin", label: "Super admin", description: "Full access, including users and settings.", client: false },
];

export function InviteForm({
  clients,
  defaultOrganizationId,
  defaultRole,
  demo,
}: {
  clients: { id: string; name: string }[];
  defaultOrganizationId: string;
  defaultRole: string;
  demo: boolean;
}) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteUser, { error: null });
  const [role, setRole] = React.useState(valueOf(state, "role", defaultRole));
  const [delivery, setDelivery] = React.useState(valueOf(state, "delivery", "link"));
  // The result card shows until dismissed; each new invitation is a new object.
  const [dismissed, setDismissed] = React.useState<InviteState["invited"] | null>(null);
  const fe = state.fieldErrors ?? {};
  const isClient = ROLES.find((r) => r.value === role)?.client ?? true;

  if (state.invited && state.invited !== dismissed) {
    const invited = state.invited;
    return <InviteResult invited={invited} demo={demo} onAnother={() => setDismissed(invited)} />;
  }

  return (
    <form key={dismissed ? dismissed.email : "first"} action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <FormSection title="Person" description="Who you're inviting.">
        <Field label="Full name" htmlFor="fullName" error={fe.fullName}>
          <Input id="fullName" name="fullName" defaultValue={valueOf(state, "fullName")} autoComplete="off" maxLength={120} autoFocus aria-invalid={!!fe.fullName} />
        </Field>
        <Field label="Email" htmlFor="email" error={fe.email}>
          <Input id="email" name="email" type="email" defaultValue={valueOf(state, "email")} autoComplete="off" placeholder="name@company.com" aria-invalid={!!fe.email} />
        </Field>
        <Field label="Job title" htmlFor="title" optional error={fe.title}>
          <Input id="title" name="title" defaultValue={valueOf(state, "title")} maxLength={80} placeholder="Marketing head" />
        </Field>
      </FormSection>

      <FormSection title="Access" description="What they can see and do. The database enforces this, not just the screens.">
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-[13px] text-fg-muted">Role</legend>
          {[true, false].map((clientGroup) => (
            <div key={String(clientGroup)} className="space-y-2">
              <div className="pt-1 text-xs text-fg-subtle">{clientGroup ? "Client" : "Lean System team"}</div>
              {ROLES.filter((r) => r.client === clientGroup).map((r) => (
                <label
                  key={r.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                    role === r.value ? "border-ink bg-surface-subtle" : "border-line hover:border-line-strong",
                  )}
                >
                  <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="mt-1 accent-[var(--ink)]" />
                  <span>
                    <span className="block text-[13px] font-medium text-fg">{r.label}</span>
                    <span className="block text-xs text-fg-muted">{r.description}</span>
                  </span>
                </label>
              ))}
            </div>
          ))}
        </fieldset>

        {isClient && (
          <Field label="Client" htmlFor="organizationId" error={fe.organizationId}>
            {clients.length ? (
              <Select id="organizationId" name="organizationId" defaultValue={valueOf(state, "organizationId", defaultOrganizationId)} aria-invalid={!!fe.organizationId}>
                <option value="">Choose a client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            ) : (
              <p className="rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-[13px] text-fg-muted">
                Add a client first.{" "}
                <Link href="/admin/clients/new" className="font-medium text-fg underline underline-offset-2">
                  Add client
                </Link>
              </p>
            )}
          </Field>
        )}
      </FormSection>

      <FormSection title="Invitation" description="How they'll receive it. Either way, they set their own password.">
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { value: "link", icon: Link2, label: "Create a link", description: "Copy it and send it yourself, for example on WhatsApp." },
            { value: "email", icon: Mail, label: "Send an email", description: "Supabase emails the invitation." },
          ].map((d) => (
            <label
              key={d.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                delivery === d.value ? "border-ink bg-surface-subtle" : "border-line hover:border-line-strong",
              )}
            >
              <input type="radio" name="delivery" value={d.value} checked={delivery === d.value} onChange={() => setDelivery(d.value)} className="mt-1 accent-[var(--ink)]" />
              <span>
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
                  <d.icon className="size-3.5" /> {d.label}
                </span>
                <span className="block text-xs text-fg-muted">{d.description}</span>
              </span>
            </label>
          ))}
        </div>
        {delivery === "email" && (
          <p className="text-xs text-fg-muted">
            Supabase&apos;s built-in email sends only a few messages an hour. If it fails, create a link instead.
          </p>
        )}
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-line-subtle bg-surface-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        <div className="sm:mr-auto">
          <FormError message={state.error} />
        </div>
        <Button asChild variant="ghost">
          <Link href="/admin/users">Cancel</Link>
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {delivery === "email" ? "Send invitation" : "Create invitation link"}
        </Button>
      </div>
    </form>
  );
}

function InviteResult({
  invited,
  demo,
  onAnother,
}: {
  invited: NonNullable<InviteState["invited"]>;
  demo: boolean;
  onAnother: () => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    if (!invited.link) return;
    await navigator.clipboard.writeText(invited.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
          <CircleCheck className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-medium text-fg">{invited.name} has been invited</h2>
          <p className="mt-1 text-[13px] text-fg-muted">
            {invited.link
              ? `Send this link to ${invited.email}. It works once: they open it, choose a password and they're in.`
              : demo
                ? "Demo mode doesn't create real accounts or links. They appear under Invited with the role you chose."
                : `We've emailed ${invited.email}.`}
          </p>
        </div>
      </div>

      {invited.link && (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Input readOnly value={invited.link} onFocus={(e) => e.currentTarget.select()} className="tabular text-xs" aria-label="Invitation link" />
          <Button type="button" variant="primary" onClick={copy} className="h-10 shrink-0">
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
          </Button>
        </div>
      )}
      {invited.link && (
        <p className="mt-2 text-xs text-fg-muted">Keep it private: anyone with the link can claim this account until it&apos;s used. Links expire after an hour by default (Supabase → Authentication → Email settings).</p>
      )}

      <div className="mt-6 flex gap-2">
        <Button type="button" onClick={onAnother}>
          Invite someone else
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin/users?view=pending">See invited people</Link>
        </Button>
      </div>
    </div>
  );
}
