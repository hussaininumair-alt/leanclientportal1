import { cn } from "@/lib/utils";

/** Small circular progress (0–100) for table rows. Ink on a paper-2 track. */
export function ProgressRing({
  value,
  size = 34,
  tone = "default",
  className,
}: {
  value: number;
  size?: number;
  tone?: "default" | "success" | "warning" | "danger";
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const colour = { default: "stroke-ink", success: "stroke-success", warning: "stroke-warning", danger: "stroke-danger" }[tone];
  return (
    <span
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${v}% complete`}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-paper-2" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className={colour}
        />
      </svg>
      <span className="tabular absolute text-[9px] font-medium text-fg">{v}%</span>
    </span>
  );
}
