import { cn, initials } from "@/lib/utils";

/** Deterministic, muted avatar colours. */
const PALETTE = [
  "bg-[#e0e7ff] text-[#3730a3]",
  "bg-[#dcfce7] text-[#166534]",
  "bg-[#fef3c7] text-[#92400e]",
  "bg-[#fce7f3] text-[#9d174d]",
  "bg-[#e0f2fe] text-[#075985]",
  "bg-[#ede9fe] text-[#5b21b6]",
  "bg-[#f1f5f9] text-[#334155]",
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const SIZES = {
  xs: "size-5 text-[9px]",
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-10 text-sm",
} as const;

export function Avatar({
  name,
  src,
  size = "sm",
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const base = cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold", SIZES[size], className);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} className={cn(base, "object-cover")} />;
  }
  return (
    <span className={cn(base, PALETTE[hash(name) % PALETTE.length])} aria-label={name} title={name}>
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 3, size = "sm" }: { names: string[]; max?: number; size?: keyof typeof SIZES }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex items-center -space-x-1">
      {shown.map((n) => (
        <Avatar key={n} name={n} size={size} className="ring-2 ring-surface" />
      ))}
      {rest > 0 && (
        <span className={cn("inline-flex items-center justify-center rounded-full bg-surface-muted font-medium text-fg-muted ring-2 ring-surface", SIZES[size])}>
          +{rest}
        </span>
      )}
    </div>
  );
}
