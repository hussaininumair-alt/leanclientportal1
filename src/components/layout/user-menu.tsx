"use client";

import Link from "next/link";
import { ChevronDown, LifeBuoy, LogOut, Settings2, UserRound } from "lucide-react";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/app/login/actions";
import type { ShellUser } from "@/components/layout/sidebar";
import type { Area } from "@/config/navigation";

/** Signed-in person, top right: avatar, name and role, account links and sign-out. */
export function UserMenu({ user, area, supportEmail }: { user: ShellUser; area: Area; supportEmail?: string | null }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 text-left outline-none transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:pr-3.5">
        <Avatar name={user.name} size="md" />
        <span className="hidden min-w-0 leading-tight sm:block">
          <span className="block max-w-40 truncate text-[13px] font-medium text-fg">{user.name}</span>
          <span className="block max-w-40 truncate text-2xs text-fg-muted">{ROLE_LABELS[user.role]}</span>
        </span>
        <ChevronDown className="size-3.5 text-fg-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <div className="font-medium text-fg">{user.name}</div>
          <div className="truncate">{user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/${area}/account`}>
            <UserRound /> Account settings
          </Link>
        </DropdownMenuItem>
        {area === "admin" && user.role === "super_admin" && (
          <DropdownMenuItem asChild>
            <Link href="/admin/settings">
              <Settings2 /> Platform settings
            </Link>
          </DropdownMenuItem>
        )}
        {supportEmail && (
          <DropdownMenuItem asChild>
            <a href={`mailto:${supportEmail}`}>
              <LifeBuoy /> Contact support
            </a>
          </DropdownMenuItem>
        )}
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
  );
}
