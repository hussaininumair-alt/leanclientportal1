import type { Metadata } from "next";
import { Database, KeyRound, ShieldCheck } from "lucide-react";
import { requireCapability } from "@/lib/auth/session";
import { isInternalRole } from "@/lib/auth/permissions";
import { env, isDemoMode } from "@/lib/env";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Badge } from "@/components/ui/badge";
import { PlatformSettingsForm } from "@/components/settings/platform-settings-form";

export const metadata: Metadata = { title: "Settings" };

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 px-5 py-4 md:grid-cols-[220px_1fr] md:gap-8 sm:px-6">
      <div>
        <div className="text-[13px] font-medium text-fg">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-fg-muted">{hint}</div>}
      </div>
      <div className="flex items-center gap-2 text-[13px]">{children}</div>
    </div>
  );
}

export default async function SettingsPage() {
  const { repo } = await requireCapability("admin.settings.manage");
  const [settings, people] = await Promise.all([repo.getPlatformSettings(), repo.listUsers({ internal: true })]);
  const staff = people
    .filter((p) => isInternalRole(p.role) && p.status === "active")
    .map((p) => ({ id: p.id, name: p.fullName }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const supabaseConfigured = !!env.NEXT_PUBLIC_SUPABASE_URL && !!env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Platform settings" description="Workspace-wide configuration. Only Super Admins can see or change this page." />
      <PlatformSettingsForm settings={settings} staff={staff} />

      <Panel title="Environment" description="Read-only diagnostics. Secrets are never displayed.">
        <div className="divide-y divide-line-subtle">
          <Row label="Data source">
            <Database className="size-4 text-fg-muted" />
            {isDemoMode ? <Badge tone="warning">Demonstration data</Badge> : <Badge tone="success">Supabase</Badge>}
          </Row>
          <Row label="Supabase project">
            <KeyRound className="size-4 text-fg-muted" />
            {supabaseConfigured ? <Badge tone="success">Connected</Badge> : <Badge tone="neutral">Not configured</Badge>}
          </Row>
          <Row label="Data isolation" hint="Enforced by the database on every table and file.">
            <ShieldCheck className="size-4 text-success" />
            <span className="text-fg-secondary">Each client sees only their own organization</span>
          </Row>
        </div>
      </Panel>
    </div>
  );
}
