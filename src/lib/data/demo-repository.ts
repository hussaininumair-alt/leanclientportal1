import "server-only";
import * as fx from "@/demo/fixtures";
import { isClientRole, isInternalRole } from "@/lib/auth/permissions";
import {
  ApprovalDecisionError,
  MESSAGE_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  OnboardingError,
  SUBJECT_MAX_LENGTH,
  WorkError,
  type WorkspaceRepository,
} from "@/lib/data/repository";
import { checkUpload, storageSafeName } from "@/lib/files";
import { DEFAULT_PLATFORM_SETTINGS, type MessageThread, type NotificationKind, type PlatformSettings, type Project, type Task, type UserProfile } from "@/types/domain";

/** Demo platform settings. Server memory only. */
const demoSettings: PlatformSettings = { ...DEFAULT_PLATFORM_SETTINGS, supportEmail: "support@demo.leansystem.test", defaultAccountManagerId: "usr_sana" };

/** Demo read receipts: "threadId:userId" → last read time. Server memory only. */
const threadReads = new Map<string, string>();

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
  const logActivity = (organizationId: string | null, projectId: string | null, verb: string, targetLabel: string) =>
    fx.activity.push({
      id: `act_${Date.now()}`,
      organizationId,
      projectId,
      actorId: viewer.id,
      verb,
      targetLabel,
      createdAt: new Date().toISOString(),
    });

  const forbidden = () => new WorkError("forbidden", "You don't have permission to do that.");
  const cleanTitle = (t: string) => t.trim().replace(/\s+/g, " ");
  const notify = (userId: string, kind: NotificationKind, title: string, body: string, href: string) =>
    fx.notifications.push({
      id: `ntf_${Date.now()}_${userId}`,
      userId,
      kind,
      title,
      body,
      href,
      createdAt: new Date().toISOString(),
      readAt: null,
    });
  // Mirrors private.refresh_project_progress()
  const refreshProgress = (projectId: string) => {
    const project = fx.projects.find((p) => p.id === projectId);
    if (!project) return;
    const list = fx.tasks.filter((t) => t.projectId === projectId);
    project.progress = list.length ? Math.round((100 * list.filter((t) => t.status === "done").length) / list.length) : 0;
  };
  const checkAssignee = (project: Project, ownerSide: Task["ownerSide"], assigneeId: string | null) => {
    if (!assigneeId) return;
    const a = fx.users.find((u) => u.id === assigneeId);
    if (!a || a.status === "suspended") throw new WorkError("invalid", "That person's account isn't active.", "assigneeId");
    const ok =
      ownerSide === "lean"
        ? a.role === "super_admin" || a.role === "project_manager" || (a.role === "team_member" && project.memberIds.includes(a.id))
        : isClientRole(a.role) && a.organizationId === project.organizationId;
    if (!ok) {
      throw new WorkError(
        "invalid",
        ownerSide === "lean" ? "Assign it to someone on the project team." : "Assign it to someone at the client, or leave it unassigned.",
        "assigneeId",
      );
    }
  };

  // ── Messaging helpers: mirror the messaging migration's functions.
  const visibleThread = (id: string) => fx.threads.find((t) => t.id === id && canSeeOrg(t.organizationId));
  const withViewerState = (t: MessageThread): MessageThread => {
    const list = fx.messages.filter((m) => m.threadId === t.id);
    const last = list.reduce<(typeof list)[number] | undefined>((a, m) => (!a || m.createdAt > a.createdAt ? m : a), undefined);
    const readAt = threadReads.get(`${t.id}:${viewer.id}`);
    const unread = !!last && last.authorId !== viewer.id && (readAt ? readAt < last.createdAt : t.unread);
    return { ...t, lastMessagePreview: last?.body ?? "", lastAuthorId: last?.authorId ?? t.createdById, unread };
  };
  const sideStatus = () => (client ? "awaiting_lean" : "awaiting_client") as MessageThread["status"];
  const cleanBody = (body: string) => {
    const b = body.trim();
    if (b.length < 1 || b.length > MESSAGE_MAX_LENGTH) throw new WorkError("invalid", "Write a message of up to 10,000 characters.", "body");
    return b;
  };
  const addMessage = (t: MessageThread, body: string) => {
    const now = new Date().toISOString();
    const m = { id: `msg_${Date.now()}`, threadId: t.id, authorId: viewer.id, body, createdAt: now };
    fx.messages.push(m);
    threadReads.set(`${t.id}:${viewer.id}`, now);
    return m;
  };
  // Mirrors private.notify_message()
  const notifyMessage = (t: MessageThread, body: string, isNew: boolean) => {
    const preview = body.replace(/\s+/g, " ").slice(0, 140);
    const title = isNew && t.kind === "request" ? `New request from ${viewer.fullName}` : isNew ? `New message from ${viewer.fullName}` : `${viewer.fullName} replied`;
    let recipients: UserProfile[];
    let href: string;
    if (client) {
      href = `/admin/messages/${t.id}`;
      const lead = fx.projects.find((p) => p.id === t.projectId)?.leadId ?? null;
      const accountManager = fx.organizations.find((o) => o.id === t.organizationId)?.accountManagerId ?? null;
      const staff = fx.users.filter((u) => u.status === "active" && isInternalRole(u.role));
      const posted = new Set(fx.messages.filter((m) => m.threadId === t.id).map((m) => m.authorId));
      recipients = staff.filter((u) => u.id === lead || u.id === accountManager || posted.has(u.id));
      if (!lead && !accountManager && !staff.some((u) => posted.has(u.id))) {
        recipients = staff.filter((u) => u.role === "super_admin" || u.role === "project_manager");
      }
    } else {
      href = `/workspace/messages/${t.id}`;
      recipients = fx.users.filter((u) => u.status === "active" && u.organizationId === t.organizationId);
    }
    for (const r of recipients) {
      if (r.id === viewer.id) continue;
      if (fx.notifications.some((n) => n.userId === r.id && !n.readAt && n.href === href)) continue;
      notify(r.id, "message_received", title, `${t.subject} — ${preview}`, href);
    }
  };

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
        invitedAt: new Date().toISOString(),
      };
      fx.users.push(user);
      // Demo mode sends nothing and has no real accounts, so there is no link.
      return { user: { ...user }, link: null };
    },
    async resendInvitation({ userId }) {
      const invitee = pendingDemoInvitee(viewer, userId);
      invitee.invitedAt = new Date().toISOString();
      logActivity(invitee.organizationId, null, "resent the invitation to", invitee.email);
      // Demo mode sends nothing and has no real accounts, so there is no link.
      return { link: null };
    },
    async cancelInvitation(userId) {
      if (userId === viewer.id) throw new OnboardingError("invalid", "You can't cancel your own account.");
      const invitee = pendingDemoInvitee(viewer, userId);
      fx.users.splice(fx.users.indexOf(invitee), 1);
      // Mirrors on delete cascade / set null.
      for (const p of fx.projects) {
        p.memberIds = p.memberIds.filter((id) => id !== userId);
        if (p.leadId === userId) p.leadId = null;
      }
      for (const t of fx.tasks) if (t.assigneeId === userId) t.assigneeId = null;
      for (const o of fx.organizations) if (o.accountManagerId === userId) o.accountManagerId = null;
      logActivity(invitee.organizationId, null, "cancelled the invitation for", invitee.email);
    },
    async saveMilestone(input) {
      if (!manager) throw forbidden();
      const title = cleanTitle(input.title);
      if (title.length < 2 || title.length > 140) throw new WorkError("invalid", "Enter a title between 2 and 140 characters.", "title");
      if (!input.startDate || !input.dueDate) throw new WorkError("invalid", "Choose a start and due date.", "dueDate");
      if (input.dueDate < input.startDate) throw new WorkError("invalid", "The due date must be on or after the start date.", "dueDate");
      const description = input.description.trim() || null;
      let m = input.id ? fx.milestones.find((x) => x.id === input.id) : undefined;
      if (input.id && !m) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      const project = fx.projects.find((p) => p.id === (m?.projectId ?? input.projectId));
      if (!project) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      const wasCompleted = m?.status === "completed";
      if (m) {
        Object.assign(m, { title, description, status: input.status, startDate: input.startDate, dueDate: input.dueDate });
      } else {
        const siblings = fx.milestones.filter((x) => x.projectId === project.id);
        m = {
          id: `ms_${Date.now()}`,
          projectId: project.id,
          title,
          description,
          status: input.status,
          startDate: input.startDate,
          dueDate: input.dueDate,
          position: siblings.length ? Math.max(...siblings.map((x) => x.position)) + 1 : 0,
        };
        fx.milestones.push(m);
        logActivity(project.organizationId, project.id, "added milestone", title);
      }
      if (m.status === "completed" && !wasCompleted) {
        logActivity(project.organizationId, project.id, "completed milestone", title);
        fx.users
          .filter((u) => u.organizationId === project.organizationId && u.status === "active")
          .forEach((u) => notify(u.id, "milestone_completed", "Milestone completed", `${title} · ${project.name}`, `/workspace/projects/${project.id}`));
      }
      return { ...m };
    },
    async deleteMilestone(id) {
      if (!manager) throw forbidden();
      const i = fx.milestones.findIndex((m) => m.id === id);
      if (i < 0) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      fx.milestones.splice(i, 1);
      fx.tasks.forEach((t) => {
        if (t.milestoneId === id) t.milestoneId = null;
      });
      fx.deliverables.forEach((d) => {
        if (d.milestoneId === id) d.milestoneId = null;
      });
    },
    async saveTask(input) {
      if (!manager) throw forbidden();
      const title = cleanTitle(input.title);
      if (title.length < 2 || title.length > 200) throw new WorkError("invalid", "Enter a title between 2 and 200 characters.", "title");
      let t = input.id ? fx.tasks.find((x) => x.id === input.id) : undefined;
      if (input.id && !t) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      const project = fx.projects.find((p) => p.id === (t?.projectId ?? input.projectId));
      if (!project) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      if (input.milestoneId && !fx.milestones.some((m) => m.id === input.milestoneId && m.projectId === project.id)) {
        throw new WorkError("invalid", "That milestone belongs to a different project.", "milestoneId");
      }
      checkAssignee(project, input.ownerSide, input.assigneeId);
      const previousAssignee = t?.assigneeId ?? null;
      const fields = {
        title,
        description: input.description.trim() || null,
        milestoneId: input.milestoneId,
        assigneeId: input.assigneeId,
        priority: input.priority,
        status: input.status,
        dueDate: input.dueDate,
        ownerSide: input.ownerSide,
        clientVisible: input.clientVisible || input.ownerSide === "client",
        updatedAt: new Date().toISOString(),
      };
      if (t) {
        Object.assign(t, fields);
      } else {
        t = { id: `tsk_${Date.now()}`, projectId: project.id, ...fields };
        fx.tasks.push(t);
        if (t.clientVisible) logActivity(project.organizationId, project.id, t.ownerSide === "client" ? "asked your team to" : "added task", title);
      }
      if (t.assigneeId && t.assigneeId !== previousAssignee && t.assigneeId !== viewer.id) {
        notify(t.assigneeId, "task_assigned", "Task assigned to you", `${title} · ${project.name}`,
          t.ownerSide === "client" ? "/workspace/tasks" : `/admin/projects/${project.id}`);
      }
      refreshProgress(project.id);
      return { ...t };
    },
    async deleteTask(id) {
      if (!manager) throw forbidden();
      const i = fx.tasks.findIndex((t) => t.id === id);
      if (i < 0) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      const { projectId } = fx.tasks[i]!;
      fx.tasks.splice(i, 1);
      refreshProgress(projectId);
    },
    async setTaskStatus(id, status) {
      const t = fx.tasks.find((x) => x.id === id && projectIds.has(x.projectId) && (!client || x.clientVisible));
      if (!t) throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      const project = fx.projects.find((p) => p.id === t.projectId)!;
      if (!manager) {
        if (viewer.role === "team_member" && t.assigneeId !== viewer.id) throw forbidden();
        if (client && (t.ownerSide !== "client" || !["todo", "done"].includes(status))) throw forbidden();
      }
      if (t.status === status) return { ...t };
      t.status = status;
      t.updatedAt = new Date().toISOString();
      if (t.clientVisible && status === "done") logActivity(project.organizationId, project.id, "completed", t.title);
      if (client && t.ownerSide === "client" && status === "done" && project.leadId) {
        notify(project.leadId, "task_assigned", "Client completed an action item", `${t.title} · ${project.name}`, `/admin/projects/${project.id}`);
      }
      refreshProgress(project.id);
      return { ...t };
    },
    async createUploadTarget(input) {
      if (client && !demoSettings.clientUploadsEnabled) throw new WorkError("forbidden", "File uploads are turned off for client accounts. Please send files to your Lean System team.");
      const { mimeType } = checkUpload(input);
      const project = visibleProjects.find((p) => p.id === input.projectId);
      if (!project) throw new WorkError("not_found", "That project no longer exists.");
      // Demo mode keeps no file contents, only the listing.
      return { storagePath: `${project.organizationId}/${project.id}/${crypto.randomUUID()}-${storageSafeName(input.fileName)}`, uploadUrl: null, mimeType };
    },
    async recordFile(input) {
      const project = visibleProjects.find((p) => p.id === input.projectId);
      if (!project || !input.storagePath.startsWith(`${project.organizationId}/${project.id}/`)) {
        throw new WorkError("not_found", "That project no longer exists.");
      }
      const name = input.name.trim().slice(0, 255) || "file";
      const file = {
        id: `fil_${Date.now()}_${fx.files.length}`,
        organizationId: project.organizationId,
        projectId: project.id,
        name,
        mimeType: input.reported.mimeType,
        sizeBytes: input.reported.sizeBytes,
        storagePath: input.storagePath,
        uploadedById: viewer.id,
        uploadedAt: new Date().toISOString(),
      };
      fx.files.push(file);
      logActivity(project.organizationId, project.id, "uploaded", name);
      if (client) {
        if (project.leadId) notify(project.leadId, "file_uploaded", `New file from ${viewer.fullName}`, `${name} · ${project.name}`, `/admin/projects/${project.id}`);
      } else {
        fx.users
          .filter((u) => u.organizationId === project.organizationId && u.status === "active")
          .forEach((u) => notify(u.id, "file_uploaded", "New file shared", `${name} · ${project.name}`, "/workspace/files"));
      }
      return { ...file };
    },
    async deleteFile(id) {
      const i = fx.files.findIndex((f) => f.id === id && projectIds.has(f.projectId));
      if (i < 0) throw new WorkError("not_found", "That file no longer exists.");
      if (!manager && fx.files[i]!.uploadedById !== viewer.id) throw forbidden();
      fx.files.splice(i, 1);
    },
    async getDownloadUrl() {
      return null; // nothing is stored in demo mode
    },
    async listThreads() {
      return fx.threads
        .filter((t) => canSeeOrg(t.organizationId))
        .map(withViewerState)
        .sort(byDateDesc("lastMessageAt"));
    },
    async getThread(id) {
      const t = visibleThread(id);
      if (!t) return null;
      const messages = fx.messages.filter((m) => m.threadId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { thread: withViewerState(t), messages };
    },
    async startThread(input) {
      if (viewer.status !== "active" || !canSeeOrg(input.organizationId)) throw forbidden();
      const subject = cleanTitle(input.subject);
      if (subject.length < 2 || subject.length > SUBJECT_MAX_LENGTH) {
        throw new WorkError("invalid", "Enter a subject between 2 and 200 characters.", "subject");
      }
      const body = cleanBody(input.body);
      if (input.projectId && !visibleProjects.some((p) => p.id === input.projectId && p.organizationId === input.organizationId)) {
        throw new WorkError("not_found", "That item no longer exists. Refresh the page and try again.");
      }
      const now = new Date().toISOString();
      const t: MessageThread = {
        id: `thr_${Date.now()}`,
        organizationId: input.organizationId,
        projectId: input.projectId,
        kind: input.kind,
        subject,
        status: sideStatus(),
        createdById: viewer.id,
        lastMessageAt: now,
        lastMessagePreview: body,
        lastAuthorId: viewer.id,
        // Unread for everyone without a read receipt (the author gets one below).
        unread: true,
      };
      fx.threads.push(t);
      addMessage(t, body);
      if (t.kind === "request") logActivity(t.organizationId, t.projectId, "raised a request", t.subject);
      notifyMessage(t, body, true);
      return withViewerState(t);
    },
    async postMessage(threadId, body) {
      const t = visibleThread(threadId);
      if (!t) throw new WorkError("not_found", "That conversation no longer exists, or you no longer have access to it.");
      const clean = cleanBody(body);
      const m = addMessage(t, clean);
      t.lastMessageAt = m.createdAt;
      t.status = sideStatus();
      t.unread = true;
      notifyMessage(t, clean, false);
      return m;
    },
    async setThreadStatus(threadId, status) {
      const t = visibleThread(threadId);
      if (!t) throw new WorkError("not_found", "That conversation no longer exists, or you no longer have access to it.");
      if (status === "resolved" ? t.status === "resolved" : t.status !== "resolved") return;
      t.status = status === "resolved" ? "resolved" : sideStatus();
      if (t.status === "resolved" && t.kind === "request") logActivity(t.organizationId, t.projectId, "resolved request", t.subject);
    },
    async markThreadRead(threadId) {
      const t = visibleThread(threadId);
      if (!t) return;
      const now = new Date().toISOString();
      threadReads.set(`${t.id}:${viewer.id}`, now);
      for (const n of fx.notifications) {
        if (n.userId === viewer.id && !n.readAt && n.kind === "message_received" && (n.href === `/admin/messages/${t.id}` || n.href === `/workspace/messages/${t.id}`)) {
          n.readAt = now;
        }
      }
    },
    async listNotifications() {
      return fx.notifications.filter((n) => n.userId === viewer.id).sort(byDateDesc("createdAt"));
    },
    async getPlatformSettings() {
      // Mirrors RLS: clients read the shared keys only.
      return client ? { ...demoSettings, defaultAccountManagerId: null } : { ...demoSettings };
    },
    async savePlatformSettings(input) {
      if (viewer.role !== "super_admin") throw forbidden();
      const name = input.workspaceName.trim().replace(/\s+/g, " ");
      if (name.length < 2 || name.length > 60) throw new WorkError("invalid", "Enter a workspace name between 2 and 60 characters.", "workspaceName");
      const email = input.supportEmail?.trim().toLowerCase() || null;
      if (email && (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
        throw new WorkError("invalid", "Enter a valid email address, or leave it empty.", "supportEmail");
      }
      if (input.defaultAccountManagerId && !isActiveStaff(input.defaultAccountManagerId)) {
        throw new WorkError("invalid", "Choose an active member of the Lean System team.", "defaultAccountManagerId");
      }
      Object.assign(demoSettings, {
        workspaceName: name,
        supportEmail: email,
        clientUploadsEnabled: input.clientUploadsEnabled,
        defaultAccountManagerId: input.defaultAccountManagerId,
      });
      fx.activity.push({ id: `act_${Date.now()}`, organizationId: null, projectId: null, actorId: viewer.id, verb: "updated", targetLabel: "platform settings", createdAt: new Date().toISOString() });
    },
    async updateMyProfile(input) {
      const name = input.fullName.trim().replace(/\s+/g, " ");
      if (name.length < 2 || name.length > 120) throw new WorkError("invalid", "Enter your name (2 to 120 characters).", "fullName");
      const title = input.title?.trim().replace(/\s+/g, " ") || null;
      if (title && title.length > 120) throw new WorkError("invalid", "Keep your job title under 120 characters.", "title");
      const me = fx.users.find((u) => u.id === viewer.id);
      if (!me) throw forbidden();
      me.fullName = name;
      me.title = title;
      return { ...me };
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

function pendingDemoInvitee(viewer: UserProfile, userId: string) {
  if (viewer.role !== "super_admin") throw new OnboardingError("forbidden", "You don't have permission to do that.");
  const invitee = fx.users.find((u) => u.id === userId);
  if (!invitee) throw new OnboardingError("not_found", "That invitation no longer exists.");
  if (invitee.status !== "invited") {
    throw new OnboardingError("invalid", "They've already accepted, so there's no invitation to change. Manage the account instead.");
  }
  return invitee;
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
