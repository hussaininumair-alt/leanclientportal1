import "server-only";
import * as fx from "@/demo/fixtures";
import { isClientRole, isInternalRole } from "@/lib/auth/permissions";
import { ApprovalDecisionError, NOTE_MAX_LENGTH, OnboardingError, type WorkspaceRepository } from "@/lib/data/repository";
import type { UserProfile } from "@/types/domain";

const byDateDesc = <T,>(key: keyof T) => (a: T, b: T) => String(b[key]).localeCompare(String(a[key]));

/**
 * In-memory repository over demonstration fixtures.
 * Visibility rules mirror the RLS policies in supabase/migrations.
 */
export function createDemoRepository(viewer: UserProfile): WorkspaceRepository {
  const client = isClientRole(viewer.role);
  const manager = viewer.role === "super_admin" || viewer.role === "project_manager";

  const visibleProjects = fx.projects.filter((p) => {
    if (manager) return true;
    if (client) return p.organizationId === viewer.organizationId;
    return p.memberIds.includes(viewer.id); // team_member
  });
  const projectIds = new Set(visibleProjects.map((p) => p.id));
  const orgIds = new Set(visibleProjects.map((p) => p.organizationId));
  if (client && viewer.organizationId) orgIds.add(viewer.organizationId);
  const canSeeOrg = (id: string) => manager || orgIds.has(id);
  const logActivity = (organizationId: string, projectId: string | null, verb: string, targetLabel: string) =>
    fx.activity.push({
      id: `act_${Date.now()}`,
      organizationId,
      projectId,
      actorId: viewer.id,
      verb,
      targetLabel,
      createdAt: new Date().toISOString(),
    });

  return {
    async listOrganizations() {
      return fx.organizations.filter((o) => canSeeOrg(o.id));
    },
    async getOrganization(id) {
      return fx.organizations.find((o) => o.id === id && canSeeOrg(id)) ?? null;
    },
    async listUsers(filter) {
      let list = fx.users.filter((u) => {
        if (!client) return true;
        if (u.organizationId === viewer.organizationId) return true;
        // internal staff assigned to one of the client's projects
        return visibleProjects.some((p) => p.memberIds.includes(u.id));
      });
      if (filter?.organizationId) list = list.filter((u) => u.organizationId === filter.organizationId);
      if (filter?.internal !== undefined) list = list.filter((u) => (u.organizationId === null) === filter.internal);
      return list;
    },
    async listProjects(filter) {
      return visibleProjects.filter((p) => !filter?.organizationId || p.organizationId === filter.organizationId);
    },
    async getProject(id) {
      return visibleProjects.find((p) => p.id === id) ?? null;
    },
    async listMilestones(filter) {
      return fx.milestones
        .filter((m) => projectIds.has(m.projectId) && (!filter?.projectId || m.projectId === filter.projectId))
        .sort((a, b) => a.position - b.position);
    },
    async listTasks(filter) {
      return fx.tasks.filter(
        (t) =>
          projectIds.has(t.projectId) &&
          (!client || t.clientVisible) &&
          (!filter?.projectId || t.projectId === filter.projectId) &&
          (!filter?.assigneeId || t.assigneeId === filter.assigneeId),
      );
    },
    async listDeliverables(filter) {
      return fx.deliverables
        .filter(
          (d) =>
            projectIds.has(d.projectId) &&
            (!client || !["draft", "internal_review"].includes(d.status)) &&
            (!filter?.projectId || d.projectId === filter.projectId),
        )
        .sort(byDateDesc("updatedAt"));
    },
    async listApprovals(filter) {
      return fx.approvals
        .filter(
          (a) =>
            projectIds.has(a.projectId) &&
            (!filter?.projectId || a.projectId === filter.projectId) &&
            (!filter?.status || a.status === filter.status),
        )
        .sort(byDateDesc("requestedAt"));
    },
    async listFiles(filter) {
      return fx.files
        .filter((f) => projectIds.has(f.projectId) && (!filter?.projectId || f.projectId === filter.projectId))
        .sort(byDateDesc("uploadedAt"));
    },
    async decideApproval({ approvalId, decision, note }) {
      // Mirrors public.decide_approval(). Demo state lives in server memory
      // and resets when the server restarts.
      const clean = note?.trim() || null;
      if (viewer.role !== "client_admin") throw new ApprovalDecisionError("forbidden");
      if (clean && clean.length > NOTE_MAX_LENGTH) throw new ApprovalDecisionError("note_too_long");
      const a = fx.approvals.find((x) => x.id === approvalId);
      if (!a || !projectIds.has(a.projectId)) throw new ApprovalDecisionError("not_found");
      if (a.status !== "pending") throw new ApprovalDecisionError("already_decided");
      if (decision === "changes_requested" && !clean) throw new ApprovalDecisionError("note_required");

      const at = new Date().toISOString();
      Object.assign(a, { status: decision, decidedById: viewer.id, decidedAt: at, decisionNote: clean });
      const d = fx.deliverables.find((x) => x.id === a.deliverableId);
      if (d) Object.assign(d, { status: decision === "approved" ? "approved" : "changes_requested", updatedAt: at });

      const project = fx.projects.find((p) => p.id === a.projectId)!;
      fx.activity.push({
        id: `act_${Date.now()}`,
        organizationId: project.organizationId,
        projectId: project.id,
        actorId: viewer.id,
        verb: decision === "approved" ? "approved" : "requested changes on",
        targetLabel: a.title,
        createdAt: at,
      });
      for (const userId of new Set([a.requestedById, project.leadId].filter((x): x is string => !!x))) {
        fx.notifications.push({
          id: `ntf_${Date.now()}_${userId}`,
          userId,
          kind: "approval_decided",
          title: decision === "approved" ? "Approved" : "Changes requested",
          body: `${viewer.fullName} on ${a.title}`,
          href: "/admin/approvals",
          createdAt: at,
          readAt: null,
        });
      }
      return { ...a };
    },
    // The three onboarding methods mirror public.create_client_organization(),
    // public.create_project() and the server-side invitation flow.
    async createOrganization(input) {
      if (viewer.role !== "super_admin") throw new OnboardingError("forbidden", "You don't have permission to do that.");
      const name = input.name.trim().replace(/\s+/g, " ");
      if (name.length < 2 || name.length > 120) throw new OnboardingError("invalid", "Enter a name between 2 and 120 characters.");
      if (input.accountManagerId && !isActiveStaff(input.accountManagerId)) {
        throw new OnboardingError("invalid", "The account manager must be an active member of the Lean System team.");
      }
      const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "client";
      let slug = base;
      for (let n = 2; fx.organizations.some((o) => o.slug === slug); n++) slug = `${base}-${n}`;
      const org = {
        id: `org_${Date.now()}`,
        name,
        slug,
        segment: input.segment,
        city: input.city.trim(),
        status: "onboarding" as const,
        accountManagerId: input.accountManagerId,
        createdAt: new Date().toISOString(),
      };
      fx.organizations.push(org);
      logActivity(org.id, null, "added client", org.name);
      return { ...org };
    },
    async createProject(input) {
      if (!manager) throw new OnboardingError("forbidden", "You don't have permission to do that.");
      const org = fx.organizations.find((o) => o.id === input.organizationId && o.status !== "archived");
      if (!org) throw new OnboardingError("not_found", "That client no longer exists.");
      const name = input.name.trim().replace(/\s+/g, " ");
      const code = input.code.trim().toUpperCase();
      if (name.length < 2 || name.length > 140) throw new OnboardingError("invalid", "Enter a name between 2 and 140 characters.");
      if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(code)) throw new OnboardingError("invalid", "Project codes are 2 to 20 letters, numbers or hyphens.");
      if (!input.startDate || !input.dueDate || input.dueDate < input.startDate) {
        throw new OnboardingError("invalid", "The due date must be on or after the start date.");
      }
      if (fx.projects.some((p) => p.code === code)) throw new OnboardingError("code_taken", "That project code is already used. Choose another.");
      const team = [...new Set([...input.memberIds, ...(input.leadId ? [input.leadId] : [])])];
      if (!team.every(isActiveStaff)) {
        throw new OnboardingError("invalid", "The project lead and team must be active members of the Lean System team.");
      }
      const project = {
        id: `prj_${Date.now()}`,
        organizationId: org.id,
        code,
        name,
        description: input.description.trim(),
        serviceLine: input.serviceLine,
        status: "planning" as const,
        health: "on_track" as const,
        progress: 0,
        startDate: input.startDate,
        dueDate: input.dueDate,
        leadId: input.leadId,
        memberIds: team,
      };
      fx.projects.push(project);
      if (org.status === "onboarding") org.status = "active";
      logActivity(org.id, project.id, "created project", project.name);
      return { ...project };
    },
    async inviteUser(input) {
      if (viewer.role !== "super_admin") throw new OnboardingError("forbidden", "You don't have permission to do that.");
      const email = input.email.trim().toLowerCase();
      const clientRole = isClientRole(input.role);
      if (clientRole && !fx.organizations.some((o) => o.id === input.organizationId)) {
        throw new OnboardingError("invalid", "Choose the client this person belongs to.");
      }
      if (fx.users.some((u) => u.email.toLowerCase() === email)) {
        throw new OnboardingError("email_taken", "Someone with this email already has an account.");
      }
      const user = {
        id: `usr_${Date.now()}`,
        fullName: input.fullName.trim() || email,
        email,
        role: input.role,
        organizationId: clientRole ? input.organizationId : null,
        title: input.title?.trim() || null,
        avatarUrl: null,
        status: "invited" as const,
        lastActiveAt: null,
      };
      fx.users.push(user);
      // Demo mode sends nothing and has no real accounts, so there is no link.
      return { user: { ...user }, link: null };
    },
    async listThreads() {
      return fx.threads.filter((t) => canSeeOrg(t.organizationId)).sort(byDateDesc("lastMessageAt"));
    },
    async listNotifications() {
      return fx.notifications.filter((n) => n.userId === viewer.id).sort(byDateDesc("createdAt"));
    },
    async listActivity(filter) {
      const list = fx.activity
        .filter((a) => {
          if (filter?.projectId && a.projectId !== filter.projectId) return false;
          if (manager) return true;
          if (client) return a.organizationId === viewer.organizationId;
          return false; // team members: no activity log access (matches RLS)
        })
        .sort(byDateDesc("createdAt"));
      return filter?.limit ? list.slice(0, filter.limit) : list;
    },
  };
}

function isActiveStaff(id: string): boolean {
  return fx.users.some((u) => u.id === id && u.status === "active" && isInternalRole(u.role));
}

export function findDemoUser(id: string | undefined): UserProfile | null {
  if (!id) return null;
  const u = fx.users.find((x) => x.id === id);
  return u && u.status === "active" ? u : null;
}

export function listDemoPersonas(): UserProfile[] {
  return fx.demoPersonaIds.map((id) => fx.users.find((u) => u.id === id)!);
}
