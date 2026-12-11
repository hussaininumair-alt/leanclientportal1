/**
 * ════════════════════════════════════════════════════════════════════
 *  DEMONSTRATION DATA — NOT PRODUCTION DATA
 * ════════════════════════════════════════════════════════════════════
 * Fictional organizations, people and projects used only when
 * LEAN_DATA_SOURCE=demo. Every name here is invented. This module is
 * imported exclusively by src/lib/data/demo-repository.ts, and the app
 * refuses to start in demo mode on the Vercel production environment.
 *
 * Dates are relative to "now" so the prototype always looks current.
 */
import type {
  ActivityEvent,
  Approval,
  Deliverable,
  FileAsset,
  Message,
  MessageThread,
  Milestone,
  Notification,
  Organization,
  Project,
  Task,
  UserProfile,
} from "@/types/domain";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const now = Date.now();
/** Date (YYYY-MM-DD) offset by n days from today. */
const d = (n: number) => new Date(now + n * DAY).toISOString().slice(0, 10);
/** Timestamp offset by n hours from now (negative = past). */
const h = (n: number) => new Date(now + n * HOUR).toISOString();

// ─── Organizations ──────────────────────────────────────────────────
export const organizations: Organization[] = [
  { id: "org_harbourline", name: "Harbourline Realty", slug: "harbourline", segment: "agency", city: "Dubai", status: "active", accountManagerId: "usr_sana", createdAt: h(-24 * 210) },
  { id: "org_meridian", name: "Meridian Estates", slug: "meridian", segment: "developer", city: "Abu Dhabi", status: "active", accountManagerId: "usr_james", createdAt: h(-24 * 120) },
  { id: "org_crestview", name: "Crestview Property Consultants", slug: "crestview", segment: "consultant", city: "Sharjah", status: "onboarding", accountManagerId: "usr_james", createdAt: h(-24 * 9) },
  { id: "org_oakridge", name: "Oakridge Homes Brokerage", slug: "oakridge", segment: "brokerage", city: "Dubai", status: "paused", accountManagerId: "usr_sana", createdAt: h(-24 * 300) },
];

// ─── People ─────────────────────────────────────────────────────────
export const users: UserProfile[] = [
  // Lean System — internal
  { id: "usr_adam", fullName: "Adam Whitfield", email: "adam@demo.leansystem.test", role: "super_admin", organizationId: null, title: "Managing Director", avatarUrl: null, status: "active", lastActiveAt: h(-1) },
  { id: "usr_sana", fullName: "Sana Malik", email: "sana@demo.leansystem.test", role: "project_manager", organizationId: null, title: "Senior Project Manager", avatarUrl: null, status: "active", lastActiveAt: h(-0.2) },
  { id: "usr_james", fullName: "James Carter", email: "james@demo.leansystem.test", role: "project_manager", organizationId: null, title: "Project Manager", avatarUrl: null, status: "active", lastActiveAt: h(-3) },
  { id: "usr_hamza", fullName: "Hamza Rahman", email: "hamza@demo.leansystem.test", role: "team_member", organizationId: null, title: "Automation Engineer", avatarUrl: null, status: "active", lastActiveAt: h(-0.5) },
  { id: "usr_elena", fullName: "Elena Novak", email: "elena@demo.leansystem.test", role: "team_member", organizationId: null, title: "Product Designer", avatarUrl: null, status: "active", lastActiveAt: h(-6) },
  { id: "usr_kofi", fullName: "Kofi Mensah", email: "kofi@demo.leansystem.test", role: "team_member", organizationId: null, title: "Paid Media Specialist", avatarUrl: null, status: "active", lastActiveAt: h(-26) },
  // Clients
  { id: "usr_layla", fullName: "Layla Haddad", email: "layla@harbourline.demo.test", role: "client_admin", organizationId: "org_harbourline", title: "Marketing Director", avatarUrl: null, status: "active", lastActiveAt: h(-2) },
  { id: "usr_omar", fullName: "Omar Siddiqui", email: "omar@harbourline.demo.test", role: "client_member", organizationId: "org_harbourline", title: "Sales Manager", avatarUrl: null, status: "active", lastActiveAt: h(-30) },
  { id: "usr_noor", fullName: "Noor Al-Amin", email: "noor@harbourline.demo.test", role: "client_member", organizationId: "org_harbourline", title: "Listings Coordinator", avatarUrl: null, status: "invited", lastActiveAt: null },
  { id: "usr_daniel", fullName: "Daniel Reyes", email: "daniel@meridian.demo.test", role: "client_admin", organizationId: "org_meridian", title: "Head of Sales & Marketing", avatarUrl: null, status: "active", lastActiveAt: h(-20) },
  { id: "usr_priya", fullName: "Priya Nair", email: "priya@crestview.demo.test", role: "client_admin", organizationId: "org_crestview", title: "Founder", avatarUrl: null, status: "active", lastActiveAt: h(-50) },
  { id: "usr_marcus", fullName: "Marcus Bell", email: "marcus@oakridge.demo.test", role: "client_admin", organizationId: "org_oakridge", title: "Director", avatarUrl: null, status: "suspended", lastActiveAt: h(-24 * 64) },
];

/** Personas offered on the demo sign-in screen. */
export const demoPersonaIds = ["usr_layla", "usr_omar", "usr_adam", "usr_sana", "usr_hamza"] as const;

// ─── Projects ───────────────────────────────────────────────────────
export const projects: Project[] = [
  {
    id: "prj_hrl_web", organizationId: "org_harbourline", code: "HRL-104", name: "Website rebuild",
    description: "New marketing site with listing search, area guides and integrated lead capture on every property page.",
    serviceLine: "website", status: "in_progress", health: "on_track", progress: 62,
    startDate: d(-48), dueDate: d(26), leadId: "usr_sana", memberIds: ["usr_sana", "usr_elena", "usr_hamza"],
  },
  {
    id: "prj_hrl_wa", organizationId: "org_harbourline", code: "HRL-107", name: "WhatsApp lead follow-up",
    description: "Automated WhatsApp sequences that respond to portal enquiries within 60 seconds and book viewings.",
    serviceLine: "whatsapp_automation", status: "in_review", health: "at_risk", progress: 84,
    startDate: d(-35), dueDate: d(4), leadId: "usr_james", memberIds: ["usr_james", "usr_hamza"],
  },
  {
    id: "prj_hrl_ads", organizationId: "org_harbourline", code: "HRL-109", name: "Off-plan launch campaign",
    description: "Meta and Google campaigns for the Q1 off-plan launch, with dedicated landing pages and CRM routing.",
    serviceLine: "advertising", status: "planning", health: "on_track", progress: 12,
    startDate: d(-6), dueDate: d(54), leadId: "usr_sana", memberIds: ["usr_sana", "usr_kofi", "usr_elena"],
  },
  {
    id: "prj_hrl_rent", organizationId: "org_harbourline", code: "HRL-098", name: "Rental enquiry funnel",
    description: "Lead funnel for long-term rental listings with qualification questions and agent round-robin.",
    serviceLine: "lead_generation", status: "completed", health: "on_track", progress: 100,
    startDate: d(-120), dueDate: d(-62), leadId: "usr_james", memberIds: ["usr_james", "usr_kofi"],
  },
  {
    id: "prj_mer_lp", organizationId: "org_meridian", code: "MER-201", name: "Waterfront residences landing pages",
    description: "Three campaign landing pages for the waterfront residences launch, with brochure gating.",
    serviceLine: "website", status: "in_progress", health: "on_track", progress: 45,
    startDate: d(-20), dueDate: d(18), leadId: "usr_james", memberIds: ["usr_james", "usr_elena"],
  },
  {
    id: "prj_mer_lq", organizationId: "org_meridian", code: "MER-204", name: "Lead qualification system",
    description: "Scoring and routing for inbound buyer leads by budget, timeline and unit type.",
    serviceLine: "lead_qualification", status: "in_progress", health: "off_track", progress: 31,
    startDate: d(-28), dueDate: d(9), leadId: "usr_sana", memberIds: ["usr_sana", "usr_hamza"],
  },
  {
    id: "prj_crv_lg", organizationId: "org_crestview", code: "CRV-301", name: "Lead generation foundation",
    description: "Tracking, CRM setup and the first always-on seller-lead campaign.",
    serviceLine: "lead_generation", status: "planning", health: "on_track", progress: 6,
    startDate: d(-4), dueDate: d(45), leadId: "usr_james", memberIds: ["usr_james", "usr_kofi"],
  },
];

// ─── Milestones ─────────────────────────────────────────────────────
type MS = [id: string, projectId: string, title: string, status: Milestone["status"], start: number, due: number, description?: string];
const ms: MS[] = [
  ["ms_web_1", "prj_hrl_web", "Discovery & sitemap", "completed", -48, -38, "Stakeholder interviews, competitor review and approved sitemap."],
  ["ms_web_2", "prj_hrl_web", "Design system & key pages", "completed", -38, -14, "Visual language, component library and five key page designs."],
  ["ms_web_3", "prj_hrl_web", "Development", "in_progress", -14, 10, "Front-end build, listing feed integration and lead forms."],
  ["ms_web_4", "prj_hrl_web", "Content migration & QA", "upcoming", 8, 20, "Area guides, team profiles and cross-device testing."],
  ["ms_web_5", "prj_hrl_web", "Launch", "upcoming", 20, 26, "DNS cut-over, redirects and post-launch monitoring."],
  ["ms_wa_1", "prj_hrl_wa", "Conversation design", "completed", -35, -24],
  ["ms_wa_2", "prj_hrl_wa", "CRM & portal integration", "completed", -24, -6],
  ["ms_wa_3", "prj_hrl_wa", "User acceptance testing", "overdue", -6, -1, "Sales team tests every flow against live enquiries."],
  ["ms_wa_4", "prj_hrl_wa", "Go-live", "upcoming", 0, 4],
  ["ms_ads_1", "prj_hrl_ads", "Strategy & audience plan", "in_progress", -6, 8],
  ["ms_ads_2", "prj_hrl_ads", "Creative & landing pages", "upcoming", 8, 30],
  ["ms_ads_3", "prj_hrl_ads", "Launch & optimisation", "upcoming", 30, 54],
  ["ms_rent_1", "prj_hrl_rent", "Funnel build", "completed", -120, -80],
  ["ms_rent_2", "prj_hrl_rent", "Launch & handover", "completed", -80, -62],
  ["ms_mer_1", "prj_mer_lp", "Wireframes", "completed", -20, -10],
  ["ms_mer_2", "prj_mer_lp", "Design & copy", "in_progress", -10, 6],
  ["ms_mer_3", "prj_mer_lp", "Build & launch", "upcoming", 6, 18],
  ["ms_lq_1", "prj_mer_lq", "Scoring model", "completed", -28, -14],
  ["ms_lq_2", "prj_mer_lq", "Routing rules & integration", "overdue", -14, -2],
  ["ms_lq_3", "prj_mer_lq", "Pilot with sales team", "upcoming", 0, 9],
  ["ms_crv_1", "prj_crv_lg", "Onboarding & access", "in_progress", -4, 5],
  ["ms_crv_2", "prj_crv_lg", "Tracking & CRM", "upcoming", 5, 20],
  ["ms_crv_3", "prj_crv_lg", "First campaign", "upcoming", 20, 45],
];
export const milestones: Milestone[] = ms.map(([id, projectId, title, status, start, due, description], i) => ({
  id, projectId, title, status, startDate: d(start), dueDate: d(due), description: description ?? null, position: i,
}));

// ─── Tasks ──────────────────────────────────────────────────────────
type TS = [id: string, projectId: string, milestoneId: string | null, title: string, status: Task["status"], priority: Task["priority"], assigneeId: string | null, due: number | null, clientVisible: boolean, updatedHoursAgo: number];
const ts: TS[] = [
  ["tsk_1", "prj_hrl_web", "ms_web_3", "Build property detail template", "in_progress", "high", "usr_hamza", 3, true, 2],
  ["tsk_2", "prj_hrl_web", "ms_web_3", "Connect listings feed (XML) to search", "in_review", "high", "usr_hamza", 1, true, 5],
  ["tsk_3", "prj_hrl_web", "ms_web_3", "Lead form → CRM webhook with source tagging", "todo", "urgent", "usr_hamza", 5, true, 20],
  ["tsk_4", "prj_hrl_web", "ms_web_3", "Responsive QA on area guide template", "todo", "medium", "usr_elena", 7, false, 30],
  ["tsk_5", "prj_hrl_web", "ms_web_4", "Provide final team headshots", "todo", "medium", null, 9, true, 50],
  ["tsk_6", "prj_hrl_web", "ms_web_4", "Supply copy for 12 area guides", "blocked", "high", null, 2, true, 26],
  ["tsk_7", "prj_hrl_web", "ms_web_2", "Homepage design sign-off", "done", "high", "usr_elena", -16, true, 340],
  ["tsk_8", "prj_hrl_wa", "ms_wa_3", "UAT: viewing booking flow", "in_progress", "urgent", "usr_hamza", -1, true, 1],
  ["tsk_9", "prj_hrl_wa", "ms_wa_3", "Fix duplicate message on portal re-enquiry", "in_progress", "urgent", "usr_hamza", 0, false, 3],
  ["tsk_10", "prj_hrl_wa", "ms_wa_4", "Approve WhatsApp template messages", "todo", "high", null, 1, true, 8],
  ["tsk_11", "prj_hrl_wa", "ms_wa_4", "Brief sales team on hand-off rules", "todo", "medium", "usr_james", 3, true, 12],
  ["tsk_12", "prj_hrl_ads", "ms_ads_1", "Audience research: off-plan investors", "in_progress", "medium", "usr_kofi", 4, true, 6],
  ["tsk_13", "prj_hrl_ads", "ms_ads_1", "Confirm launch budget split", "todo", "high", null, 6, true, 40],
  ["tsk_14", "prj_hrl_ads", "ms_ads_2", "Moodboard for campaign creative", "todo", "low", "usr_elena", 12, false, 60],
  ["tsk_15", "prj_mer_lp", "ms_mer_2", "Landing page copy — Residences A", "in_review", "high", "usr_elena", 2, true, 4],
  ["tsk_16", "prj_mer_lp", "ms_mer_2", "Brochure gating form spec", "in_progress", "medium", "usr_james", 4, false, 9],
  ["tsk_17", "prj_mer_lq", "ms_lq_2", "Budget band routing rules", "blocked", "urgent", "usr_hamza", -2, true, 22],
  ["tsk_18", "prj_mer_lq", "ms_lq_2", "Map CRM stages to scoring tiers", "in_progress", "high", "usr_sana", 1, false, 7],
  ["tsk_19", "prj_crv_lg", "ms_crv_1", "Collect ad account access", "todo", "high", "usr_james", 2, true, 18],
  ["tsk_20", "prj_crv_lg", "ms_crv_1", "Kick-off call recap", "done", "medium", "usr_james", -2, true, 48],
];
export const tasks: Task[] = ts.map(([id, projectId, milestoneId, title, status, priority, assigneeId, due, clientVisible, upd]) => ({
  id, projectId, milestoneId, title, status, priority, assigneeId,
  ownerSide: assigneeId === null && clientVisible ? "client" : "lean",
  dueDate: due === null ? null : d(due), clientVisible, updatedAt: h(-upd),
}));

// ─── Deliverables ───────────────────────────────────────────────────
type DS = [id: string, projectId: string, milestoneId: string | null, title: string, type: Deliverable["type"], status: Deliverable["status"], version: number, due: number | null, updatedHoursAgo: number];
const ds: DS[] = [
  ["dlv_1", "prj_hrl_web", "ms_web_2", "Homepage & listing page designs", "design", "approved", 3, -16, 320],
  ["dlv_2", "prj_hrl_web", "ms_web_3", "Property detail page — staging build", "build", "awaiting_approval", 1, 2, 5],
  ["dlv_3", "prj_hrl_web", "ms_web_4", "Area guide content template", "copy", "draft", 1, 10, 30],
  ["dlv_4", "prj_hrl_wa", "ms_wa_1", "Conversation flow map", "automation", "approved", 2, -24, 600],
  ["dlv_5", "prj_hrl_wa", "ms_wa_4", "WhatsApp template messages (8)", "copy", "awaiting_approval", 2, 1, 8],
  ["dlv_6", "prj_hrl_wa", "ms_wa_3", "UAT test report", "report", "internal_review", 1, 0, 3],
  ["dlv_7", "prj_hrl_ads", "ms_ads_1", "Audience & channel strategy", "report", "changes_requested", 1, 5, 28],
  ["dlv_8", "prj_hrl_rent", "ms_rent_2", "Rental funnel — handover pack", "report", "delivered", 1, -62, 1500],
  ["dlv_9", "prj_mer_lp", "ms_mer_2", "Residences A landing page design", "design", "awaiting_approval", 2, 2, 4],
  ["dlv_10", "prj_mer_lq", "ms_lq_1", "Lead scoring model", "automation", "approved", 1, -14, 340],
  ["dlv_11", "prj_crv_lg", "ms_crv_1", "Onboarding plan", "report", "delivered", 1, -2, 46],
];
export const deliverables: Deliverable[] = ds.map(([id, projectId, milestoneId, title, type, status, version, due, upd]) => ({
  id, projectId, milestoneId, title, type, status, version, dueDate: due === null ? null : d(due), updatedAt: h(-upd),
}));

// ─── Approvals ──────────────────────────────────────────────────────
export const approvals: Approval[] = [
  { id: "apr_1", projectId: "prj_hrl_web", deliverableId: "dlv_2", title: "Property detail page — staging build", summary: "Review the new property page on staging: gallery, floor plans, mortgage calculator and the enquiry form. Desktop and mobile.", status: "pending", requestedById: "usr_sana", requestedAt: h(-5), dueDate: d(2), decidedById: null, decidedAt: null, decisionNote: null },
  { id: "apr_2", projectId: "prj_hrl_wa", deliverableId: "dlv_5", title: "WhatsApp template messages (8)", summary: "Final wording for the eight template messages submitted to Meta for approval. Changes after submission add 24–48h.", status: "pending", requestedById: "usr_james", requestedAt: h(-8), dueDate: d(1), decidedById: null, decidedAt: null, decisionNote: null },
  { id: "apr_3", projectId: "prj_hrl_ads", deliverableId: "dlv_7", title: "Audience & channel strategy", summary: "Proposed audiences, channel split and launch sequencing for the off-plan campaign.", status: "changes_requested", requestedById: "usr_sana", requestedAt: h(-50), dueDate: d(-1), decidedById: "usr_layla", decidedAt: h(-28), decisionNote: "Please add a GCC-expat investor segment and reduce the Google search share to 30%." },
  { id: "apr_4", projectId: "prj_hrl_web", deliverableId: "dlv_1", title: "Homepage & listing page designs", summary: "Version 3 of homepage and listing page designs.", status: "approved", requestedById: "usr_sana", requestedAt: h(-360), dueDate: d(-15), decidedById: "usr_layla", decidedAt: h(-320), decisionNote: "Looks great — approved." },
  { id: "apr_5", projectId: "prj_mer_lp", deliverableId: "dlv_9", title: "Residences A landing page design", summary: "Revised design incorporating the new brand photography.", status: "pending", requestedById: "usr_james", requestedAt: h(-4), dueDate: d(3), decidedById: null, decidedAt: null, decisionNote: null },
];

// ─── Files ──────────────────────────────────────────────────────────
type FS = [id: string, projectId: string, name: string, mime: string, size: number, by: string, hoursAgo: number];
const fs: FS[] = [
  ["fil_1", "prj_hrl_web", "Harbourline sitemap v2.pdf", "application/pdf", 412_000, "usr_sana", 900],
  ["fil_2", "prj_hrl_web", "Brand guidelines 2026.pdf", "application/pdf", 8_420_000, "usr_layla", 1100],
  ["fil_3", "prj_hrl_web", "Team headshots.zip", "application/zip", 46_800_000, "usr_omar", 70],
  ["fil_4", "prj_hrl_web", "Property page — mobile.png", "image/png", 1_940_000, "usr_elena", 6],
  ["fil_5", "prj_hrl_wa", "Conversation flows.pdf", "application/pdf", 1_210_000, "usr_hamza", 580],
  ["fil_6", "prj_hrl_wa", "Agent roster & hours.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", 38_000, "usr_omar", 140],
  ["fil_7", "prj_hrl_ads", "Off-plan project fact sheet.pdf", "application/pdf", 3_300_000, "usr_layla", 52],
  ["fil_8", "prj_hrl_ads", "Strategy v1.pdf", "application/pdf", 980_000, "usr_sana", 50],
  ["fil_9", "prj_mer_lp", "Waterfront renders.zip", "application/zip", 128_000_000, "usr_daniel", 300],
  ["fil_10", "prj_crv_lg", "Onboarding plan.pdf", "application/pdf", 260_000, "usr_james", 46],
];
export const files: FileAsset[] = fs.map(([id, projectId, name, mimeType, sizeBytes, uploadedById, ago]) => {
  const organizationId = projects.find((p) => p.id === projectId)!.organizationId;
  return { id, organizationId, projectId, name, mimeType, sizeBytes, storagePath: `${organizationId}/${projectId}/${id}`, uploadedById, uploadedAt: h(-ago) };
});

// ─── Message threads ────────────────────────────────────────────────
export const threads: MessageThread[] = [
  { id: "thr_1", organizationId: "org_harbourline", projectId: "prj_hrl_wa", kind: "message", subject: "Template messages — tone for luxury listings", status: "awaiting_client", createdById: "usr_james", lastMessageAt: h(-1.5), lastMessagePreview: "We've softened the opening line for listings above 5M. Could you confirm before we submit to Meta?", lastAuthorId: "usr_james", unread: true },
  { id: "thr_2", organizationId: "org_harbourline", projectId: "prj_hrl_web", kind: "request", subject: "Add Arabic language toggle to the new site", status: "awaiting_lean", createdById: "usr_layla", lastMessageAt: h(-20), lastMessagePreview: "Is this something we can include before launch, or should it be phase two?", lastAuthorId: "usr_layla", unread: false },
  { id: "thr_3", organizationId: "org_harbourline", projectId: "prj_hrl_web", kind: "message", subject: "Area guide copy — timeline", status: "open", createdById: "usr_sana", lastMessageAt: h(-26), lastMessagePreview: "I'll send the first six guides by Thursday.", lastAuthorId: "usr_omar", unread: false },
  { id: "thr_4", organizationId: "org_harbourline", projectId: null, kind: "request", subject: "Invoice copy for November", status: "resolved", createdById: "usr_omar", lastMessageAt: h(-140), lastMessagePreview: "Sent to accounts@ — thanks!", lastAuthorId: "usr_sana", unread: false },
  { id: "thr_5", organizationId: "org_meridian", projectId: "prj_mer_lq", kind: "message", subject: "Routing rules — budget bands", status: "awaiting_client", createdById: "usr_sana", lastMessageAt: h(-22), lastMessagePreview: "We need the final AED bands per tower before we can finish routing.", lastAuthorId: "usr_sana", unread: true },
  { id: "thr_6", organizationId: "org_crestview", projectId: "prj_crv_lg", kind: "request", subject: "Access to Meta Business Manager", status: "awaiting_client", createdById: "usr_james", lastMessageAt: h(-30), lastMessagePreview: "Partner request sent — please accept from Business Settings.", lastAuthorId: "usr_james", unread: false },
];

// Conversation history. The last message of each thread matches its preview above.
type MsgSeed = [threadId: string, authorId: string, hoursAgo: number, body: string];
const msgSeeds: MsgSeed[] = [
  ["thr_1", "usr_layla", 28, "Could we keep the WhatsApp templates warm, but a little more formal for the high-end listings? A few of our agents felt the first draft was too casual."],
  ["thr_1", "usr_james", 1.5, "We've softened the opening line for listings above 5M. Could you confirm before we submit to Meta?"],
  ["thr_2", "usr_layla", 20, "A lot of our buyers read Arabic first. Is this something we can include before launch, or should it be phase two?"],
  ["thr_3", "usr_sana", 50, "Omar, when can we expect the area guide copy? We'd like to start laying out the pages next week."],
  ["thr_3", "usr_omar", 26, "I'll send the first six guides by Thursday."],
  ["thr_4", "usr_omar", 160, "Could you resend the November invoice with our updated company address?"],
  ["thr_4", "usr_sana", 140, "Sent to accounts@ — thanks!"],
  ["thr_5", "usr_sana", 22, "We need the final AED bands per tower before we can finish routing."],
  ["thr_6", "usr_james", 32, "To launch the campaigns we need partner access to your Meta Business Manager."],
  ["thr_6", "usr_priya", 31, "Happy to — what do I need to do on our side?"],
  ["thr_6", "usr_james", 30, "Partner request sent — please accept from Business Settings."],
];
export const messages: Message[] = msgSeeds.map(([threadId, authorId, hoursAgo, body], i) => ({
  id: `msg_${i + 1}`,
  threadId,
  authorId,
  body,
  createdAt: h(-hoursAgo),
}));

// ─── Notifications ──────────────────────────────────────────────────
type NS = [id: string, userId: string, kind: Notification["kind"], title: string, body: string, href: string | null, hoursAgo: number, read: boolean];
const ns: NS[] = [
  ["ntf_1", "usr_layla", "approval_requested", "Approval requested", "Property detail page — staging build", "/workspace/approvals", 5, false],
  ["ntf_2", "usr_layla", "message_received", "James Carter replied", "Template messages — tone for luxury listings", "/workspace/messages/thr_1", 1.5, false],
  ["ntf_3", "usr_layla", "approval_requested", "Approval requested", "WhatsApp template messages (8)", "/workspace/approvals", 8, false],
  ["ntf_4", "usr_layla", "milestone_completed", "Milestone completed", "Website rebuild · Design system & key pages", "/workspace/projects/prj_hrl_web", 72, true],
  ["ntf_5", "usr_layla", "file_uploaded", "New file", "Property page — mobile.png", "/workspace/files", 6, true],
  ["ntf_6", "usr_omar", "message_received", "James Carter replied", "Template messages — tone for luxury listings", "/workspace/messages/thr_1", 1.5, false],
  ["ntf_7", "usr_omar", "deliverable_shared", "Deliverable shared", "Property detail page — staging build", "/workspace/deliverables", 5, true],
  ["ntf_8", "usr_sana", "approval_decided", "Changes requested", "Layla Haddad on Audience & channel strategy", "/admin/approvals", 28, false],
  ["ntf_9", "usr_sana", "message_received", "New request from Layla Haddad", "Add Arabic language toggle to the new site", "/admin/projects", 20, false],
  ["ntf_10", "usr_hamza", "task_assigned", "Assigned to you", "Lead form → CRM webhook with source tagging", "/admin/tasks", 20, false],
  ["ntf_11", "usr_adam", "approval_decided", "Changes requested", "Harbourline · Audience & channel strategy", "/admin/approvals", 28, false],
];
export const notifications: Notification[] = ns.map(([id, userId, kind, title, body, href, ago, read]) => ({
  id, userId, kind, title, body, href, createdAt: h(-ago), readAt: read ? h(-ago + 0.5) : null,
}));

// ─── Activity ───────────────────────────────────────────────────────
type AS = [id: string, projectId: string | null, actorId: string, verb: string, target: string, hoursAgo: number];
const as: AS[] = [
  ["act_1", "prj_hrl_wa", "usr_james", "posted in", "Template messages — tone for luxury listings", 1.5],
  ["act_2", "prj_hrl_web", "usr_hamza", "started", "Build property detail template", 2],
  ["act_3", "prj_mer_lp", "usr_james", "requested approval on", "Residences A landing page design", 4],
  ["act_4", "prj_hrl_web", "usr_sana", "requested approval on", "Property detail page — staging build", 5],
  ["act_5", "prj_hrl_web", "usr_elena", "uploaded", "Property page — mobile.png", 6],
  ["act_6", "prj_hrl_wa", "usr_james", "requested approval on", "WhatsApp template messages (8)", 8],
  ["act_7", "prj_hrl_wa", "usr_hamza", "moved to UAT", "Viewing booking flow", 18],
  ["act_8", "prj_mer_lq", "usr_hamza", "flagged as blocked", "Budget band routing rules", 22],
  ["act_9", "prj_hrl_ads", "usr_layla", "requested changes on", "Audience & channel strategy", 28],
  ["act_10", "prj_crv_lg", "usr_james", "delivered", "Onboarding plan", 46],
  ["act_11", "prj_hrl_ads", "usr_layla", "uploaded", "Off-plan project fact sheet.pdf", 52],
  ["act_12", "prj_hrl_web", "usr_sana", "completed milestone", "Design system & key pages", 72],
  ["act_13", null, "usr_adam", "added client organization", "Crestview Property Consultants", 216],
];
export const activity: ActivityEvent[] = as.map(([id, projectId, actorId, verb, targetLabel, ago]) => ({
  id, projectId, actorId, verb, targetLabel, createdAt: h(-ago),
  organizationId: projectId ? projects.find((p) => p.id === projectId)!.organizationId : null,
}));
