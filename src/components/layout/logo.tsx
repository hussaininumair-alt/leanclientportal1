import { cn } from "@/lib/utils";

/** Lean System mark. `onDark` for the navy sidebar, otherwise inverted for white surfaces. */
export function LogoMark({ className, onDark = true }: { className?: string; onDark?: boolean }) {
  const tile = onDark ? "#ffffff" : "#0b1628";
  const stroke = onDark ? "#0b1628" : "#ffffff";
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6 shrink-0", className)}>
      <rect width="24" height="24" rx="5" fill={tile} />
      <path d="M8 6.5v11h8" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="square" />
      <path d="M12.5 6.5H16" fill="none" stroke="#2f54d4" strokeWidth="2.6" strokeLinecap="square" />
    </svg>
  );
}
