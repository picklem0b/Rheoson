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
      className="mt-0.5 inline-flex items-center justify-center gap-1 self-center rounded-full px-3 py-1.5 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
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
