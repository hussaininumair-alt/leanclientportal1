import { CalendarDays } from "lucide-react";
import { formatDue } from "@/lib/format";
import { cn } from "@/lib/utils";

export function DueDate({ date, className, icon = false }: { date: string | null; className?: string; icon?: boolean }) {
  const due = formatDue(date);
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-1 whitespace-nowrap text-xs",
        due.tone === "overdue" ? "font-medium text-danger" : due.tone === "soon" ? "text-warning" : "text-fg-muted",
        className,
      )}
    >
      {icon && <CalendarDays className="size-3.5" />}
      {due.label}
    </span>
  );
}
