"use client";

import { IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type PlayerSheetProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
};

/** A bottom sheet that stays inside the player, over the now playing screen. */
export function PlayerSheet({ open, title, subtitle, onClose, children }: PlayerSheetProps) {
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    /* Keyboard and screen-reader users land inside the sheet, not behind it. */
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex flex-col justify-end sm:items-center sm:px-6 sm:pb-6">
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-background/50 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[78svh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border-t border-border/70 bg-popover/95 shadow-[0_-20px_60px_-24px_rgba(0,0,0,0.6)] backdrop-blur-2xl motion-safe:animate-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-300 sm:max-w-3xl sm:rounded-[1.75rem] sm:border sm:border-border/70"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {/* The grab handle only makes sense while the sheet is a bottom sheet. */}
        <span
          aria-hidden
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-foreground/20 sm:hidden"
        />

        <header className="flex shrink-0 items-center gap-3 px-4 pt-2 pb-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-semibold tracking-tight">{title}</h2>
            {subtitle ? (
              <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-full bg-secondary/80 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconX aria-hidden stroke={2} className="size-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
          {children}
        </div>
      </section>
    </div>,
    document.body,
  );
}
