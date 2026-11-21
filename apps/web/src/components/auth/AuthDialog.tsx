"use client";

import { IconUserCircle } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import {
  confirmAuthPrompt,
  dismissAuthPrompt,
  getAuthSnapshot,
  idleAuthSnapshot,
  subscribeToAuth,
} from "@/lib/authGate";

/**
 * The guest gate: an alert dialog in front of anything that only makes sense
 * once it can follow the listener to another device. Continue opens Clerk,
 * Cancel leaves the app exactly as it was.
 */
export function AuthDialog() {
  const { prompt, configured } = useSyncExternalStore(
    subscribeToAuth,
    getAuthSnapshot,
    () => idleAuthSnapshot,
  );
  const [mounted, setMounted] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const open = prompt !== null;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissAuthPrompt();
      }
    };

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    cancelRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center px-5">
      <button
        type="button"
        aria-label="Cancel"
        onClick={dismissAuthPrompt}
        className="absolute inset-0 cursor-default bg-background/70 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in"
      />

      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-border/70 bg-popover p-4 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.8)] motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-200"
      >
        <span
          aria-hidden
          className="mb-3 grid size-10 place-items-center rounded-full bg-primary/15 text-primary"
        >
          <IconUserCircle stroke={1.8} className="size-5" />
        </span>

        <h2 id={titleId} className="text-[15px] leading-snug font-semibold tracking-tight">
          Sign in to {prompt.action}
        </h2>

        <p id={descriptionId} className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
          Saved songs, playlists, follows and settings live in your account, so they are waiting on
          every device you sign in to. Playing, searching and the catalogue stay open to guests.
        </p>

        {configured ? null : (
          <p className="mt-2 rounded-lg border border-dashed border-border/60 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
            This deployment has no Clerk keys yet, so accounts are unavailable. Add{" "}
            <code className="text-foreground">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
            <code className="text-foreground">CLERK_SECRET_KEY</code> to switch it on.
          </p>
        )}

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={dismissAuthPrompt}
            className="rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={confirmAuthPrompt}
            disabled={!configured}
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Continue
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
