import type * as DB from "@/types/database";
import type * as D from "@/types/domain";

/** snake_case database rows → camelCase domain objects. */

export const organization = (r: DB.OrganizationRow): D.Organization => ({
  id: r.id,
  name: r.name,
  slug: r.slug,
  segment: r.segment,
  city: r.city,
  status: r.status,
  accountManagerId: r.account_manager_id,
  createdAt: r.created_at,
});

export const profile = (r: DB.ProfileRow): D.UserProfile => ({
  id: r.id,
  fullName: r.full_name || r.email,
  email: r.email,
  role: r.role,
  organizationId: r.organization_id,
  title: r.title,
  avatarUrl: r.avatar_url,
  status: r.status,
  lastActiveAt: r.last_active_at,
  invitedAt: r.invited_at,
});

export const project = (r: DB.ProjectRow, members: DB.ProjectMemberRow[]): D.Project => ({
  id: r.id,
  organizationId: r.organization_id,
  code: r.code,
  name: r.name,
  description: r.description,
  serviceLine: r.service_line,
  status: r.status,
  health: r.health,
  progress: r.progress,
  startDate: r.start_date,
  dueDate: r.due_date,
  leadId: r.lead_id,
  memberIds: members.filter((m) => m.project_id === r.id).map((m) => m.user_id),
});

export const milestone = (r: DB.MilestoneRow): D.Milestone => ({
  id: r.id,
  projectId: r.project_id,
  title: r.title,
  description: r.description,
  status: r.status,
  startDate: r.start_date,
  dueDate: r.due_date,
  position: r.position,
});

export const task = (r: DB.TaskRow): D.Task => ({
  id: r.id,
  projectId: r.project_id,
  milestoneId: r.milestone_id,
  title: r.title,
  description: r.description,
  status: r.status,
  priority: r.priority,
  assigneeId: r.assignee_id,
  ownerSide: r.owner_side,
  dueDate: r.due_date,
  clientVisible: r.client_visible,
  updatedAt: r.updated_at,
});

export const deliverable = (r: DB.DeliverableRow): D.Deliverable => ({
  id: r.id,
  projectId: r.project_id,
  milestoneId: r.milestone_id,
  title: r.title,
  type: r.type,
  status: r.status,
  version: r.version,
  dueDate: r.due_date,
  updatedAt: r.updated_at,
});

export const approval = (r: DB.ApprovalRow): D.Approval => ({
  id: r.id,
  projectId: r.project_id,
  deliverableId: r.deliverable_id,
  title: r.title,
  summary: r.summary,
  status: r.status,
  requestedById: r.requested_by_id,
  requestedAt: r.requested_at,
  dueDate: r.due_date,
  decidedById: r.decided_by_id,
  decidedAt: r.decided_at,
  decisionNote: r.decision_note,
});

export const file = (r: DB.FileRow): D.FileAsset => ({
  id: r.id,
  organizationId: r.organization_id,
  projectId: r.project_id,
  name: r.name,
  mimeType: r.mime_type,
  sizeBytes: r.size_bytes,
  storagePath: r.storage_path,
  uploadedById: r.uploaded_by_id,
  uploadedAt: r.uploaded_at,
});

export const thread = (
  r: DB.MessageThreadRow,
  extra: { preview: string; lastAuthorId: string; unread: boolean },
): D.MessageThread => ({
  id: r.id,
  organizationId: r.organization_id,
  projectId: r.project_id,
  kind: r.kind,
  subject: r.subject,
  status: r.status,
  createdById: r.created_by_id,
  lastMessageAt: r.last_message_at,
  lastMessagePreview: extra.preview,
  lastAuthorId: extra.lastAuthorId,
  unread: extra.unread,
});

export const message = (r: DB.MessageRow): D.Message => ({
  id: r.id,
  threadId: r.thread_id,
  authorId: r.author_id,
  body: r.body,
  createdAt: r.created_at,
});

export const notification = (r: DB.NotificationRow): D.Notification => ({
  id: r.id,
  userId: r.user_id,
  kind: r.kind,
  title: r.title,
  body: r.body,
  href: r.href,
  createdAt: r.created_at,
  readAt: r.read_at,
});

export const activity = (r: DB.ActivityLogRow): D.ActivityEvent => ({
  id: r.id,
  organizationId: r.organization_id,
  projectId: r.project_id,
  actorId: r.actor_id,
  verb: r.verb,
  targetLabel: r.target_label,
  createdAt: r.created_at,
});
