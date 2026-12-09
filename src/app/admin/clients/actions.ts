"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCapability } from "@/lib/auth/session";
import { OnboardingError } from "@/lib/data/repository";
import type { FormState } from "@/components/shared/form";

const schema = z.object({
  name: z.string().trim().min(2, "Enter the client's name.").max(120, "Keep the name under 120 characters."),
  city: z.string().trim().max(80, "Keep the city under 80 characters."),
  segment: z.enum(["developer", "agency", "consultant", "brokerage"], { error: "Choose what kind of business this is." }),
  accountManagerId: z.string().trim(),
});

export async function createClient(_prev: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(["name", "city", "segment", "accountManagerId"].map((k) => [k, String(form.get(k) ?? "")]));
  const { repo } = await requireCapability("admin.clients.manage");

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { error: null, fieldErrors, values };
  }

  let id: string;
  try {
    const org = await repo.createOrganization({
      name: parsed.data.name,
      city: parsed.data.city,
      segment: parsed.data.segment,
      accountManagerId: parsed.data.accountManagerId || null,
    });
    id = org.id;
  } catch (e) {
    const message = e instanceof OnboardingError ? e.message : "The client couldn't be saved. Please try again.";
    return { error: message, values };
  }

  revalidatePath("/admin", "layout");
  redirect(`/admin/clients?created=${encodeURIComponent(id)}`);
}
