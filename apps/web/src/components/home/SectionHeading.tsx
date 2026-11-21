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
    <div className="flex items-baseline gap-3 border-b border-foreground/55 pb-1.5">
      <span className="font-mono text-[10px] tabular-nums text-primary">{index}</span>
      <h2 className="min-w-0 flex-1 truncate font-display text-[21px] leading-none tracking-[-0.01em]">
        {title}
      </h2>
      {meta ? <span className="eyebrow shrink-0 tabular-nums">{meta}</span> : null}
    </div>
  );
}
