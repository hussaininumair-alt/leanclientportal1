import { CLIENT_ROLES, INTERNAL_ROLES, type ClientRole, type InternalRole, type Role } from "@/types/domain";

/**
 * Capability matrix.
 *
 * This module drives UI decisions only (what to show). The authoritative
 * enforcement lives in Postgres Row Level Security policies and security-
 * definer functions — see supabase/migrations. Keep both in sync.
 */
export const CAPABILITIES = {
  // Client workspace
  "workspace.view": ["client_admin", "client_member"],
  "workspace.approve": ["client_admin"],
  "workspace.message": ["client_admin", "client_member"],
  "workspace.upload": ["client_admin", "client_member"],
  "workspace.manage_members": ["client_admin"],

  // Lean administration
  "admin.view": ["super_admin", "project_manager", "team_member"],
  "admin.clients.view": ["super_admin", "project_manager"],
  "admin.clients.manage": ["super_admin"],
  "admin.users.manage": ["super_admin"],
  "admin.projects.manage": ["super_admin", "project_manager"],
  "admin.tasks.view": ["super_admin", "project_manager", "team_member"],
  "admin.tasks.assign": ["super_admin", "project_manager"],
  "admin.milestones.manage": ["super_admin", "project_manager"],
  "admin.deliverables.manage": ["super_admin", "project_manager", "team_member"],
  "admin.approvals.request": ["super_admin", "project_manager"],
  "admin.team.view": ["super_admin", "project_manager", "team_member"],
  "admin.team.manage": ["super_admin"],
  "admin.activity.view": ["super_admin", "project_manager"],
  "admin.settings.manage": ["super_admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAPABILITIES;

export function can(role: Role, capability: Capability): boolean {
  return (CAPABILITIES[capability] as readonly Role[]).includes(role);
}

export function isInternalRole(role: Role): role is InternalRole {
  return (INTERNAL_ROLES as readonly Role[]).includes(role);
}

export function isClientRole(role: Role): role is ClientRole {
  return (CLIENT_ROLES as readonly Role[]).includes(role);
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  project_manager: "Project Manager",
  team_member: "Team Member",
  client_admin: "Client Admin",
  client_member: "Client Member",
};

/** Where a role lands after sign-in. */
export function homePathFor(role: Role): "/admin" | "/workspace" {
  return isInternalRole(role) ? "/admin" : "/workspace";
}
