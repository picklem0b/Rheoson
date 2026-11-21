"use client";

import { IconHelpCircle, IconInfoCircle } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";

/**
 * The `?` affordance on a settings row.
 *
 * Hovering or focusing the icon reveals a card above it; tapping toggles the
 * same card so it works without a pointer. The card is themed from the token
 * palette rather than fixed greys, so it reads correctly in all four themes.
 */
export function InfoHint({ title, hint }: { title: string; hint: string }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);
  const cardId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <span ref={wrapper} className="group relative inline-flex">
      <button
        type="button"
        aria-label={hint}
        aria-describedby={cardId}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground/70 outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconHelpCircle aria-hidden stroke={1.8} className="size-4" />
      </button>

      <span
        id={cardId}
        role="tooltip"
        className={`pointer-events-none absolute right-0 bottom-full z-50 mb-2.5 w-64 origin-bottom-right translate-y-1.5 scale-95 opacity-0 transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-300 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100 sm:w-72 ${
          open ? "pointer-events-auto translate-y-0 scale-100 opacity-100" : ""
        }`}
      >
        {/* Soft glow that only shows with the card. */}
        <span
          aria-hidden
          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/25 to-chart-2/20 blur-xl"
        />

        <span className="relative block overflow-hidden rounded-2xl border border-border/70 bg-popover/95 p-3.5 text-left shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)] backdrop-blur-md">
          <span className="relative z-10 flex items-start gap-2.5">
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
              <IconInfoCircle aria-hidden stroke={1.9} className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold tracking-tight text-foreground">
                {title}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                {hint}
              </span>
            </span>
          </span>

          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/10"
          />
        </span>

        {/* Tail, so the card points at the icon it belongs to. */}
        <span
          aria-hidden
          className="absolute -bottom-1 right-3 size-2.5 rotate-45 rounded-[2px] border-r border-b border-border/70 bg-popover/95"
        />
      </span>
    </span>
  );
}
