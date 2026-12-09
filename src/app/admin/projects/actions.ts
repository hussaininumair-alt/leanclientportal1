"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCapability } from "@/lib/auth/session";
import { OnboardingError } from "@/lib/data/repository";
import type { FormState } from "@/components/shared/form";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");

const schema = z
  .object({
    organizationId: z.string().trim().min(1, "Choose the client."),
    name: z.string().trim().min(2, "Enter a project name.").max(140, "Keep the name under 140 characters."),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,19}$/, "Use 2 to 20 letters, numbers or hyphens."),
    serviceLine: z.enum(["website", "lead_generation", "advertising", "whatsapp_automation", "lead_qualification"], {
      error: "Choose the service.",
    }),
    startDate: date,
    dueDate: date,
    description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
    leadId: z.string().trim(),
    memberIds: z.array(z.string()),
  })
  .refine((v) => v.dueDate >= v.startDate, { path: ["dueDate"], message: "The due date must be on or after the start date." });

export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const values: Record<string, string | string[]> = Object.fromEntries(
    ["organizationId", "name", "code", "serviceLine", "startDate", "dueDate", "description", "leadId"].map((k) => [k, String(form.get(k) ?? "")]),
  );
  values.memberIds = form.getAll("memberIds").map(String);
  const { repo } = await requireCapability("admin.projects.manage");

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { error: null, fieldErrors, values };
  }

  let id: string;
  try {
    const project = await repo.createProject({ ...parsed.data, leadId: parsed.data.leadId || null });
    id = project.id;
  } catch (e) {
    if (e instanceof OnboardingError && e.code === "code_taken") return { error: null, fieldErrors: { code: e.message }, values };
    return { error: e instanceof OnboardingError ? e.message : "The project couldn't be created. Please try again.", values };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/workspace", "layout");
  redirect(`/admin/projects/${encodeURIComponent(id)}?created=1`);
}
