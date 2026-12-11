import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ApprovalDecisionError,
  OnboardingError,
  WorkError,
  type WorkErrorCode,
  type ApprovalDecisionErrorCode,
  type OnboardingErrorCode,
  type WorkspaceRepository,
} from "@/lib/data/repository";
import { cancelInvitationWithSupabase, inviteUserWithSupabase, resendInvitationWithSupabase } from "@/lib/data/invitations";
import { checkUpload, storageSafeName } from "@/lib/files";
import type { Database, FileRow, MessageRow, MessageThreadRow, ProjectRow } from "@/types/database";
import { DEFAULT_PLATFORM_SETTINGS, type MessageThread, type PlatformSettings, type UserProfile } from "@/types/domain";
import * as map from "@/lib/data/mappers";

type Client = SupabaseClient<Database>;

/** Map exceptions raised by public.decide_approval() to stable codes. */
const DECISION_ERRORS: [RegExp, ApprovalDecisionErrorCode][] = [
  [/only client admins/i, "forbidden"],
  [/approval not found/i, "not_found"],
  [/already decided/i, "already_decided"],
  [/note is required/i, "note_required"],
  [/2000 characters/i, "note_too_long"],
];

/** Map exceptions raised by the onboarding functions to codes and readable messages. */
const ONBOARDING_ERRORS: [RegExp, OnboardingErrorCode, string][] = [
  [/insufficient privilege/i, "forbidden", "You don't have permission to do that."],
  [/client not found/i, "not_found", "That client no longer exists."],
  [/code already in use/i, "code_taken", "That project code is already used. Choose another."],
  [/between 2 and 1[24]0 characters/i, "invalid", "Enter a name between 2 and 120 characters."],
  [/code must be/i, "invalid", "Project codes are 2 to 20 letters, numbers or hyphens."],
  [/due date/i, "invalid", "The due date must be on or after the start date."],
  [/account manager/i, "invalid", "The account manager must be an active member of the Lean System team."],
  [/project team/i, "invalid", "The project lead and team must be active members of the Lean System team."],
];

function onboardingError(message: string): OnboardingError {
  const hit = ONBOARDING_ERRORS.find(([re]) => re.test(message));
  return hit ? new OnboardingError(hit[1], hit[2]) : new OnboardingError("unknown", "Something went wrong. Please try again.");
}

// [pattern, code, message, form field]
const WORK_ERRORS: [RegExp, WorkErrorCode, string, string?][] = [
  [/insufficient privilege/i, "forbidden", "You don't have permission to do that."],
  [/upload not found/i, "not_found", "The upload didn't finish. Please try again."],
  [/invalid storage path/i, "invalid", "That upload couldn't be matched to the project. Please try again."],
  [/file name must be/i, "invalid", "File names can be up to 255 characters."],
  [/(task|milestone|project|file) not found/i, "not_found", "That item no longer exists. Refresh the page and try again."],
  [/title must be between 2 and 140/i, "invalid", "Enter a title between 2 and 140 characters.", "title"],
  [/title must be between 2 and 200/i, "invalid", "Enter a title between 2 and 200 characters.", "title"],
  [/description must be/i, "invalid", "The description is too long.", "description"],
  [/dates are required/i, "invalid", "Choose a start and due date.", "dueDate"],
  [/due date must be/i, "invalid", "The due date must be on or after the start date.", "dueDate"],
  [/milestone is not part/i, "invalid", "That milestone belongs to a different project.", "milestoneId"],
  [/assignee must be on the project team/i, "invalid", "Assign it to someone on the project team.", "assigneeId"],
  [/assignee must belong to the client/i, "invalid", "Assign it to someone at the client, or leave it unassigned.", "assigneeId"],
  [/assignee is not available/i, "invalid", "That person's account isn't active.", "assigneeId"],
  [/thread not found/i, "not_found", "That conversation no longer exists, or you no longer have access to it."],
  [/subject must be/i, "invalid", "Enter a subject between 2 and 200 characters.", "subject"],
  [/message must be/i, "invalid", "Write a message of up to 10,000 characters.", "body"],
  [/status must be/i, "invalid", "That status isn't valid."],
  [/workspace name must be/i, "invalid", "Enter a workspace name between 2 and 60 characters.", "workspaceName"],
  [/support email/i, "invalid", "Enter a valid email address, or leave it empty.", "supportEmail"],
  [/account manager must be/i, "invalid", "Choose an active member of the Lean System team.", "defaultAccountManagerId"],
  [/name must be between 2 and 120/i, "invalid", "Enter your name (2 to 120 characters).", "fullName"],
  [/job title must be/i, "invalid", "Keep your job title under 120 characters.", "title"],
];

function workError(message: string): WorkError {
  const hit = WORK_ERRORS.find(([re]) => re.test(message));
  return hit ? new WorkError(hit[1], hit[2], hit[3]) : new WorkError("unknown", "Something went wrong. Please try again.");
}

const FILES_BUCKET = "project-files";

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/**
 * Live repository. Queries run with the viewer's session, so Row Level
 * Security decides what is returned — no visibility logic lives here.
 */
export function createSupabaseRepository(db: Client, viewer: UserProfile): WorkspaceRepository {
  const threadOf = (t: MessageThreadRow, last: MessageRow | undefined, lastRead: string | undefined): MessageThread =>
    map.thread(t, {
      preview: last?.body ?? "",
      lastAuthorId: last?.author_id ?? t.created_by_id,
      unread: !!last && last.author_id !== viewer.id && (!lastRead || lastRead < last.created_at),
    });

  return {
    async listOrganizations() {
      return unwrap(await db.from("organizations").select("*").order("name")).map(map.organization);
    },
    async getOrganization(id) {
      const row = unwrap(await db.from("organizations").select("*").eq("id", id).maybeSingle());
      return row ? map.organization(row) : null;
    },
    async listUsers(filter) {
      let q = db.from("profiles").select("*").order("full_name");
      if (filter?.organizationId) q = q.eq("organization_id", filter.organizationId);
      if (filter?.internal === true) q = q.is("organization_id", null);
      if (filter?.internal === false) q = q.not("organization_id", "is", null);
      return unwrap(await q).map(map.profile);
    },
    async listProjects(filter) {
      let q = db.from("projects").select("*").order("due_date");
      if (filter?.organizationId) q = q.eq("organization_id", filter.organizationId);
      // One round trip: RLS limits project_members to projects this user can see.
      const [projectRes, memberRes] = await Promise.all([q, db.from("project_members").select("*")]);
      const members = unwrap(memberRes);
      return unwrap(projectRes).map((r) => map.project(r, members));
    },
    async getProject(id) {
      const [projectRes, memberRes] = await Promise.all([
        db.from("projects").select("*").eq("id", id).maybeSingle(),
        db.from("project_members").select("*").eq("project_id", id),
      ]);
      const row = unwrap(projectRes);
      return row ? map.project(row, unwrap(memberRes)) : null;
    },
    async listMilestones(filter) {
      let q = db.from("milestones").select("*").order("position");
      if (filter?.projectId) q = q.eq("project_id", filter.projectId);
      return unwrap(await q).map(map.milestone);
    },
    async listTasks(filter) {
      let q = db.from("tasks").select("*").order("due_date", { nullsFirst: false });
      if (filter?.projectId) q = q.eq("project_id", filter.projectId);
      if (filter?.assigneeId) q = q.eq("assignee_id", filter.assigneeId);
      return unwrap(await q).map(map.task);
    },
    async listDeliverables(filter) {
      let q = db.from("deliverables").select("*").order("updated_at", { ascending: false });
      if (filter?.projectId) q = q.eq("project_id", filter.projectId);
      return unwrap(await q).map(map.deliverable);
    },
    async listApprovals(filter) {
      let q = db.from("approvals").select("*").order("requested_at", { ascending: false });
      if (filter?.projectId) q = q.eq("project_id", filter.projectId);
      if (filter?.status) q = q.eq("status", filter.status);
      return unwrap(await q).map(map.approval);
    },
    async listFiles(filter) {
      let q = db.from("files").select("*").order("uploaded_at", { ascending: false });
      if (filter?.projectId) q = q.eq("project_id", filter.projectId);
      return unwrap(await q).map(map.file);
    },
    async decideApproval({ approvalId, decision, note }) {
      const { data, error } = await db.rpc("decide_approval", {
        approval_id: approvalId,
        decision,
        note: note ?? null,
      });
      if (error) {
        const code = DECISION_ERRORS.find(([re]) => re.test(error.message))?.[1] ?? "unknown";
        throw new ApprovalDecisionError(code, error.message);
      }
      return map.approval(data as Database["public"]["Tables"]["approvals"]["Row"]);
    },
    async createOrganization(input) {
      const { data, error } = await db.rpc("create_client_organization", {
        org_name: input.name,
        org_city: input.city,
        org_segment: input.segment,
        org_account_manager_id: input.accountManagerId,
      });
      if (error || !data) throw onboardingError(error?.message ?? "");
      return map.organization(data);
    },
    async createProject(input) {
      const { data, error } = await db.rpc("create_project", {
        organization_id: input.organizationId,
        project_name: input.name,
        project_code: input.code,
        service_line: input.serviceLine,
        start_date: input.startDate,
        due_date: input.dueDate,
        description: input.description,
        lead_id: input.leadId,
        member_ids: input.memberIds,
      });
      if (error || !data) throw onboardingError(error?.message ?? "");
      const lead = input.leadId ? [input.leadId] : [];
      const members = [...new Set([...input.memberIds, ...lead])].map((user_id) => ({
        project_id: data.id,
        user_id,
        added_at: data.created_at,
      }));
      return map.project(data, members);
    },
    async inviteUser(input) {
      return inviteUserWithSupabase(viewer, input);
    },
    async resendInvitation(input) {
      return resendInvitationWithSupabase(viewer, input);
    },
    async cancelInvitation(userId) {
      return cancelInvitationWithSupabase(viewer, userId);
    },
    async saveMilestone(input) {
      const { data, error } = await db.rpc("save_milestone", {
        milestone_id: input.id,
        project_id: input.projectId,
        title: input.title,
        start_date: input.startDate,
        due_date: input.dueDate,
        description: input.description,
        status: input.status,
      });
      if (error || !data) throw workError(error?.message ?? "");
      return map.milestone(data);
    },
    async deleteMilestone(id) {
      const { error } = await db.rpc("delete_milestone", { milestone_id: id });
      if (error) throw workError(error.message);
    },
    async saveTask(input) {
      const { data, error } = await db.rpc("save_task", {
        task_id: input.id,
        project_id: input.projectId,
        title: input.title,
        description: input.description,
        milestone_id: input.milestoneId,
        assignee_id: input.assigneeId,
        priority: input.priority,
        status: input.status,
        due_date: input.dueDate,
        owner_side: input.ownerSide,
        client_visible: input.clientVisible,
      });
      if (error || !data) throw workError(error?.message ?? "");
      return map.task(data);
    },
    async deleteTask(id) {
      const { error } = await db.rpc("delete_task", { task_id: id });
      if (error) throw workError(error.message);
    },
    async setTaskStatus(id, status) {
      const { data, error } = await db.rpc("set_task_status", { task_id: id, status });
      if (error || !data) throw workError(error?.message ?? "");
      return map.task(data);
    },
    async createUploadTarget(input) {
      const check = checkUpload(input);
      const [projectRes, switchRes] = await Promise.all([
        db.from("projects").select("*").eq("id", input.projectId).maybeSingle(),
        db.from("platform_settings").select("value").eq("key", "client_uploads_enabled").maybeSingle(),
      ]);
      // Storage enforces this too; checking first gives a clear message.
      if (viewer.organizationId && unwrap<{ value: unknown } | null>(switchRes)?.value === false) {
        throw new WorkError("forbidden", "File uploads are turned off for client accounts. Please send files to your Lean System team.");
      }
      const project = unwrap<ProjectRow | null>(projectRes);
      if (!project) throw new WorkError("not_found", "That project no longer exists.");
      const storagePath = `${project.organization_id}/${project.id}/${crypto.randomUUID()}-${storageSafeName(input.fileName)}`;
      const { data, error } = await db.storage.from(FILES_BUCKET).createSignedUploadUrl(storagePath);
      if (error || !data) {
        console.error("[files] createSignedUploadUrl failed", error);
        if (/row-level security|unauthorized|403/i.test(error?.message ?? "")) throw new WorkError("forbidden", "You can't upload to this project.");
        throw new WorkError("unknown", "The upload couldn't be started. Please try again.");
      }
      return { storagePath, uploadUrl: data.signedUrl, mimeType: check.mimeType };
    },
    async recordFile(input) {
      const { data, error } = await db.rpc("record_file", {
        project_id: input.projectId,
        storage_path: input.storagePath,
        name: input.name,
      });
      if (error || !data) {
        // Don't leave an unlisted object behind.
        await db.storage.from(FILES_BUCKET).remove([input.storagePath]);
        throw workError(error?.message ?? "");
      }
      return map.file(data);
    },
    async deleteFile(id) {
      const { data: path, error } = await db.rpc("delete_file", { file_id: id });
      if (error || !path) throw workError(error?.message ?? "file not found");
      const { error: removeError } = await db.storage.from(FILES_BUCKET).remove([path]);
      if (removeError) console.error("[files] record deleted but object remains", path, removeError);
    },
    async getDownloadUrl(id) {
      const row = unwrap<FileRow | null>(await db.from("files").select("*").eq("id", id).maybeSingle());
      if (!row) return null;
      const { data, error } = await db.storage.from(FILES_BUCKET).createSignedUrl(row.storage_path, 60, { download: row.name });
      if (error || !data) {
        console.error("[files] createSignedUrl failed", error);
        return null;
      }
      return data.signedUrl;
    },
    async listThreads() {
      const threads = unwrap(
        await db.from("message_threads").select("*").order("last_message_at", { ascending: false }).limit(100),
      );
      if (!threads.length) return [];
      const ids = threads.map((t) => t.id);
      const [messages, reads] = await Promise.all([
        db.from("messages").select("*").in("thread_id", ids).order("created_at", { ascending: false }).limit(500),
        db.from("thread_reads").select("*").in("thread_id", ids).eq("user_id", viewer.id),
      ]);
      const latest = new Map<string, MessageRow>();
      for (const m of unwrap(messages)) if (!latest.has(m.thread_id)) latest.set(m.thread_id, m);
      const readAt = new Map(unwrap(reads).map((r) => [r.thread_id, r.last_read_at]));
      return threads.map((t) => threadOf(t, latest.get(t.id), readAt.get(t.id)));
    },
    async getThread(id) {
      const [threadRes, messageRes, readRes] = await Promise.all([
        db.from("message_threads").select("*").eq("id", id).maybeSingle(),
        db.from("messages").select("*").eq("thread_id", id).order("created_at").limit(1000),
        db.from("thread_reads").select("*").eq("thread_id", id).eq("user_id", viewer.id).maybeSingle(),
      ]);
      const row = unwrap<MessageThreadRow | null>(threadRes);
      if (!row) return null;
      const messages = unwrap<MessageRow[]>(messageRes);
      const read = unwrap<{ last_read_at: string } | null>(readRes);
      return { thread: threadOf(row, messages.at(-1), read?.last_read_at), messages: messages.map(map.message) };
    },
    async startThread(input) {
      const { data, error } = await db.rpc("start_thread", {
        organization_id: input.organizationId,
        project_id: input.projectId,
        kind: input.kind,
        subject: input.subject,
        body: input.body,
      });
      if (error || !data) throw workError(error?.message ?? "");
      return map.thread(data, { preview: input.body, lastAuthorId: viewer.id, unread: false });
    },
    async postMessage(threadId, body) {
      const { data, error } = await db.rpc("post_message", { thread_id: threadId, body });
      if (error || !data) throw workError(error?.message ?? "");
      return map.message(data);
    },
    async setThreadStatus(threadId, status) {
      const { error } = await db.rpc("set_thread_status", { thread_id: threadId, status });
      if (error) throw workError(error.message);
    },
    async markThreadRead(threadId) {
      const { error } = await db.rpc("mark_thread_read", { thread_id: threadId });
      if (error) console.error("[messages] mark_thread_read failed", error.message);
    },
    async listNotifications() {
      return unwrap(
        await db.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
      ).map(map.notification);
    },
    async getPlatformSettings() {
      const rows = unwrap<{ key: string; value: unknown }[]>(await db.from("platform_settings").select("key, value"));
      const v = new Map(rows.map((r) => [r.key, r.value]));
      const str = (k: string) => (typeof v.get(k) === "string" ? (v.get(k) as string) : null);
      return {
        workspaceName: str("workspace_name") ?? DEFAULT_PLATFORM_SETTINGS.workspaceName,
        supportEmail: str("support_email"),
        clientUploadsEnabled: typeof v.get("client_uploads_enabled") === "boolean" ? (v.get("client_uploads_enabled") as boolean) : true,
        defaultAccountManagerId: str("default_account_manager_id"),
      } satisfies PlatformSettings;
    },
    async savePlatformSettings(input) {
      const { error } = await db.rpc("save_platform_settings", {
        workspace_name: input.workspaceName,
        support_email: input.supportEmail,
        client_uploads_enabled: input.clientUploadsEnabled,
        default_account_manager_id: input.defaultAccountManagerId,
      });
      if (error) throw workError(error.message);
    },
    async updateMyProfile(input) {
      const { data, error } = await db.rpc("update_my_profile", { full_name: input.fullName, title: input.title });
      if (error || !data) throw workError(error?.message ?? "");
      return map.profile(data);
    },
    async listActivity(filter) {
      let q = db
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(filter?.limit ?? 100);
      if (filter?.projectId) q = q.eq("project_id", filter.projectId);
      return unwrap(await q).map(map.activity);
    },
  };
}
