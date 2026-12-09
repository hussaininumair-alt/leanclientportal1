"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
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

/** Signed-in person, top right: avatar, name and role, with sign-out. */
export function UserMenu({ user }: { user: ShellUser }) {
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
        <DropdownMenuItem disabled>
          <UserRound /> Profile and preferences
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
  );
}
