"use client";

import { IconAlertTriangle } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * The gate in front of anything that cannot be undone. It is a real alert
 * dialog: Escape and the backdrop cancel, focus starts on Cancel, and the
 * destructive button is the only one tinted red.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Keep it",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [mounted, setMounted] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    /* The safe choice has focus, so an accidental Enter keeps the data. */
    cancelRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [open, onCancel]);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center px-5">
      <button
        type="button"
        aria-label="Cancel"
        onClick={onCancel}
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
          className="mb-3 grid size-10 place-items-center rounded-full bg-destructive/15 text-destructive"
        >
          <IconAlertTriangle stroke={1.9} className="size-5" />
        </span>

        <h2 id={titleId} className="text-[15px] leading-snug font-semibold tracking-tight">
          {title}
        </h2>

        <p id={descriptionId} className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-white outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-destructive/50"
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
