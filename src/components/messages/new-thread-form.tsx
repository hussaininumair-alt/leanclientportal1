"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { Loader2, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, FormError, FormSection, initialFormState, valueOf, type FormState } from "@/components/shared/form";
import { cn } from "@/lib/utils";
import { startConversation } from "@/lib/actions/messages";

export interface AboutGroup {
  /** Client name; shown as an option group when there is more than one. */
  label: string;
  organizationId: string;
  projects: { id: string; name: string }[];
}

export function NewThreadForm({
  area,
  groups,
  defaultAbout = "",
  defaultKind = "message",
}: {
  area: "workspace" | "admin";
  groups: AboutGroup[];
  defaultAbout?: string;
  defaultKind?: "message" | "request";
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(startConversation, initialFormState);
  const fe = state.fieldErrors ?? {};
  const [kind, setKind] = React.useState(valueOf(state, "kind", defaultKind));
  const client = area === "workspace";

  const options = (g: AboutGroup) => (
    <>
      <option value={`org:${g.organizationId}`}>{client ? "General — not about one project" : `${g.label} — general`}</option>
      {g.projects.map((p) => (
        <option key={p.id} value={`prj:${p.id}`}>
          {p.name}
        </option>
      ))}
    </>
  );

  return (
    <form action={action} className="overflow-hidden rounded-2xl border border-line bg-surface">
      {client && (
        <FormSection title="Type" description="Requests are tracked until the Lean System team resolves them.">
          <input type="hidden" name="kind" value={kind} />
          <div role="radiogroup" aria-label="Type" className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["message", "Message", "A question, an update or anything else."],
                ["request", "Change request", "Something you'd like added or changed."],
              ] as const
            ).map(([value, label, hint]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                onClick={() => setKind(value)}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left transition-colors",
                  kind === value ? "border-fg bg-surface-subtle" : "border-line hover:border-line-strong",
                )}
              >
                <span className="block text-[13px] font-medium text-fg">{label}</span>
                <span className="block text-xs text-fg-muted">{hint}</span>
              </button>
            ))}
          </div>
        </FormSection>
      )}

      <FormSection title="Message" description={client ? "Your Lean System team is notified straight away." : "Everyone at the client is notified."}>
        <Field label={client ? "About" : "Client and project"} htmlFor="about" error={fe.about}>
          <Select id="about" name="about" required defaultValue={valueOf(state, "about", defaultAbout)} aria-invalid={!!fe.about}>
            <option value="" disabled>
              Choose…
            </option>
            {groups.length === 1 && groups[0]
              ? options(groups[0])
              : groups.map((g) => (
                  <optgroup key={g.organizationId} label={g.label}>
                    {options(g)}
                  </optgroup>
                ))}
          </Select>
        </Field>
        <Field label="Subject" htmlFor="subject" error={fe.subject}>
          <Input
            id="subject"
            name="subject"
            required
            maxLength={200}
            defaultValue={valueOf(state, "subject")}
            placeholder={kind === "request" ? "e.g. Add a mortgage calculator to listings" : "e.g. Photos for the new tower launch"}
            aria-invalid={!!fe.subject}
          />
        </Field>
        <Field label="Message" htmlFor="body" error={fe.body}>
          <Textarea id="body" name="body" rows={7} required maxLength={10000} defaultValue={valueOf(state, "body")} aria-invalid={!!fe.body} />
        </Field>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-line-subtle bg-surface-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <FormError message={state.error} />
        <div className="ml-auto flex items-center justify-end gap-2">
          <Button asChild variant="ghost">
            <Link href={`/${area}/messages`}>Cancel</Link>
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
            {kind === "request" ? "Send request" : "Send message"}
          </Button>
        </div>
      </div>
    </form>
  );
}
