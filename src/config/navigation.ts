import {
  Activity,
  Bell,
  Building2,
  CalendarRange,
  CircleCheckBig,
  FolderClosed,
  FolderKanban,
  House,
  ListChecks,
  MessagesSquare,
  Milestone,
  PackageCheck,
  Settings,
  UserRoundCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Capability } from "@/lib/auth/permissions";

export type NavCountKey = "approvals" | "messages" | "notifications" | "tasks";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  capability: Capability;
  count?: NavCountKey;
  /** match only the exact path (used for area roots) */
  exact?: boolean;
}

export interface NavSection {
  label?: string;
  items: NavItem[];
}

export type Area = "workspace" | "admin";

export const NAVIGATION: Record<Area, NavSection[]> = {
  workspace: [
    {
      items: [
        { label: "Overview", href: "/workspace", icon: House, capability: "workspace.view", exact: true },
        { label: "Projects", href: "/workspace/projects", icon: FolderKanban, capability: "workspace.view" },
        { label: "Timeline", href: "/workspace/timeline", icon: CalendarRange, capability: "workspace.view" },
        { label: "Tasks & milestones", href: "/workspace/tasks", icon: ListChecks, capability: "workspace.view" },
      ],
    },
    {
      label: "Review",
      items: [
        { label: "Deliverables", href: "/workspace/deliverables", icon: PackageCheck, capability: "workspace.view" },
        { label: "Approvals", href: "/workspace/approvals", icon: CircleCheckBig, capability: "workspace.view", count: "approvals" },
        { label: "Files", href: "/workspace/files", icon: FolderClosed, capability: "workspace.view" },
      ],
    },
    {
      label: "Communication",
      items: [
        { label: "Messages & requests", href: "/workspace/messages", icon: MessagesSquare, capability: "workspace.message", count: "messages" },
        { label: "Notifications", href: "/workspace/notifications", icon: Bell, capability: "workspace.view", count: "notifications" },
      ],
    },
  ],
  admin: [
    {
      items: [{ label: "Overview", href: "/admin", icon: House, capability: "admin.view", exact: true }],
    },
    {
      label: "Delivery",
      items: [
        { label: "Projects", href: "/admin/projects", icon: FolderKanban, capability: "admin.view" },
        { label: "Tasks", href: "/admin/tasks", icon: ListChecks, capability: "admin.tasks.view", count: "tasks" },
        { label: "Milestones", href: "/admin/milestones", icon: Milestone, capability: "admin.view" },
        { label: "Deliverables", href: "/admin/deliverables", icon: PackageCheck, capability: "admin.deliverables.manage" },
        { label: "Approvals", href: "/admin/approvals", icon: CircleCheckBig, capability: "admin.view", count: "approvals" },
        { label: "Messages", href: "/admin/messages", icon: MessagesSquare, capability: "admin.view", count: "messages" },
      ],
    },
    {
      label: "Accounts",
      items: [
        { label: "Clients", href: "/admin/clients", icon: Building2, capability: "admin.clients.view" },
        { label: "Users", href: "/admin/users", icon: UserRoundCog, capability: "admin.users.manage" },
      ],
    },
    {
      label: "Lean System",
      items: [
        { label: "Team", href: "/admin/team", icon: UsersRound, capability: "admin.team.view" },
        { label: "Activity log", href: "/admin/activity", icon: Activity, capability: "admin.activity.view" },
        { label: "Settings", href: "/admin/settings", icon: Settings, capability: "admin.settings.manage" },
      ],
    },
  ],
};

export function isActivePath(pathname: string, item: Pick<NavItem, "href" | "exact">): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
