import type {
  ActivityEvent,
  Approval,
  ApprovalStatus,
  Deliverable,
  FileAsset,
  Message,
  MessageThread,
  ThreadKind,
  Milestone,
  MilestoneStatus,
  Notification,
  Organization,
  PlatformSettings,
  Project,
  Role,
  ServiceLine,
  Task,
  TaskPriority,
  TaskStatus,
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

/** Failure from a task or milestone change; `message` is safe to show. */
export type WorkErrorCode = "forbidden" | "invalid" | "not_found" | "unknown";

export class WorkError extends Error {
  constructor(
    readonly code: WorkErrorCode,
    message: string,
    /** Form field the message belongs to, when there is one. */
    readonly field?: string,
  ) {
    super(message);
    this.name = "WorkError";
  }
}

export interface SaveMilestoneInput {
  /** null creates a milestone. */
  id: string | null;
  projectId: string;
  title: string;
  description: string;
  startDate: string;
  dueDate: string;
  status: MilestoneStatus;
}

export interface SaveTaskInput {
  /** null creates a task. */
  id: string | null;
  projectId: string;
  title: string;
  description: string;
  milestoneId: string | null;
  assigneeId: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  /** "client" makes it an action item for the client's team; always visible to them. */
  ownerSide: "lean" | "client";
  clientVisible: boolean;
}

export interface UploadRequest {
  projectId: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
}

/** Where the browser sends the bytes. `uploadUrl` is null in demo mode (nothing is stored). */
export interface UploadTarget {
  storagePath: string;
  /** Single-use signed URL for this path, valid for two hours. */
  uploadUrl: string | null;
  mimeType: string;
}

export const MESSAGE_MAX_LENGTH = 10000;
export const SUBJECT_MAX_LENGTH = 200;

export interface StartThreadInput {
  organizationId: string;
  projectId: string | null;
  kind: ThreadKind;
  subject: string;
  body: string;
}

export interface ThreadWithMessages {
  thread: MessageThread;
  /** Oldest first. */
  messages: Message[];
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

export interface ResendInvitationInput {
  userId: string;
  delivery: InviteDelivery;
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
  /**
   * Super Admin only, for people who haven't accepted yet. Sends a fresh email
   * or returns a fresh link; earlier links stop working. Throws OnboardingError.
   */
  resendInvitation(input: ResendInvitationInput): Promise<{ link: string | null }>;
  /** Super Admin only. Removes an invitation that hasn't been accepted, and its account. Throws OnboardingError. */
  cancelInvitation(userId: string): Promise<void>;

  /** Managers only. Throws WorkError. */
  saveMilestone(input: SaveMilestoneInput): Promise<Milestone>;
  deleteMilestone(id: string): Promise<void>;
  /** Managers only. Throws WorkError. */
  saveTask(input: SaveTaskInput): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  /**
   * Managers: any task. Team members: tasks assigned to them. Clients: their
   * own action items, to "todo" or "done" only. Throws WorkError.
   */
  setTaskStatus(id: string, status: TaskStatus): Promise<Task>;

  /** Checks the request and reserves a storage path with a one-off upload token. Throws WorkError. */
  createUploadTarget(input: UploadRequest): Promise<UploadTarget>;
  /** Registers an uploaded object; size and type are read from Storage. Throws WorkError. */
  recordFile(input: {
    projectId: string;
    storagePath: string;
    name: string;
    /** What the browser reported. Used only in demo mode; Supabase reads the real values from Storage. */
    reported: { sizeBytes: number; mimeType: string };
  }): Promise<FileAsset>;
  /** Managers, or the person who uploaded it. Throws WorkError. */
  deleteFile(id: string): Promise<void>;
  /** Short-lived download link, or null when the file can't be reached (or in demo mode). */
  getDownloadUrl(id: string): Promise<string | null>;

  listThreads(): Promise<MessageThread[]>;
  /** The thread and its messages, or null when it doesn't exist or isn't visible. */
  getThread(id: string): Promise<ThreadWithMessages | null>;
  /** Anyone who can see the organization. Throws WorkError. */
  startThread(input: StartThreadInput): Promise<MessageThread>;
  /** Replying moves the thread to the other side's court and reopens a resolved one. Throws WorkError. */
  postMessage(threadId: string, body: string): Promise<Message>;
  /** "open" reopens a resolved thread. Throws WorkError. */
  setThreadStatus(threadId: string, status: "resolved" | "open"): Promise<void>;
  /** Records that the viewer has read the thread and clears its message notifications. */
  markThreadRead(threadId: string): Promise<void>;
  listNotifications(): Promise<Notification[]>;

  /** Everyone can read; clients get the shared keys only (others fall back to defaults). */
  getPlatformSettings(): Promise<PlatformSettings>;
  /** Super Admin only. Throws WorkError. */
  savePlatformSettings(input: PlatformSettings): Promise<void>;
  /** The signed-in person's own name and job title. Throws WorkError. */
  updateMyProfile(input: { fullName: string; title: string | null }): Promise<UserProfile>;
  listActivity(filter?: { projectId?: string; limit?: number }): Promise<ActivityEvent[]>;
}
