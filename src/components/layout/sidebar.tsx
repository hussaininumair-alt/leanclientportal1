"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAVIGATION, isActivePath, type Area, type NavCountKey } from "@/config/navigation";
import { can } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import { Wordmark } from "@/components/layout/logo";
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
  /** Workspace name from platform settings. */
  productName: string;
  /** Shown to clients as "Contact support" in the user menu. */
  supportEmail?: string | null;
  onNavigate?: () => void;
}

export function Sidebar({ area, user, context, counts, productName, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const sections = NAVIGATION[area]
    .map((s) => ({ ...s, items: s.items.filter((i) => can(user.role, i.capability)) }))
    .filter((s) => s.items.length > 0);
  const home = area === "workspace" ? "/workspace" : "/admin";

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-fg">
      {/* Identity */}
      <div className="px-6 pb-6 pt-7">
        <Link href={home} onClick={onNavigate} className="inline-block text-paper" aria-label={`${context.title}, home`}>
          <Wordmark />
        </Link>
        <div className="mt-5 min-w-0 leading-tight">
          <div className="truncate text-[13px] font-medium text-paper">{context.title}</div>
          <div className="truncate text-xs text-sidebar-fg-muted">{context.subtitle}</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-4" aria-label="Main">
        {sections.map((section, i) => (
          <div key={section.label ?? i} className={cn(i > 0 && "mt-6")}>
            {section.label && <div className="mb-1.5 px-3 text-xs text-sidebar-fg-muted">{section.label}</div>}
            <ul className="space-y-0.5">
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
                        "group flex h-10 items-center gap-3 rounded-full px-3.5 text-[14px] transition-colors duration-300",
                        active
                          ? "bg-sidebar-active font-medium text-sidebar-fg-active"
                          : "text-sidebar-fg hover:bg-sidebar-hover hover:text-paper",
                      )}
                    >
                      <Icon
                        className={cn("size-[18px] shrink-0", active ? "text-accent" : "text-sidebar-fg-muted group-hover:text-sidebar-fg")}
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{item.label}</span>
                      {!!count && (
                        <span
                          className={cn(
                            "tabular ml-auto min-w-5 rounded-full px-1.5 text-center text-2xs font-medium leading-5",
                            active ? "bg-ink text-paper" : "bg-paper/10 text-paper",
                          )}
                        >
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

      <div className="truncate border-t border-sidebar-border px-6 py-4 text-xs text-sidebar-fg-muted">{productName}</div>
    </div>
  );
}
