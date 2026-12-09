import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bordered white section — the primary content container. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: { label: string; href: string } | React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-line bg-surface shadow-xs", className)}>
      {(title || action) && (
        <header className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-fg">{title}</h2>}
            {description && <p className="text-xs text-fg-muted">{description}</p>}
          </div>
          {action && typeof action === "object" && "href" in action ? (
            <Link href={action.href} className="group flex shrink-0 items-center gap-1 text-xs font-medium text-fg-muted hover:text-fg">
              {action.label}
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : (
            action
          )}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Divided list rows inside a Panel. */
export function PanelList({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-line-subtle", className)}>{children}</ul>;
}
