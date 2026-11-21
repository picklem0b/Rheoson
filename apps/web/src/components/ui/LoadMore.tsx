"use client";

import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";

type Props = {
  total: number;
  /** How many items a collapsed section shows. */
  limit: number;
  expanded: boolean;
  onToggle: () => void;
  noun?: string;
};

/** One "Load N more" line under a long section, never more than one at a time. */
export function LoadMore({ total, limit, expanded, onToggle, noun }: Props) {
  if (total <= limit) {
    return null;
  }

  const remaining = total - limit;
  const label = noun ? `${remaining} more ${noun}` : `${remaining} more`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="eyebrow mt-1 inline-flex items-center justify-center gap-1.5 self-start border-b border-foreground/40 pb-1 text-muted-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      {expanded ? (
        <>
          <IconChevronUp aria-hidden stroke={1.9} className="size-3.5" />
          Show less
        </>
      ) : (
        <>
          <IconChevronDown aria-hidden stroke={1.9} className="size-3.5" />
          Load {label}
        </>
      )}
    </button>
  );
}
