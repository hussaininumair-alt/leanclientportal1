"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Avatar } from "@/components/ui/avatar";
import { Field, FormError, FormSection, initialFormState, valueOf, type FormState } from "@/components/shared/form";
import { cn } from "@/lib/utils";
import { createProject } from "../actions";

export interface StaffOption {
  id: string;
  name: string;
  role: string;
}

const SERVICES = [
  ["website", "Website"],
  ["lead_generation", "Lead generation"],
  ["advertising", "Digital advertising"],
  ["whatsapp_automation", "WhatsApp automation"],
  ["lead_qualification", "Lead qualification"],
] as const;

export function ProjectForm({
  clients,
  codeSuggestions,
  staff,
  defaultOrganizationId,
  defaultLeadId,
  today,
}: {
  clients: { id: string; name: string }[];
  /** organizationId → next free project code */
  codeSuggestions: Record<string, string>;
  staff: StaffOption[];
  defaultOrganizationId: string;
  defaultLeadId: string;
  today: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createProject, initialFormState);
  const fe = state.fieldErrors ?? {};
  const [orgId, setOrgId] = React.useState(valueOf(state, "organizationId", defaultOrganizationId));
  const [code, setCode] = React.useState(valueOf(state, "code", codeSuggestions[defaultOrganizationId] ?? ""));
  const [codeEdited, setCodeEdited] = React.useState(false);
  const [leadId, setLeadId] = React.useState(valueOf(state, "leadId", defaultLeadId));
  const initialMembers = state.values?.memberIds;
  const [members, setMembers] = React.useState<Set<string>>(new Set(Array.isArray(initialMembers) ? initialMembers : []));

  const chooseClient = (id: string) => {
    setOrgId(id);
    if (!codeEdited) setCode(codeSuggestions[id] ?? "");
  };
  const toggle = (id: string) =>
    setMembers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (!clients.length) {
    return (
      <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
        <p className="text-sm font-medium text-fg">Add a client first</p>
        <p className="mt-1 text-[13px] text-fg-muted">Every project belongs to a client.</p>
        <Button asChild variant="primary" className="mt-4">
          <Link href="/admin/clients/new">Add client</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <FormSection title="Project" description="What you're delivering, and for whom.">
        <Field label="Client" htmlFor="organizationId" error={fe.organizationId}>
          <Select id="organizationId" name="organizationId" value={orgId} onChange={(e) => chooseClient(e.target.value)} aria-invalid={!!fe.organizationId}>
            <option value="">Choose a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_150px]">
          <Field label="Project name" htmlFor="name" error={fe.name}>
            <Input id="name" name="name" defaultValue={valueOf(state, "name")} placeholder="Kokapet launch landing page" maxLength={140} aria-invalid={!!fe.name} />
          </Field>
          <Field label="Code" htmlFor="code" error={fe.code} hint="Unique reference">
            <Input
              id="code"
              name="code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setCodeEdited(true);
              }}
              maxLength={20}
              className="tabular uppercase"
              aria-invalid={!!fe.code}
            />
          </Field>
        </div>
        <Field label="Service" htmlFor="serviceLine" error={fe.serviceLine}>
          <Select id="serviceLine" name="serviceLine" defaultValue={valueOf(state, "serviceLine", "website")}>
            {SERVICES.map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Description" htmlFor="description" optional error={fe.description} hint="The client sees this on their project page.">
          <Textarea id="description" name="description" defaultValue={valueOf(state, "description")} rows={3} maxLength={2000} />
        </Field>
      </FormSection>

      <FormSection title="Dates" description="You can add milestones once the project exists.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Start date" htmlFor="startDate" error={fe.startDate}>
            <Input id="startDate" name="startDate" type="date" defaultValue={valueOf(state, "startDate", today)} aria-invalid={!!fe.startDate} />
          </Field>
          <Field label="Due date" htmlFor="dueDate" error={fe.dueDate}>
            <Input id="dueDate" name="dueDate" type="date" defaultValue={valueOf(state, "dueDate")} min={today} aria-invalid={!!fe.dueDate} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Team" description="The lead is the client's main contact for this project, and is always on the team.">
        <Field label="Project lead" htmlFor="leadId" optional>
          <Select id="leadId" name="leadId" value={leadId} onChange={(e) => setLeadId(e.target.value)}>
            <option value="">No lead yet</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.role}
              </option>
            ))}
          </Select>
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-[13px] text-fg-muted">Team members</legend>
          {staff.length ? (
            <ul className="divide-y divide-line-subtle overflow-hidden rounded-xl border border-line">
              {staff.map((s) => {
                const isLead = s.id === leadId;
                const checked = isLead || members.has(s.id);
                return (
                  <li key={s.id}>
                    <label className={cn("flex items-center gap-3 px-3.5 py-2.5", isLead ? "cursor-default" : "cursor-pointer hover:bg-surface-hover")}>
                      <input
                        type="checkbox"
                        name="memberIds"
                        value={s.id}
                        checked={checked}
                        disabled={isLead}
                        onChange={() => toggle(s.id)}
                        className="size-4 accent-[var(--ink)]"
                      />
                      <Avatar name={s.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{s.name}</span>
                      <span className="text-xs text-fg-muted">{isLead ? "Lead" : s.role}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[13px] text-fg-muted">No active team members yet.</p>
          )}
        </fieldset>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-line-subtle bg-surface-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        <div className="sm:mr-auto">
          <FormError message={state.error} />
        </div>
        <Button asChild variant="ghost">
          <Link href="/admin/projects">Cancel</Link>
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Create project
        </Button>
      </div>
    </form>
  );
}
