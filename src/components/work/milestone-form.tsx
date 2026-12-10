"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, FormError, FormSection, initialFormState, valueOf, type FormState } from "@/components/shared/form";
import { saveMilestone } from "@/app/admin/projects/[projectId]/work-actions";
import type { Milestone } from "@/types/domain";

const STATUSES = [
  ["upcoming", "Upcoming"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
  ["overdue", "Overdue"],
] as const;

export function MilestoneForm({
  projectId,
  clientName,
  milestone,
  defaultStartDate,
  defaultDueDate,
  footerExtra,
}: {
  projectId: string;
  clientName: string;
  milestone?: Milestone;
  defaultStartDate: string;
  defaultDueDate: string;
  footerExtra?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMilestone, initialFormState);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <input type="hidden" name="id" value={milestone?.id ?? ""} />
      <input type="hidden" name="projectId" value={projectId} />

      <FormSection title="Milestone" description={`A stage of the project. ${clientName} sees milestones on their timeline.`}>
        <Field label="Title" htmlFor="title" error={fe.title}>
          <Input
            id="title"
            name="title"
            required
            maxLength={140}
            autoFocus={!milestone}
            defaultValue={valueOf(state, "title", milestone?.title ?? "")}
            aria-invalid={!!fe.title}
            placeholder="e.g. Design sign-off"
          />
        </Field>
        <Field label="Description" htmlFor="description" optional error={fe.description}>
          <Textarea id="description" name="description" rows={3} maxLength={2000} defaultValue={valueOf(state, "description", milestone?.description ?? "")} />
        </Field>
      </FormSection>

      <FormSection title="Schedule" description={milestone ? undefined : "Marking it completed later tells the client's team."}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts" htmlFor="startDate" error={fe.startDate}>
            <Input id="startDate" name="startDate" type="date" required defaultValue={valueOf(state, "startDate", milestone?.startDate ?? defaultStartDate)} aria-invalid={!!fe.startDate} />
          </Field>
          <Field label="Due" htmlFor="dueDate" error={fe.dueDate}>
            <Input id="dueDate" name="dueDate" type="date" required defaultValue={valueOf(state, "dueDate", milestone?.dueDate ?? defaultDueDate)} aria-invalid={!!fe.dueDate} />
          </Field>
        </div>
        <Field label="Status" htmlFor="status" error={fe.status} hint={milestone ? "Completing it notifies the client's team." : undefined}>
          <Select id="status" name="status" defaultValue={valueOf(state, "status", milestone?.status ?? "upcoming")}>
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-line-subtle bg-surface-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          {footerExtra}
          <FormError message={state.error} />
        </div>
        <div className="flex items-center justify-end gap-2">
          <Button asChild variant="ghost">
            <Link href={`/admin/projects/${projectId}`}>Cancel</Link>
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {milestone ? "Save milestone" : "Add milestone"}
          </Button>
        </div>
      </div>
    </form>
  );
}
