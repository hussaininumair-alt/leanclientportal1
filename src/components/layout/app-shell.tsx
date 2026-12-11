"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu } from "lucide-react";
import { NAVIGATION, isActivePath } from "@/config/navigation";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar, type SidebarProps } from "@/components/layout/sidebar";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

export function AppShell({
  banner,
  children,
  ...sidebar
}: Omit<SidebarProps, "onNavigate"> & { banner?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();
  const section = NAVIGATION[sidebar.area]
    .flatMap((s) => s.items)
    .filter((i) => isActivePath(pathname, i))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const notificationsHref = sidebar.area === "workspace" ? "/workspace/notifications" : "/admin/notifications";
  const unread = sidebar.counts.notifications ?? 0;

  return (
    <div className="min-h-dvh lg:pl-[248px]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block">
        <Sidebar {...sidebar} />
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center gap-3 border-b border-line bg-background/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="-ml-1 flex size-10 items-center justify-center rounded-full border border-line bg-surface text-fg lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="size-4" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[264px] border-r border-sidebar-border">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar {...sidebar} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="min-w-0 leading-tight">
            <div className="truncate text-[15px] font-medium tracking-[-0.01em] text-fg">{sidebar.context.title}</div>
            <div className="truncate text-xs text-fg-muted">
              {sidebar.context.subtitle}
              {section ? <span className="hidden sm:inline"> · {section.label}</span> : null}
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            <Link
              href={notificationsHref}
              aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
              className="relative flex size-10 items-center justify-center rounded-full border border-line bg-surface text-fg-secondary transition-colors hover:border-line-strong hover:text-fg"
            >
              <Bell className="size-4" strokeWidth={1.75} />
              {unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent ring-2 ring-surface" />}
            </Link>
            <UserMenu user={sidebar.user} area={sidebar.area} supportEmail={sidebar.area === "workspace" ? sidebar.supportEmail : null} />
          </div>
        </header>

        {banner}

        <main className={cn("mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8")}>{children}</main>
      </div>
    </div>
  );
}
