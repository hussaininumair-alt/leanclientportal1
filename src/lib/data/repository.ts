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

export type ApprovalDecision = "approved" | "changes_requested";

export interface DecideApprovalInput {
  approvalId: string;
  decision: ApprovalDecision;
  /** Required for changes_requested; optional for approved. Max 2000 chars. */
  note: string | null;
}

export type ApprovalDecisionErrorCode = "forbidden" | "not_found" | "already_decided" | "note_required" | "note_too_long" | "unknown";

/** Thrown by decideApproval(). Codes map 1:1 to the checks in public.decide_approval(). */
export class ApprovalDecisionError extends Error {
  constructor(
    public readonly code: ApprovalDecisionErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "ApprovalDecisionError";
  }
}

export const NOTE_MAX_LENGTH = 2000;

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

  /** Client admin decision on a pending approval. Throws ApprovalDecisionError. */
  decideApproval(input: DecideApprovalInput): Promise<Approval>;

  listThreads(): Promise<MessageThread[]>;
  listNotifications(): Promise<Notification[]>;
  listActivity(filter?: { projectId?: string; limit?: number }): Promise<ActivityEvent[]>;
}
