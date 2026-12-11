/**
 * Domain model for Lean Workspace.
 * These types are the contract between the data layer (Supabase or demo)
 * and the UI. They intentionally use camelCase; the Supabase repository
 * maps snake_case rows into these shapes.
 */

export type Id = string;
export type ISODate = string; // ISO-8601 timestamp or date

// ─── Roles ─────────────────────────────────────────────────────────
export const INTERNAL_ROLES = ["super_admin", "project_manager", "team_member"] as const;
export const CLIENT_ROLES = ["client_admin", "client_member"] as const;
export type InternalRole = (typeof INTERNAL_ROLES)[number];
export type ClientRole = (typeof CLIENT_ROLES)[number];
export type Role = InternalRole | ClientRole;

// ─── Organizations & people ────────────────────────────────────────
export type OrganizationStatus = "onboarding" | "active" | "paused" | "archived";

export interface Organization {
  id: Id;
  name: string;
  slug: string;
  segment: "agency" | "developer" | "consultant" | "brokerage";
  city: string;
  status: OrganizationStatus;
  accountManagerId: Id | null;
  createdAt: ISODate;
}

export type UserStatus = "active" | "invited" | "suspended";

export interface UserProfile {
  id: Id;
  fullName: string;
  email: string;
  role: Role;
  /** null for Lean System internal staff */
  organizationId: Id | null;
  title: string | null;
  avatarUrl: string | null;
  status: UserStatus;
  lastActiveAt: ISODate | null;
  /** When the latest invitation was sent. */
  invitedAt?: ISODate | null;
}

// ─── Projects ──────────────────────────────────────────────────────
export type ServiceLine =
  | "website"
  | "lead_generation"
  | "advertising"
  | "whatsapp_automation"
  | "lead_qualification";

export type ProjectStatus = "planning" | "in_progress" | "in_review" | "on_hold" | "completed";
export type ProjectHealth = "on_track" | "at_risk" | "off_track";

export interface Project {
  id: Id;
  organizationId: Id;
  code: string;
  name: string;
  description: string;
  serviceLine: ServiceLine;
  status: ProjectStatus;
  health: ProjectHealth;
  /** 0–100, derived from milestones server-side */
  progress: number;
  startDate: ISODate;
  dueDate: ISODate;
  leadId: Id | null;
  memberIds: Id[];
}

export type MilestoneStatus = "upcoming" | "in_progress" | "completed" | "overdue";

export interface Milestone {
  id: Id;
  projectId: Id;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  startDate: ISODate;
  dueDate: ISODate;
  position: number;
}

export type TaskStatus = "todo" | "in_progress" | "in_review" | "blocked" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: Id;
  projectId: Id;
  milestoneId: Id | null;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: Id | null;
  /** "client" = an action item the client's team owns (e.g. supply copy, give access). */
  ownerSide: "lean" | "client";
  dueDate: ISODate | null;
  /** Internal-only tasks are never returned to client roles (enforced by RLS). */
  clientVisible: boolean;
  updatedAt: ISODate;
}

export type DeliverableType = "design" | "copy" | "build" | "campaign" | "report" | "automation";
export type DeliverableStatus =
  | "draft"
  | "internal_review"
  | "awaiting_approval"
  | "changes_requested"
  | "approved"
  | "delivered";

export interface Deliverable {
  id: Id;
  projectId: Id;
  milestoneId: Id | null;
  title: string;
  type: DeliverableType;
  status: DeliverableStatus;
  version: number;
  dueDate: ISODate | null;
  updatedAt: ISODate;
}

export type ApprovalStatus = "pending" | "approved" | "changes_requested";

export interface Approval {
  id: Id;
  projectId: Id;
  deliverableId: Id;
  title: string;
  summary: string;
  status: ApprovalStatus;
  requestedById: Id;
  requestedAt: ISODate;
  dueDate: ISODate | null;
  decidedById: Id | null;
  decidedAt: ISODate | null;
  decisionNote: string | null;
}

export interface FileAsset {
  id: Id;
  organizationId: Id;
  projectId: Id;
  name: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  uploadedById: Id;
  uploadedAt: ISODate;
}

// ─── Communication ─────────────────────────────────────────────────
export type ThreadKind = "message" | "request";
export type ThreadStatus = "open" | "awaiting_client" | "awaiting_lean" | "resolved";

export interface MessageThread {
  id: Id;
  organizationId: Id;
  projectId: Id | null;
  kind: ThreadKind;
  subject: string;
  status: ThreadStatus;
  createdById: Id;
  lastMessageAt: ISODate;
  lastMessagePreview: string;
  lastAuthorId: Id;
  unread: boolean;
}

export interface Message {
  id: Id;
  threadId: Id;
  authorId: Id;
  body: string;
  createdAt: ISODate;
}

export type NotificationKind =
  | "approval_requested"
  | "approval_decided"
  | "deliverable_shared"
  | "message_received"
  | "milestone_completed"
  | "task_assigned"
  | "file_uploaded";

export interface Notification {
  id: Id;
  userId: Id;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string | null;
  createdAt: ISODate;
  readAt: ISODate | null;
}

export interface ActivityEvent {
  id: Id;
  organizationId: Id | null;
  projectId: Id | null;
  actorId: Id;
  verb: string;
  targetLabel: string;
  createdAt: ISODate;
}

// ─── Settings ──────────────────────────────────────────────────────
export interface PlatformSettings {
  /** Shown to everyone in the sidebar and emails. */
  workspaceName: string;
  /** Shown to clients as "Contact support". */
  supportEmail: string | null;
  /** When off, only Lean System staff can upload files (enforced in Storage). */
  clientUploadsEnabled: boolean;
  /** Preselected for new clients. Visible to Lean staff only. */
  defaultAccountManagerId: Id | null;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  workspaceName: "Lean Workspace",
  supportEmail: null,
  clientUploadsEnabled: true,
  defaultAccountManagerId: null,
};
