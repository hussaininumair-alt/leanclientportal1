"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu } from "lucide-react";
import { NAVIGATION, isActivePath } from "@/config/navigation";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Sidebar, type SidebarProps } from "@/components/layout/sidebar";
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
  const notificationsHref = sidebar.area === "workspace" ? "/workspace/notifications" : "/admin/activity";
  const unread = sidebar.counts.notifications ?? 0;

  return (
    <div className="min-h-dvh lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">
        <Sidebar {...sidebar} />
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface/80 lg:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ml-1.5 lg:hidden" aria-label="Open navigation">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="border-r border-sidebar-border">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar {...sidebar} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="hidden text-fg-muted sm:inline">{sidebar.context.title}</span>
            <span className="hidden text-fg-subtle sm:inline">/</span>
            <span className="truncate font-medium text-fg">{section?.label ?? ""}</span>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}>
              <Link href={notificationsHref} className="relative">
                <Bell />
                {unread > 0 && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent ring-2 ring-surface" />}
              </Link>
            </Button>
          </div>
        </header>

        {banner}

        <main className={cn("mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8")}>{children}</main>
      </div>
    </div>
  );
}
