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
  Role,
  ServiceLine,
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

// ─── Onboarding: clients, projects, invitations ──────────────────────

export type OnboardingErrorCode =
  | "forbidden"
  | "invalid"
  | "not_found"
  | "code_taken"
  | "email_taken"
  | "not_configured"
  | "email_failed"
  | "unknown";

/** Thrown by createOrganization / createProject / inviteUser. `message` is safe to show. */
export class OnboardingError extends Error {
  constructor(
    public readonly code: OnboardingErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "OnboardingError";
  }
}

export interface CreateOrganizationInput {
  name: string;
  city: string;
  segment: Organization["segment"];
  accountManagerId: string | null;
}

export interface CreateProjectInput {
  organizationId: string;
  name: string;
  code: string;
  serviceLine: ServiceLine;
  startDate: string;
  dueDate: string;
  description: string;
  leadId: string | null;
  memberIds: string[];
}

export type InviteDelivery = "email" | "link";

export interface InviteUserInput {
  email: string;
  fullName: string;
  role: Role;
  /** Required for client roles, null for Lean System staff. */
  organizationId: string | null;
  title: string | null;
  /** "email": Supabase sends the invitation. "link": return a link to share yourself. */
  delivery: InviteDelivery;
  /** Absolute origin of this app, e.g. https://workspace.example.com */
  appOrigin: string;
}

export interface InviteUserResult {
  user: UserProfile;
  /** Present for delivery "link". Single use; opens the set-password page. */
  link: string | null;
}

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

  /** Super Admin only. Throws OnboardingError. */
  createOrganization(input: CreateOrganizationInput): Promise<Organization>;
  /** Super Admin and Project Manager. Throws OnboardingError. */
  createProject(input: CreateProjectInput): Promise<Project>;
  /** Super Admin only. Creates the account (status "invited") and sends or returns the invitation. */
  inviteUser(input: InviteUserInput): Promise<InviteUserResult>;

  listThreads(): Promise<MessageThread[]>;
  listNotifications(): Promise<Notification[]>;
  listActivity(filter?: { projectId?: string; limit?: number }): Promise<ActivityEvent[]>;
}
