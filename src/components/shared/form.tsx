import { AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Result of a form Server Action. `values` echoes what was submitted so a
 * failed form can be shown again with the person's input intact.
 */
export interface FormState {
  error: string | null;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string | string[]>;
}

export const initialFormState: FormState = { error: null };

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {optional && <span className="text-fg-subtle"> (optional)</span>}
      </Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-fg-muted">{hint}</p>
      )}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
      {message}
    </p>
  );
}

/** Section of a long form: label on the left on wide screens, fields on the right. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-5 border-t border-line-subtle px-5 py-6 first:border-t-0 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8 sm:px-6">
      <div>
        <h2 className="text-[15px] font-medium tracking-[-0.01em] text-fg">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-fg-muted">{description}</p>}
      </div>
      <div className="max-w-xl space-y-5">{children}</div>
    </div>
  );
}

/** Pull a string out of FormState.values for a defaultValue. */
export function valueOf(state: FormState, key: string, fallback = ""): string {
  const v = state.values?.[key];
  return typeof v === "string" ? v : fallback;
}
