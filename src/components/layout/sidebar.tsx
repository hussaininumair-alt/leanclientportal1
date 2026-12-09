"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsUpDown, LogOut, UserRound } from "lucide-react";
import { NAVIGATION, isActivePath, type Area, type NavCountKey } from "@/config/navigation";
import { can, ROLE_LABELS } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogoMark } from "@/components/layout/logo";
import { signOut } from "@/app/login/actions";
import type { Role } from "@/types/domain";

export interface ShellUser {
  name: string;
  email: string;
  role: Role;
}

export interface SidebarProps {
  area: Area;
  user: ShellUser;
  /** Workspace context shown under the logo (client org name or "Administration"). */
  context: { title: string; subtitle: string };
  counts: Partial<Record<NavCountKey, number>>;
  onNavigate?: () => void;
}

export function Sidebar({ area, user, context, counts, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const sections = NAVIGATION[area]
    .map((s) => ({ ...s, items: s.items.filter((i) => can(user.role, i.capability)) }))
    .filter((s) => s.items.length > 0);

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-fg">
      {/* Identity */}
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
        <LogoMark />
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13px] font-semibold text-white">{context.title}</div>
          <div className="truncate text-2xs text-sidebar-fg-muted">{context.subtitle}</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-2.5 py-3" aria-label="Main">
        {sections.map((section, i) => (
          <div key={section.label ?? i} className={cn(i > 0 && "mt-5")}>
            {section.label && (
              <div className="mb-1 px-2 text-2xs font-medium uppercase tracking-wider text-sidebar-fg-muted/80">
                {section.label}
              </div>
            )}
            <ul className="space-y-px">
              {section.items.map((item) => {
                const active = isActivePath(pathname, item);
                const count = item.count ? counts[item.count] : undefined;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                        active
                          ? "bg-sidebar-active font-medium text-sidebar-fg-active"
                          : "text-sidebar-fg hover:bg-sidebar-hover hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn("size-4 shrink-0", active ? "text-white" : "text-sidebar-fg-muted group-hover:text-sidebar-fg")}
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{item.label}</span>
                      {!!count && (
                        <span className="tabular ml-auto rounded bg-white/10 px-1.5 text-2xs font-medium text-white">
                          {count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-sidebar-border p-2.5">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-md p-1.5 text-left outline-none hover:bg-sidebar-hover focus-visible:outline-2 focus-visible:outline-ring">
            <Avatar name={user.name} size="md" className="size-7" />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[13px] font-medium text-white">{user.name}</div>
              <div className="truncate text-2xs text-sidebar-fg-muted">{ROLE_LABELS[user.role]}</div>
            </div>
            <ChevronsUpDown className="size-3.5 text-sidebar-fg-muted" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuLabel>
              <div className="font-medium text-fg">{user.name}</div>
              <div className="truncate">{user.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              <UserRound /> Profile & preferences
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action={signOut}>
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full">
                  <LogOut /> Sign out
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
