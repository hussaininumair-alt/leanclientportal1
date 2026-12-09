import "server-only";
import { z } from "zod";

/**
 * Server-side environment. Never import this from a client component —
 * the `server-only` import makes that a build error.
 */
/** Trims and lower-cases; an empty value counts as unset. */
const dataSourceSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const normalised = value.trim().toLowerCase();
  return normalised === "" ? undefined : normalised;
}, z.enum(["demo", "supabase"], { error: 'LEAN_DATA_SOURCE must be "demo" or "supabase".' }).optional());

const schema = z.object({
  LEAN_DATA_SOURCE: dataSourceSchema,
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
  SUPABASE_SECRET_KEY: z.string().optional(),
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
});

const raw = schema.parse(process.env);
const isProduction = raw.VERCEL_ENV === "production";

// Demo data is opt-in. Production always defaults to Supabase; everywhere else
// defaults to demo so the app runs locally without any configuration.
const dataSource = raw.LEAN_DATA_SOURCE ?? (isProduction ? "supabase" : "demo");

if (dataSource === "demo" && isProduction) {
  // Demonstration data must never be served from the production deployment.
  throw new Error(
    "LEAN_DATA_SOURCE=demo is not permitted in the Vercel production environment. Remove it or set it to supabase.",
  );
}

if (dataSource === "supabase") {
  // Report names only, never values, so the message is safe in build logs.
  const missing = [
    !raw.NEXT_PUBLIC_SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
    !raw.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);
  if (missing.length > 0) {
    throw new Error(
      `Supabase is not configured: missing ${missing.join(", ")}` +
        (raw.VERCEL_ENV ? ` in the Vercel ${raw.VERCEL_ENV} environment` : "") +
        ". Add them under Project Settings → Environment Variables, then redeploy.",
    );
  }
}

export const env = { ...raw, LEAN_DATA_SOURCE: dataSource };
export const isDemoMode = dataSource === "demo";
