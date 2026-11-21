import type { ReactNode } from "react";

type SectionHeadingProps = {
  /** The number this section sits at in the issue, e.g. "01". */
  index: string;
  title: string;
  meta?: ReactNode;
};

/**
 * A section opens the way a printed page does: a folio number, a serif title
 * and a rule that runs the full measure.
 */
export function SectionHeading({ index, title, meta }: SectionHeadingProps) {
  return (
    <div className="relative flex items-baseline gap-3 border-b border-foreground/55 pb-2 after:absolute after:inset-x-0 after:-bottom-[3px] after:h-px after:bg-foreground/15">
      <span className="-translate-y-px font-mono text-[10px] tabular-nums text-primary">
        {index}
      </span>
      <h2 className="min-w-0 flex-1 truncate font-display text-[22px] leading-none tracking-[-0.015em]">
        {title}
      </h2>
      {meta ? (
        <span className="eyebrow shrink-0 tabular-nums text-[8.5px] tracking-[0.16em]">{meta}</span>
      ) : null}
    </div>
  );
}
