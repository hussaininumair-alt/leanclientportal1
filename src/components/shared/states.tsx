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
      <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-line bg-surface-subtle text-fg-muted">
        <Icon className="size-4" strokeWidth={1.75} />
      </div>
      <p className="text-[13px] font-medium text-fg">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-fg-muted">{description}</p>}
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
    <div role="alert" className="flex flex-col items-center justify-center rounded-lg border border-line bg-surface px-6 py-16 text-center">
      <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-danger-soft text-danger">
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
    info: "border-[#d6defa] bg-info-soft text-[#24409f]",
    success: "border-[#c5e6d6] bg-success-soft text-success",
    warning: "border-[#f1dfc2] bg-warning-soft text-warning",
  }[tone];
  return (
    <div className={cn("flex items-start gap-2 rounded-md border px-3 py-2 text-xs", styles)}>
      {Icon && <Icon className="mt-px size-3.5 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}
