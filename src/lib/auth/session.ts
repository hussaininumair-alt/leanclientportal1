import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { can, homePathFor, isClientRole, isInternalRole, type Capability } from "@/lib/auth/permissions";
import { createSupabaseRepository } from "@/lib/data/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import * as map from "@/lib/data/mappers";
import type { WorkspaceRepository } from "@/lib/data/repository";
import type { Organization, UserProfile } from "@/types/domain";

export const DEMO_SESSION_COOKIE = "lean_demo_user";

export interface Session {
  user: UserProfile;
  organization: Organization | null;
  repo: WorkspaceRepository;
  mode: "demo" | "supabase";
}

/**
 * Resolve the current session once per request.
 * Supabase mode verifies the access token with getClaims(): the project
 * signs tokens with asymmetric keys, so the signature is checked locally
 * against the cached public keys (no Auth round trip per request). The
 * cookie payload is never trusted unverified. The profile is then loaded
 * under RLS and must be active, so deactivating someone takes effect at once.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  if (isDemoMode) {
    // Loaded lazily so demonstration fixtures are never on the Supabase code path.
    const { createDemoRepository, findDemoUser } = await import("@/lib/data/demo-repository");
    const store = await cookies();
    const user = findDemoUser(store.get(DEMO_SESSION_COOKIE)?.value);
    if (!user) return null;
    const repo = createDemoRepository(user);
    const organization = user.organizationId ? await repo.getOrganization(user.organizationId) : null;
    return { user, organization, repo, mode: "demo" };
  }

  const db = await createSupabaseServerClient();
  const { data: auth } = await db.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return null;
  const { data: row } = await db.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!row || row.status !== "active") return null;
  const user = map.profile(row);
  const repo = createSupabaseRepository(db, user);
  const organization = user.organizationId ? await repo.getOrganization(user.organizationId) : null;
  return { user, organization, repo, mode: "supabase" };
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Gate an entire area. Users of the other audience are sent to their own home. */
export async function requireArea(area: "admin" | "workspace"): Promise<Session> {
  const session = await requireSession();
  const allowed = area === "admin" ? isInternalRole(session.user.role) : isClientRole(session.user.role);
  if (!allowed) redirect(homePathFor(session.user.role));
  return session;
}

/** Gate a single page or server action by capability. */
export async function requireCapability(capability: Capability): Promise<Session> {
  const session = await requireSession();
  if (!can(session.user.role, capability)) notFound();
  return session;
}
