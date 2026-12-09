import { AlertTriangle, type LucideIcon, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 text-center", compact ? "py-8" : "py-16", className)}>
      <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-line bg-surface-subtle text-fg-muted">
        <Icon className="size-4" strokeWidth={1.75} />
      </div>
      <p className="text-sm font-medium text-fg">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] text-fg-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this view. Try again, and contact your project manager if it keeps happening.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-6 py-16 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-danger-soft text-danger">
        <AlertTriangle className="size-4" />
      </div>
      <p className="text-[13px] font-medium text-fg">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-fg-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
  icon: Icon,
}: {
  tone?: "info" | "success" | "warning";
  children: React.ReactNode;
  icon?: LucideIcon;
}) {
  const styles = {
    info: "border-line bg-surface text-fg-secondary",
    success: "border-success/20 bg-success-soft text-success",
    warning: "border-warning/20 bg-warning-soft text-warning",
  }[tone];
  return (
    <div className={cn("flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[13px]", styles)}>
      {Icon && <Icon className="mt-px size-3.5 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}
