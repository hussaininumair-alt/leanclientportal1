"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { WorkError } from "@/lib/data/repository";
import type { TaskStatus } from "@/types/domain";

const statusSchema = z.enum(["todo", "in_progress", "in_review", "blocked", "done"]);

/**
 * Change one task's status from a list. Who may change what is decided by
 * the repository (RLS-backed set_task_status in production).
 */
export async function updateTaskStatus(taskId: string, status: TaskStatus): Promise<{ error: string | null }> {
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success || typeof taskId !== "string" || !taskId) return { error: "That status isn't valid." };
  const { repo } = await requireSession();
  try {
    await repo.setTaskStatus(taskId, parsed.data);
  } catch (e) {
    return { error: e instanceof WorkError ? e.message : "The task couldn't be updated. Please try again." };
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/workspace", "layout");
  return { error: null };
}
