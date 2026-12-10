"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { Building2, Eye, Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, FormError, FormSection, initialFormState, valueOf, type FormState } from "@/components/shared/form";
import { cn } from "@/lib/utils";
import { saveTask } from "@/app/admin/projects/[projectId]/work-actions";
import type { Task } from "@/types/domain";

export interface PersonOption {
  id: string;
  name: string;
}

const STATUSES = [
  ["todo", "To do"],
  ["in_progress", "In progress"],
  ["in_review", "In review"],
  ["blocked", "Blocked"],
  ["done", "Done"],
] as const;

const PRIORITIES = [
  ["low", "Low"],
  ["medium", "Medium"],
  ["high", "High"],
  ["urgent", "Urgent"],
] as const;

export function TaskForm({
  projectId,
  clientName,
  task,
  milestones,
  team,
  clientPeople,
  defaultMilestoneId = "",
  defaultOwnerSide = "lean",
  footerExtra,
}: {
  projectId: string;
  clientName: string;
  task?: Task;
  milestones: { id: string; title: string }[];
  team: PersonOption[];
  clientPeople: PersonOption[];
  defaultMilestoneId?: string;
  defaultOwnerSide?: "lean" | "client";
  footerExtra?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTask, initialFormState);
  const fe = state.fieldErrors ?? {};
  const [ownerSide, setOwnerSide] = React.useState<"lean" | "client">(
    (valueOf(state, "ownerSide", task?.ownerSide ?? defaultOwnerSide) as "lean" | "client") || "lean",
  );
  const [assigneeId, setAssigneeId] = React.useState(valueOf(state, "assigneeId", task?.assigneeId ?? ""));
  const people = ownerSide === "client" ? clientPeople : team;
  // Keep the selection only if it still fits the chosen side.
  const assigneeValue = people.some((p) => p.id === assigneeId) ? assigneeId : "";
  const visibleDefault = state.values ? valueOf(state, "clientVisible") === "on" : (task?.clientVisible ?? false);

  return (
    <form action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <input type="hidden" name="id" value={task?.id ?? ""} />
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="ownerSide" value={ownerSide} />

      <FormSection title="Task" description="What needs doing.">
        <Field label="Title" htmlFor="title" error={fe.title}>
          <Input
            id="title"
            name="title"
            required
            maxLength={200}
            autoFocus={!task}
            defaultValue={valueOf(state, "title", task?.title ?? "")}
            aria-invalid={!!fe.title}
            placeholder={ownerSide === "client" ? "e.g. Send brand guidelines and logo files" : "e.g. Build the property detail template"}
          />
        </Field>
        <Field label="Details" htmlFor="description" optional error={fe.description}>
          <Textarea id="description" name="description" rows={3} maxLength={4000} defaultValue={valueOf(state, "description", task?.description ?? "")} />
        </Field>
      </FormSection>

      <FormSection title="Who does it" description="Lean System's own work, or something the client needs to do.">
        <div role="radiogroup" aria-label="Who does it" className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["lean", Users, "Lean System", "Delivery work for the team."],
              ["client", Building2, clientName, "An action item. Their team sees it and can tick it off."],
            ] as const
          ).map(([value, Icon, label, hint]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={ownerSide === value}
              onClick={() => setOwnerSide(value)}
              className={cn(
                "flex gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                ownerSide === value ? "border-fg bg-surface-subtle" : "border-line hover:border-line-strong",
              )}
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-fg-secondary" />
              <span>
                <span className="block text-[13px] font-medium text-fg">{label}</span>
                <span className="block text-xs text-fg-muted">{hint}</span>
              </span>
            </button>
          ))}
        </div>

        <Field
          label="Assignee"
          htmlFor="assigneeId"
          optional
          error={fe.assigneeId}
          hint={ownerSide === "lean" ? "Project managers and the project team." : people.length ? undefined : `No one at ${clientName} has an account yet.`}
        >
          <Select id="assigneeId" name="assigneeId" value={assigneeValue} onChange={(e) => setAssigneeId(e.target.value)} aria-invalid={!!fe.assigneeId}>
            <option value="">{ownerSide === "client" ? `Anyone at ${clientName}` : "Unassigned"}</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>

        {ownerSide === "lean" ? (
          <label className="flex cursor-pointer items-start gap-2.5 text-[13px]">
            <input type="checkbox" name="clientVisible" value="on" defaultChecked={visibleDefault} className="mt-0.5 size-4 accent-accent" />
            <span>
              <span className="font-medium text-fg">Show to {clientName}</span>
              <span className="block text-xs text-fg-muted">Off by default. Internal tasks never appear in the client&apos;s workspace.</span>
            </span>
          </label>
        ) : (
          <p className="flex items-center gap-2 text-xs text-fg-muted">
            <Eye className="size-3.5" /> Action items are always visible to {clientName}.
          </p>
        )}
      </FormSection>

      <FormSection title="Planning">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="status" error={fe.status}>
            <Select id="status" name="status" defaultValue={valueOf(state, "status", task?.status ?? "todo")}>
              {STATUSES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" htmlFor="priority" error={fe.priority}>
            <Select id="priority" name="priority" defaultValue={valueOf(state, "priority", task?.priority ?? "medium")}>
              {PRIORITIES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date" htmlFor="dueDate" optional error={fe.dueDate}>
            <Input id="dueDate" name="dueDate" type="date" defaultValue={valueOf(state, "dueDate", task?.dueDate ?? "")} aria-invalid={!!fe.dueDate} />
          </Field>
          <Field label="Milestone" htmlFor="milestoneId" optional error={fe.milestoneId}>
            <Select id="milestoneId" name="milestoneId" defaultValue={valueOf(state, "milestoneId", task?.milestoneId ?? defaultMilestoneId)}>
              <option value="">None</option>
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>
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
            {task ? "Save task" : "Add task"}
          </Button>
        </div>
      </div>
    </form>
  );
}
