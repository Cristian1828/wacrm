import { cn } from "@/lib/utils";

/**
 * The signature of the departure-board look: a short label (a wait time)
 * set one character per black flap plate. `lit` turns the characters amber
 * for conversations that are waiting on the agent; resting plates stay
 * white-on-black but dimmed. The visible plates are decorative, the
 * accessible name is the `title`, which callers pass as full words.
 */
export function FlapPlates({
  label,
  title,
  lit = false,
  className,
}: {
  label: string;
  title: string;
  lit?: boolean;
  className?: string;
}) {
  if (!label) return null;
  return (
    <span
      role="img"
      aria-label={title}
      title={title}
      className={cn("inline-flex shrink-0 items-center gap-[2px]", className)}
    >
      {Array.from(label).map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "tabular relative flex h-6 min-w-[17px] items-center justify-center rounded-[3px] border px-[3px] font-display text-[15px] font-semibold leading-none",
            // Lit plate (waiting): black flap, amber digit. At rest (answered):
            // an outlined flap with a muted digit, so what is done goes quiet.
            lit
              ? "border-plate-edge bg-plate text-lamp after:bg-black/60"
              : "border-border bg-transparent text-muted-foreground after:bg-transparent",
            // the hinge line of a split-flap
            "after:pointer-events-none after:absolute after:inset-x-0 after:top-1/2 after:h-px",
          )}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}
