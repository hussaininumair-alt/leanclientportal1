"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, FormSection, valueOf } from "@/components/shared/form";
import { SaveBar, Switch } from "@/components/settings/save-bar";
import { savePlatformSettings, type SettingsState } from "@/lib/actions/settings";
import type { PlatformSettings } from "@/types/domain";

export function PlatformSettingsForm({ settings, staff }: { settings: PlatformSettings; staff: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(savePlatformSettings, { error: null });
  const fe = state.fieldErrors ?? {};
  // After a save, show what was submitted; React resets uncontrolled fields to these defaults.
  const uploads = state.values ? state.values.clientUploadsEnabled === "on" : settings.clientUploadsEnabled;

  return (
    <form key={state.savedAt ?? "initial"} action={action} noValidate className="overflow-hidden rounded-2xl border border-line bg-surface">
      <FormSection title="Workspace" description="How the portal presents itself to clients and your team.">
        <Field label="Workspace name" htmlFor="workspaceName" error={fe.workspaceName} hint="Shown in the sidebar for everyone.">
          <Input
            id="workspaceName"
            name="workspaceName"
            required
            maxLength={60}
            defaultValue={valueOf(state, "workspaceName", settings.workspaceName)}
            aria-invalid={!!fe.workspaceName}
          />
        </Field>
        <Field
          label="Support email"
          htmlFor="supportEmail"
          optional
          error={fe.supportEmail}
          hint="Clients see a “Contact support” link to this address."
        >
          <Input
            id="supportEmail"
            name="supportEmail"
            type="email"
            maxLength={254}
            placeholder="support@your-domain.com"
            defaultValue={valueOf(state, "supportEmail", settings.supportEmail ?? "")}
            aria-invalid={!!fe.supportEmail}
          />
        </Field>
      </FormSection>

      <FormSection title="Clients" description="Defaults and permissions that apply to every client.">
        <Field
          label="Default account manager"
          htmlFor="defaultAccountManagerId"
          optional
          error={fe.defaultAccountManagerId}
          hint="Preselected when you add a client. Account managers are notified when that client writes."
        >
          <Select
            id="defaultAccountManagerId"
            name="defaultAccountManagerId"
            defaultValue={valueOf(state, "defaultAccountManagerId", settings.defaultAccountManagerId ?? "")}
          >
            <option value="">Whoever adds the client</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-start justify-between gap-6">
          <div>
            <label htmlFor="clientUploadsEnabled" className="text-[13px] font-medium text-fg">
              Clients can upload files
            </label>
            <p id="clientUploadsEnabled-hint" className="mt-0.5 text-xs text-fg-muted">
              When off, only your team can add files. Clients can still view and download what you share.
            </p>
          </div>
          <Switch
            key={String(uploads)}
            id="clientUploadsEnabled"
            name="clientUploadsEnabled"
            defaultChecked={uploads}
            describedBy="clientUploadsEnabled-hint"
          />
        </div>
      </FormSection>

      <SaveBar label="Save settings" pending={pending} error={state.error} savedAt={state.savedAt} />
    </form>
  );
}
