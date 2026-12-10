"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Two-step delete inside an existing form: the first press asks, the second
 * submits the form to `action` (so it carries the form's hidden id fields).
 */
export function DeleteButton({ action, label, confirmLabel }: { action: (form: FormData) => Promise<void>; label: string; confirmLabel: string }) {
  const [armed, setArmed] = React.useState(false);
  const { pending } = useFormStatus();

  React.useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  if (!armed) {
    return (
      <Button key="ask" type="button" variant="ghost" size="sm" className="text-danger hover:text-danger" onClick={() => setArmed(true)}>
        <Trash2 /> {label}
      </Button>
    );
  }
  return (
    <Button key="confirm" type="submit" variant="danger" size="sm" formAction={action} formNoValidate disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} {confirmLabel}
    </Button>
  );
}
