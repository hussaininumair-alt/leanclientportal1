import type { Metadata } from "next";
import { requireArea } from "@/lib/auth/session";
import { AccountView } from "@/components/settings/account-view";

export const metadata: Metadata = { title: "Account settings" };

export default async function AdminAccountPage() {
  return <AccountView session={await requireArea("admin")} />;
}
