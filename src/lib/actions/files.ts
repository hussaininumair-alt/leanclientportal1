"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { WorkError } from "@/lib/data/repository";
import type { FileAsset } from "@/types/domain";

const requestSchema = z.object({
  projectId: z.string().min(1).max(64),
  fileName: z.string().min(1).max(255),
  sizeBytes: z.number().int().nonnegative(),
  mimeType: z.string().max(200),
});

const message = (e: unknown, fallback: string) => (e instanceof WorkError ? e.message : fallback);

export type StartUploadResult =
  | { error: string }
  | { error: null; storagePath: string; uploadUrl: string | null; mimeType: string; apiKey: string | null };

/** Step 1: check the file and get a one-off upload URL. */
export async function startUpload(input: z.input<typeof requestSchema>): Promise<StartUploadResult> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { error: "That file can't be uploaded." };
  const { repo } = await requireSession();
  try {
    const target = await repo.createUploadTarget(parsed.data);
    // The publishable key is public by design; Storage's gateway expects it alongside the signed token.
    return { error: null, ...target, apiKey: target.uploadUrl ? (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? null) : null };
  } catch (e) {
    return { error: message(e, "The upload couldn't be started. Please try again.") };
  }
}

/** Step 3 (after the browser has sent the bytes): add the file to the project. */
export async function finishUpload(input: {
  projectId: string;
  storagePath: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
}): Promise<{ error: string } | { error: null; file: FileAsset }> {
  const parsed = z
    .object({
      projectId: z.string().min(1).max(64),
      storagePath: z.string().min(1).max(400),
      name: z.string().min(1).max(255),
      sizeBytes: z.number().int().nonnegative(),
      mimeType: z.string().max(200),
    })
    .safeParse(input);
  if (!parsed.success) return { error: "That upload couldn't be saved." };
  const { repo } = await requireSession();
  try {
    const file = await repo.recordFile({
      projectId: parsed.data.projectId,
      storagePath: parsed.data.storagePath,
      name: parsed.data.name,
      reported: { sizeBytes: parsed.data.sizeBytes, mimeType: parsed.data.mimeType },
    });
    revalidatePath("/admin", "layout");
    revalidatePath("/workspace", "layout");
    return { error: null, file };
  } catch (e) {
    return { error: message(e, "The file uploaded but couldn't be added to the project. Please try again.") };
  }
}

export async function removeFile(fileId: string): Promise<{ error: string | null }> {
  if (typeof fileId !== "string" || !fileId) return { error: "That file no longer exists." };
  const { repo } = await requireSession();
  try {
    await repo.deleteFile(fileId);
  } catch (e) {
    return { error: message(e, "The file couldn't be deleted. Please try again.") };
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/workspace", "layout");
  return { error: null };
}
