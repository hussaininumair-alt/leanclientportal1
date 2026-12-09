import "server-only";
import { z } from "zod";

/**
 * Server-side environment. Never import this from a client component —
 * the `server-only` import makes that a build error.
 */
const schema = z.object({
  LEAN_DATA_SOURCE: z.enum(["demo", "supabase"]).default("demo"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
  SUPABASE_SECRET_KEY: z.string().optional(),
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
});

const parsed = schema.parse(process.env);

if (parsed.LEAN_DATA_SOURCE === "demo" && parsed.VERCEL_ENV === "production") {
  // Demonstration data must never be served from the production deployment.
  throw new Error(
    "LEAN_DATA_SOURCE=demo is not permitted in the Vercel production environment. Configure Supabase.",
  );
}

if (parsed.LEAN_DATA_SOURCE === "supabase") {
  if (!parsed.NEXT_PUBLIC_SUPABASE_URL || !parsed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      "LEAN_DATA_SOURCE=supabase requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
}

export const env = parsed;
export const isDemoMode = parsed.LEAN_DATA_SOURCE === "demo";
