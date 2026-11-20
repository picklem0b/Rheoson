"use client";

import { IconHelpCircle } from "@tabler/icons-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover";

/** A `?` affordance: native tooltip on hover, popover on tap. */
export function InfoHint({ hint }: { hint: string }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={hint}
        title={hint}
        className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground/70 outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconHelpCircle aria-hidden stroke={1.8} className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="max-w-64 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
      >
        {hint}
      </PopoverContent>
    </Popover>
  );
}
