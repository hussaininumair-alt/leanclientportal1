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
    <section className={cn("overflow-hidden rounded-2xl border border-line bg-surface", className)}>
      {(title || action) && (
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line-subtle px-5 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-medium tracking-[-0.01em] text-fg">{title}</h2>}
            {description && <p className="text-xs text-fg-muted">{description}</p>}
          </div>
          {action && typeof action === "object" && "href" in action ? (
            <Link href={action.href} className="group flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-xs font-medium text-fg-secondary transition-colors hover:border-fg hover:text-fg">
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
