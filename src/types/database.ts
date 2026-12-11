/**
 * Database types for supabase/migrations/20261209000000_initial_schema.sql.
 *
 * Hand-maintained until a project is linked. Regenerate with:
 *   npx supabase gen types typescript --linked > src/types/database.ts
 */

type Enum<T extends string> = T;

export type AppRole = Enum<"super_admin" | "project_manager" | "team_member" | "client_admin" | "client_member">;

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  segment: "agency" | "developer" | "consultant" | "brokerage";
  city: string;
  status: "onboarding" | "active" | "paused" | "archived";
  account_manager_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  role: AppRole;
  organization_id: string | null;
  title: string | null;
  avatar_url: string | null;
  status: "active" | "invited" | "suspended";
  last_active_at: string | null;
  invited_by: string | null;
  invited_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectRow = {
  id: string;
  organization_id: string;
  code: string;
  name: string;
  description: string;
  service_line: "website" | "lead_generation" | "advertising" | "whatsapp_automation" | "lead_qualification";
  status: "planning" | "in_progress" | "in_review" | "on_hold" | "completed";
  health: "on_track" | "at_risk" | "off_track";
  progress: number;
  start_date: string;
  due_date: string;
  lead_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectMemberRow = {
  project_id: string;
  user_id: string;
  added_at: string;
};

export type MilestoneRow = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: "upcoming" | "in_progress" | "completed" | "overdue";
  start_date: string;
  due_date: string;
  position: number;
  created_at: string;
  updated_at: string;
};

export type TaskRow = {
  id: string;
  project_id: string;
  milestone_id: string | null;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "in_review" | "blocked" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  assignee_id: string | null;
  owner_side: "lean" | "client";
  due_date: string | null;
  client_visible: boolean;
  created_at: string;
  updated_at: string;
};

export type DeliverableRow = {
  id: string;
  project_id: string;
  milestone_id: string | null;
  title: string;
  type: "design" | "copy" | "build" | "campaign" | "report" | "automation";
  status: "draft" | "internal_review" | "awaiting_approval" | "changes_requested" | "approved" | "delivered";
  version: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type ApprovalRow = {
  id: string;
  project_id: string;
  deliverable_id: string;
  title: string;
  summary: string;
  status: "pending" | "approved" | "changes_requested";
  requested_by_id: string;
  requested_at: string;
  due_date: string | null;
  decided_by_id: string | null;
  decided_at: string | null;
  decision_note: string | null;
};

export type FileRow = {
  id: string;
  organization_id: string;
  project_id: string;
  name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  uploaded_by_id: string;
  uploaded_at: string;
};

export type MessageThreadRow = {
  id: string;
  organization_id: string;
  project_id: string | null;
  kind: "message" | "request";
  subject: string;
  status: "open" | "awaiting_client" | "awaiting_lean" | "resolved";
  created_by_id: string;
  created_at: string;
  last_message_at: string;
};

export type MessageRow = {
  id: string;
  thread_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type ThreadReadRow = {
  thread_id: string;
  user_id: string;
  last_read_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  kind:
    | "approval_requested"
    | "approval_decided"
    | "deliverable_shared"
    | "message_received"
    | "milestone_completed"
    | "task_assigned"
    | "file_uploaded";
  title: string;
  body: string;
  href: string | null;
  created_at: string;
  read_at: string | null;
};

export type ActivityLogRow = {
  id: string;
  organization_id: string | null;
  project_id: string | null;
  actor_id: string;
  verb: string;
  target_label: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type PlatformSettingRow = {
  key: string;
  value: unknown;
  updated_at: string;
  updated_by_id: string | null;
};

export type Database = {
  public: {
    Tables: {
      organizations: Table<OrganizationRow, "name" | "slug">;
      profiles: Table<ProfileRow, "id" | "email">;
      projects: Table<ProjectRow, "organization_id" | "code" | "name" | "service_line" | "start_date" | "due_date">;
      project_members: Table<ProjectMemberRow, "project_id" | "user_id">;
      milestones: Table<MilestoneRow, "project_id" | "title" | "start_date" | "due_date">;
      tasks: Table<TaskRow, "project_id" | "title">;
      deliverables: Table<DeliverableRow, "project_id" | "title" | "type">;
      approvals: Table<ApprovalRow, "project_id" | "deliverable_id" | "title" | "requested_by_id">;
      files: Table<FileRow, "organization_id" | "project_id" | "name" | "mime_type" | "size_bytes" | "storage_path" | "uploaded_by_id">;
      message_threads: Table<MessageThreadRow, "organization_id" | "subject" | "created_by_id">;
      messages: Table<MessageRow, "thread_id" | "author_id" | "body">;
      thread_reads: Table<ThreadReadRow, "thread_id" | "user_id">;
      notifications: Table<NotificationRow, "user_id" | "kind" | "title">;
      activity_logs: Table<ActivityLogRow, "actor_id" | "verb" | "target_label">;
      platform_settings: Table<PlatformSettingRow, "key" | "value">;
    };
    Views: Record<string, never>;
    Functions: {
      decide_approval: {
        Args: { approval_id: string; decision: ApprovalRow["status"]; note?: string | null };
        Returns: ApprovalRow;
      };
      current_role_name: { Args: Record<string, never>; Returns: AppRole };
      create_client_organization: {
        Args: { org_name: string; org_city?: string; org_segment?: OrganizationRow["segment"]; org_account_manager_id?: string | null };
        Returns: OrganizationRow;
      };
      create_project: {
        Args: {
          organization_id: string;
          project_name: string;
          project_code: string;
          service_line: ProjectRow["service_line"];
          start_date: string;
          due_date: string;
          description?: string;
          lead_id?: string | null;
          member_ids?: string[];
        };
        Returns: ProjectRow;
      };
      accept_invitation: { Args: Record<string, never>; Returns: ProfileRow };
      save_milestone: {
        Args: {
          milestone_id: string | null;
          project_id: string | null;
          title: string;
          start_date: string;
          due_date: string;
          description?: string;
          status?: MilestoneRow["status"];
        };
        Returns: MilestoneRow;
      };
      delete_milestone: { Args: { milestone_id: string }; Returns: undefined };
      save_task: {
        Args: {
          task_id: string | null;
          project_id: string | null;
          title: string;
          description?: string;
          milestone_id?: string | null;
          assignee_id?: string | null;
          priority?: TaskRow["priority"];
          status?: TaskRow["status"];
          due_date?: string | null;
          owner_side?: TaskRow["owner_side"];
          client_visible?: boolean;
        };
        Returns: TaskRow;
      };
      set_task_status: { Args: { task_id: string; status: TaskRow["status"] }; Returns: TaskRow };
      delete_task: { Args: { task_id: string }; Returns: undefined };
      record_file: { Args: { project_id: string; storage_path: string; name: string }; Returns: FileRow };
      delete_file: { Args: { file_id: string }; Returns: string };
      start_thread: {
        Args: {
          organization_id: string;
          subject: string;
          body: string;
          project_id?: string | null;
          kind?: MessageThreadRow["kind"];
        };
        Returns: MessageThreadRow;
      };
      post_message: { Args: { thread_id: string; body: string }; Returns: MessageRow };
      set_thread_status: { Args: { thread_id: string; status: MessageThreadRow["status"] }; Returns: MessageThreadRow };
      mark_thread_read: { Args: { thread_id: string }; Returns: undefined };
      save_platform_settings: {
        Args: {
          workspace_name: string;
          support_email: string | null;
          client_uploads_enabled: boolean;
          default_account_manager_id?: string | null;
        };
        Returns: undefined;
      };
      update_my_profile: { Args: { full_name: string; title?: string | null }; Returns: ProfileRow };
    };
    Enums: { app_role: AppRole };
    CompositeTypes: Record<string, never>;
  };
};
