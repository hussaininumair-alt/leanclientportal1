import "server-only";
import * as fx from "@/demo/fixtures";
import { isClientRole } from "@/lib/auth/permissions";
import { ApprovalDecisionError, NOTE_MAX_LENGTH, type WorkspaceRepository } from "@/lib/data/repository";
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

export function findDemoUser(id: string | undefined): UserProfile | null {
  if (!id) return null;
  const u = fx.users.find((x) => x.id === id);
  return u && u.status === "active" ? u : null;
}

export function listDemoPersonas(): UserProfile[] {
  return fx.demoPersonaIds.map((id) => fx.users.find((u) => u.id === id)!);
}
