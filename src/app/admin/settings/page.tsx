import type { Metadata } from "next";
import { Database, KeyRound, ShieldCheck } from "lucide-react";
import { requireCapability } from "@/lib/auth/session";
import { env, isDemoMode } from "@/lib/env";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/shared/panel";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Settings" };

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 px-4 py-4 md:grid-cols-[240px_1fr] md:gap-6">
      <div>
        <div className="text-[13px] font-medium text-fg">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-fg-muted">{hint}</div>}
      </div>
      <div className="max-w-md">{children}</div>
    </div>
  );
}

export default async function SettingsPage() {
  await requireCapability("admin.settings.manage");
  const supabaseConfigured = !!env.NEXT_PUBLIC_SUPABASE_URL && !!env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  return (
    <>
      <PageHeader title="Platform settings" description="Workspace-wide configuration. Only Super Admins can view this page." />
      <div className="space-y-6">
        <Panel title="General">
          <div className="divide-y divide-line-subtle">
            <Row label="Workspace name" hint="Shown to clients in emails and the browser tab.">
              <Input defaultValue="Lean Workspace" disabled />
            </Row>
            <Row label="Support email" hint="Where client requests are copied.">
              <Input defaultValue="" placeholder="support@your-domain" disabled />
            </Row>
          </div>
        </Panel>

        <Panel title="Environment" description="Read-only diagnostics. Secrets are never displayed.">
          <div className="divide-y divide-line-subtle">
            <Row label="Data source">
              <div className="flex items-center gap-2 text-[13px]">
                <Database className="size-4 text-fg-muted" />
                {isDemoMode ? <Badge tone="warning" dot>Demonstration data</Badge> : <Badge tone="success" dot>Supabase</Badge>}
              </div>
            </Row>
            <Row label="Supabase project">
              <div className="flex items-center gap-2 text-[13px]">
                <KeyRound className="size-4 text-fg-muted" />
                {supabaseConfigured ? <Badge tone="success" dot>Connected</Badge> : <Badge tone="neutral" dot>Not configured</Badge>}
              </div>
            </Row>
            <Row label="Data isolation" hint="Enforced by Postgres Row Level Security on every table.">
              <div className="flex items-center gap-2 text-[13px] text-fg-secondary">
                <ShieldCheck className="size-4 text-success" /> Per-organization RLS policies
              </div>
            </Row>
          </div>
        </Panel>

        <div className="flex justify-end">
          <Button variant="primary" disabled title="Settings persistence ships with the platform_settings table">
            Save changes
          </Button>
        </div>
      </div>
    </>
  );
}
