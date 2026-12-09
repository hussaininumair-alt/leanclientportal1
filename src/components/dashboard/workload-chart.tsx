import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export interface WorkloadRow {
  id: string;
  name: string;
  open: number;
}

const MAX_DOTS = 7;

/**
 * Open tasks per person as stacked dots: one dot per task, capped, with the
 * total on the top dot. The busiest person's top dot is the orange accent.
 */
export function WorkloadChart({ rows }: { rows: WorkloadRow[] }) {
  const busiest = Math.max(...rows.map((r) => r.open));
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <ul className="flex min-w-max items-end justify-between gap-3 px-1 pt-2" aria-label="Open tasks per person">
        {rows.map((r) => {
          const dots = Math.min(r.open, MAX_DOTS);
          const top = r.open > 0 && r.open === busiest;
          return (
            <li key={r.id} className="flex w-14 flex-col items-center" aria-label={`${r.name}: ${r.open} open ${r.open === 1 ? "task" : "tasks"}`}>
              <div className="flex h-[212px] flex-col-reverse items-center gap-1" aria-hidden>
                {r.open === 0 ? (
                  <span className="size-7 rounded-full border border-dashed border-line-strong" />
                ) : (
                  Array.from({ length: dots }, (_, i) => {
                    const isTop = i === dots - 1;
                    return (
                      <span
                        key={i}
                        className={cn(
                          "tabular flex size-7 items-center justify-center rounded-full border text-2xs font-medium",
                          isTop
                            ? top
                              ? "border-accent bg-accent text-white"
                              : "border-ink bg-ink text-paper"
                            : "border-line-strong bg-transparent",
                        )}
                      >
                        {isTop ? r.open : null}
                      </span>
                    );
                  })
                )}
              </div>
              <Avatar name={r.name} size="sm" className="mt-3" />
              <span className="mt-1.5 w-full truncate text-center text-xs text-fg-muted">{r.name.split(" ")[0]}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
