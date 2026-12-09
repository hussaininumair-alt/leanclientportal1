import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import type { UserProfile } from "@/types/domain";

/** Always visible in demo mode so demonstration data is never mistaken for live data. */
export function DemoBanner({ user }: { user: UserProfile }) {
  return (
    <div className="flex items-center gap-2 border-b border-warning/20 bg-warning-soft px-4 py-1.5 text-xs text-warning lg:px-8">
      <FlaskConical className="size-3.5 shrink-0" />
      <span className="truncate">
        <span className="font-medium">Demonstration data.</span> Viewing as {user.fullName} · {ROLE_LABELS[user.role]}
      </span>
      <Link href="/login" className="ml-auto shrink-0 font-medium underline-offset-2 hover:underline">
        Switch persona
      </Link>
    </div>
  );
}
