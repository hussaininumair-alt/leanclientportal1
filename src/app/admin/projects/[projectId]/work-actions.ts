"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCapability } from "@/lib/auth/session";
import { WorkError } from "@/lib/data/repository";
import type { FormState } from "@/components/shared/form";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");
const optionalDate = z.union([z.literal(""), date]);

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));
}

function failure(e: unknown, values: FormState["values"], fallback: string): FormState {
  if (e instanceof WorkError) {
    return e.field ? { error: null, fieldErrors: { [e.field]: e.message }, values } : { error: e.message, values };
  }
  return { error: fallback, values };
}

function refresh(projectId: string) {
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/admin", "layout");
  revalidatePath("/workspace", "layout");
}

// ─── Tasks ──────────────────────────────────────────────────────────
const taskSchema = z.object({
  id: z.string(),
  projectId: z.string().min(1),
  title: z.string().trim().min(2, "Enter a task title.").max(200, "Keep the title under 200 characters."),
  description: z.string().trim().max(4000, "Keep the description under 4000 characters."),
  milestoneId: z.string(),
  assigneeId: z.string(),
  priority: z.enum(["low", "medium", "high", "urgent"], { error: "Choose a priority." }),
  status: z.enum(["todo", "in_progress", "in_review", "blocked", "done"], { error: "Choose a status." }),
  dueDate: optionalDate,
  ownerSide: z.enum(["lean", "client"]),
  clientVisible: z.enum(["on", ""]),
});

const TASK_FIELDS = ["id", "projectId", "title", "description", "milestoneId", "assigneeId", "priority", "status", "dueDate", "ownerSide", "clientVisible"];

export async function saveTask(_prev: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(TASK_FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  const { repo } = await requireCapability("admin.tasks.assign");
  const parsed = taskSchema.safeParse(values);
  if (!parsed.success) return { error: null, fieldErrors: fieldErrorsOf(parsed.error), values };
  const v = parsed.data;
  try {
    await repo.saveTask({
      id: v.id || null,
      projectId: v.projectId,
      title: v.title,
      description: v.description,
      milestoneId: v.milestoneId || null,
      assigneeId: v.assigneeId || null,
      priority: v.priority,
      status: v.status,
      dueDate: v.dueDate || null,
      ownerSide: v.ownerSide,
      clientVisible: v.ownerSide === "client" || v.clientVisible === "on",
    });
  } catch (e) {
    return failure(e, values, "The task couldn't be saved. Please try again.");
  }
  refresh(v.projectId);
  redirect(`/admin/projects/${encodeURIComponent(v.projectId)}?saved=${v.id ? "task" : "task-new"}`);
}

export async function deleteTask(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  const projectId = String(form.get("projectId") ?? "");
  const { repo } = await requireCapability("admin.tasks.assign");
  try {
    await repo.deleteTask(id);
  } catch (e) {
    if (!(e instanceof WorkError && e.code === "not_found")) throw e;
  }
  refresh(projectId);
  redirect(`/admin/projects/${encodeURIComponent(projectId)}?saved=task-deleted`);
}

// ─── Milestones ─────────────────────────────────────────────────────
const milestoneSchema = z
  .object({
    id: z.string(),
    projectId: z.string().min(1),
    title: z.string().trim().min(2, "Enter a milestone title.").max(140, "Keep the title under 140 characters."),
    description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
    startDate: date,
    dueDate: date,
    status: z.enum(["upcoming", "in_progress", "completed", "overdue"], { error: "Choose a status." }),
  })
  .refine((v) => v.dueDate >= v.startDate, { path: ["dueDate"], message: "The due date must be on or after the start date." });

export async function saveMilestone(_prev: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(
    ["id", "projectId", "title", "description", "startDate", "dueDate", "status"].map((k) => [k, String(form.get(k) ?? "")]),
  );
  const { repo } = await requireCapability("admin.milestones.manage");
  const parsed = milestoneSchema.safeParse(values);
  if (!parsed.success) return { error: null, fieldErrors: fieldErrorsOf(parsed.error), values };
  const v = parsed.data;
  try {
    await repo.saveMilestone({ ...v, id: v.id || null });
  } catch (e) {
    return failure(e, values, "The milestone couldn't be saved. Please try again.");
  }
  refresh(v.projectId);
  redirect(`/admin/projects/${encodeURIComponent(v.projectId)}?saved=${v.id ? "milestone" : "milestone-new"}`);
}

export async function deleteMilestone(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  const projectId = String(form.get("projectId") ?? "");
  const { repo } = await requireCapability("admin.milestones.manage");
  try {
    await repo.deleteMilestone(id);
  } catch (e) {
    if (!(e instanceof WorkError && e.code === "not_found")) throw e;
  }
  refresh(projectId);
  redirect(`/admin/projects/${encodeURIComponent(projectId)}?saved=milestone-deleted`);
}
