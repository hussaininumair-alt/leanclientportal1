"use client";

import * as React from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/shared/form";

/** Footer for a settings form: error, a brief "Saved" confirmation, and the submit button. */
export function SaveBar({ label, pending, error, savedAt }: { label: string; pending: boolean; error: string | null; savedAt?: number }) {
  // "Saved" shows for a few seconds after each successful save.
  const [dismissed, setDismissed] = React.useState<number | undefined>();
  React.useEffect(() => {
    if (!savedAt) return;
    const t = setTimeout(() => setDismissed(savedAt), 4000);
    return () => clearTimeout(t);
  }, [savedAt]);
  const showSaved = !!savedAt && dismissed !== savedAt;

  return (
    <div className="flex flex-col-reverse gap-3 border-t border-line-subtle bg-surface-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="min-h-5">
        <FormError message={error} />
        {showSaved && !error && (
          <p role="status" className="flex items-center gap-1.5 text-[13px] text-success">
            <Check className="size-3.5" /> Saved
          </p>
        )}
      </div>
      <Button type="submit" variant="primary" disabled={pending} className="self-end">
        {pending && <Loader2 className="animate-spin" />}
        {label}
      </Button>
    </div>
  );
}

/** Accessible on/off switch backed by a checkbox, so it submits with the form. */
export function Switch({ id, name, defaultChecked, describedBy }: { id: string; name: string; defaultChecked: boolean; describedBy?: string }) {
  return (
    <span className="relative inline-flex h-6 w-11 shrink-0">
      <input
        id={id}
        name={name}
        type="checkbox"
        role="switch"
        defaultChecked={defaultChecked}
        aria-describedby={describedBy}
        className="peer absolute inset-0 z-10 cursor-pointer appearance-none rounded-full opacity-0"
      />
      <span
        aria-hidden
        className="pointer-events-none h-6 w-11 rounded-full bg-line-strong transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
      />
    </span>
  );
}
