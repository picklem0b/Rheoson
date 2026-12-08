"use client";

import { IconChevronDown } from "@tabler/icons-react";

import type { TablerIcon } from "@/lib/icons";

/**
 * The one folded row used inside the player sheets: a summary that names the
 * group, says what it holds, and drops open to the rows themselves. Details and
 * Controls are the same control, so they are built here rather than twice.
 */
export function Disclosure({
  icon: Icon,
  label,
  value,
  active = false,
  className = "",
  children,
}: {
  icon: TablerIcon;
  label: string;
  /** Shown before the chevron: the current state of the group. */
  value?: string;
  /** Lights the row when the group is not at its default. */
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <details className={`group rounded-2xl border border-border/50 pane ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-3 py-2.5 text-[13px] font-medium outline-none transition-colors hover:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden">
        <Icon
          aria-hidden
          stroke={1.8}
          className={`size-[18px] shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`}
        />
        <span className={`flex-1 ${active ? "text-primary" : ""}`}>{label}</span>
        {value ? (
          <span className="min-w-0 max-w-[55%] truncate text-right text-[11px] text-muted-foreground">
            {value}
          </span>
        ) : null}
        <IconChevronDown
          aria-hidden
          stroke={1.8}
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>

      {children}
    </details>
  );
}
