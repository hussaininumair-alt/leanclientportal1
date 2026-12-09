import { cn } from "@/lib/utils";

/*
 * Lean System logo, drawn from the brand kit's SVGs (logos/svg). The shapes
 * fill with currentColor: ink on paper, paper on ink. Never recolour it in
 * the accent, and never set "LEAN" in a font as a substitute.
 */

/** The LEAN wordmark. Size it by height; the width follows. */
export function Wordmark({ className, title = "Lean System" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 187 1043 244" role="img" aria-label={title} className={cn("h-[17px] w-auto shrink-0 fill-current", className)}>
      <path d="M8 187h78v175h121v68H8z" />
      <path d="M249 187h204v58H328v35h110v56H328v36h129v58H249z" />
      <path d="M593 187h63l105 243h-83l-54-126-54 126h-83z" />
      <path d="M795 187h66l94 113V187h80v243h-67l-94-112v112h-79z" />
    </svg>
  );
}

/** The L mark on its own, for very small spaces only. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 187 215 244" aria-hidden className={cn("h-5 w-auto shrink-0 fill-current", className)}>
      <path d="M8 187h78v175h121v68H8z" />
    </svg>
  );
}
