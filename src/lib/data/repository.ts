import type {
  ActivityEvent,
  Approval,
  ApprovalStatus,
  Deliverable,
  FileAsset,
  MessageThread,
  Milestone,
  Notification,
  Organization,
  Project,
  Task,
  UserProfile,
} from "@/types/domain";

/**
 * The data contract every page reads through.
 *
 * Implementations MUST return only what the current viewer is allowed to
 * see. The Supabase implementation gets this for free from RLS; the demo
 * implementation mirrors the same rules in code so the prototype behaves
 * like production.
 */
export interface WorkspaceRepository {
  listOrganizations(): Promise<Organization[]>;
  getOrganization(id: string): Promise<Organization | null>;
  listUsers(filter?: { organizationId?: string; internal?: boolean }): Promise<UserProfile[]>;

  listProjects(filter?: { organizationId?: string }): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  listMilestones(filter?: { projectId?: string }): Promise<Milestone[]>;
  listTasks(filter?: { projectId?: string; assigneeId?: string }): Promise<Task[]>;
  listDeliverables(filter?: { projectId?: string }): Promise<Deliverable[]>;
  listApprovals(filter?: { projectId?: string; status?: ApprovalStatus }): Promise<Approval[]>;
  listFiles(filter?: { projectId?: string }): Promise<FileAsset[]>;

  listThreads(): Promise<MessageThread[]>;
  listNotifications(): Promise<Notification[]>;
  listActivity(filter?: { projectId?: string; limit?: number }): Promise<ActivityEvent[]>;
}
