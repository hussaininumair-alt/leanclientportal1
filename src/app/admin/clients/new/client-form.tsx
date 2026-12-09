"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, FormError, FormSection, initialFormState, valueOf, type FormState } from "@/components/shared/form";
import { createClient } from "../actions";

export function ClientForm({ staff, defaultManagerId }: { staff: { id: string; name: string }[]; defaultManagerId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createClient, initialFormState);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <FormSection title="Client" description="The company you're working for. Its people will only ever see this client's projects.">
        <Field label="Company name" htmlFor="name" error={fe.name}>
          <Input id="name" name="name" defaultValue={valueOf(state, "name")} placeholder="Skyline Homes" required maxLength={120} autoFocus aria-invalid={!!fe.name} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="City" htmlFor="city" optional error={fe.city}>
            <Input id="city" name="city" defaultValue={valueOf(state, "city")} placeholder="Hyderabad" maxLength={80} />
          </Field>
          <Field label="Type of business" htmlFor="segment" error={fe.segment}>
            <Select id="segment" name="segment" defaultValue={valueOf(state, "segment", "developer")}>
              <option value="developer">Developer</option>
              <option value="brokerage">Brokerage</option>
              <option value="agency">Agency</option>
              <option value="consultant">Consultancy</option>
            </Select>
          </Field>
        </div>
      </FormSection>

      <FormSection title="Account manager" description="The person at Lean System this client deals with day to day.">
        <Field label="Account manager" htmlFor="accountManagerId" optional>
          <Select id="accountManagerId" name="accountManagerId" defaultValue={valueOf(state, "accountManagerId", defaultManagerId)}>
            <option value="">No one yet</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-line-subtle bg-surface-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        <div className="sm:mr-auto">
          <FormError message={state.error} />
        </div>
        <Button asChild variant="ghost">
          <Link href="/admin/clients">Cancel</Link>
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Add client
        </Button>
      </div>
    </form>
  );
}
