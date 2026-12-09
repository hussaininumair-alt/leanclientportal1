import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ApprovalDecisionError, type ApprovalDecisionErrorCode, type WorkspaceRepository } from "@/lib/data/repository";
import type { Database } from "@/types/database";
import type { MessageThread, UserProfile } from "@/types/domain";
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

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/**
 * Live repository. Queries run with the viewer's session, so Row Level
 * Security decides what is returned — no visibility logic lives here.
 */
export function createSupabaseRepository(db: Client, viewer: UserProfile): WorkspaceRepository {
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
      const latest = new Map<string, Database["public"]["Tables"]["messages"]["Row"]>();
      for (const m of unwrap(messages)) if (!latest.has(m.thread_id)) latest.set(m.thread_id, m);
      const readAt = new Map(unwrap(reads).map((r) => [r.thread_id, r.last_read_at]));
      return threads.map((t): MessageThread => {
        const last = latest.get(t.id);
        const lastRead = readAt.get(t.id);
        return map.thread(t, {
          preview: last?.body ?? "",
          lastAuthorId: last?.author_id ?? t.created_by_id,
          unread: !!last && last.author_id !== viewer.id && (!lastRead || lastRead < last.created_at),
        });
      });
    },
    async listNotifications() {
      return unwrap(
        await db.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
      ).map(map.notification);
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
