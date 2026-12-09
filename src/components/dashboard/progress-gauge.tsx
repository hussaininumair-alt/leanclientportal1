/**
 * Half-circle gauge for overall progress. Tick marks on a paper-2 track, the
 * filled share in ink, and one orange marker at the current value (the
 * screen's accent moment).
 */
export function ProgressGauge({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const W = 240;
  const cx = W / 2;
  const cy = 120;
  const ticks = 36;
  const inner = 84;
  const outer = 108;
  const point = (angle: number, radius: number) => [cx + radius * Math.cos(angle), cy - radius * Math.sin(angle)] as const;
  const filledUntil = Math.round((v / 100) * ticks);
  const marker = point(Math.PI - (v / 100) * Math.PI, (inner + outer) / 2);

  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <svg viewBox={`0 0 ${W} ${cy + 6}`} className="w-full" aria-hidden>
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const a = Math.PI - (i / ticks) * Math.PI;
          const [x1, y1] = point(a, inner);
          const [x2, y2] = point(a, outer);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeWidth={2}
              strokeLinecap="round"
              className={i <= filledUntil && v > 0 ? "stroke-ink" : "stroke-line"}
            />
          );
        })}
        {v > 0 && <circle cx={marker[0]} cy={marker[1]} r={7} className="fill-accent stroke-surface" strokeWidth={3} />}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="tabular text-[34px] font-medium leading-none tracking-[-0.03em] text-fg">{v}%</div>
        <div className="mt-1.5 text-xs text-fg-muted">{label}</div>
      </div>
      <div className="tabular mt-1 flex justify-between px-1 text-2xs text-fg-subtle" aria-hidden>
        <span>0</span>
        <span>100</span>
      </div>
    </div>
  );
}
