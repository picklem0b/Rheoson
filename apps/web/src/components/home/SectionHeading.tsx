import type { ReactNode } from "react";

type SectionHeadingProps = {
  title: string;
  meta?: ReactNode;
};

/**
 * A section opens with a rule, a serif title and the count on the right. No
 * folio number: the order is already the order.
 */
export function SectionHeading({ title, meta }: SectionHeadingProps) {
  return (
    <div className="relative flex items-baseline gap-3 border-b border-foreground/55 pb-2 after:absolute after:inset-x-0 after:-bottom-[3px] after:h-px after:bg-foreground/15">
      <h2 className="min-w-0 flex-1 truncate font-display text-[22px] leading-none tracking-[-0.015em]">
        {title}
      </h2>
      {meta ? (
        <span className="eyebrow shrink-0 tabular-nums text-[8.5px] tracking-[0.16em]">{meta}</span>
      ) : null}
    </div>
  );
}
