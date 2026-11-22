"use client";

import { useId } from "react";

/**
 * The verified seal: a struck medallion rather than a tick in a circle. The
 * scalloped rim and the inner ring read at 14px the way a wax stamp does, and
 * the check is cut out of the metal instead of sitting on top of it.
 */
export function VerifiedBadge({ className = "size-[18px]" }: { className?: string }) {
  const gradientId = `verified-${useId().replace(/:/g, "")}`;

  return (
    <span
      role="img"
      aria-label="Verified artist"
      title="Verified artist"
      className={`inline-grid shrink-0 place-items-center ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-full overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop
              offset="55%"
              stopColor="color-mix(in oklab, var(--primary) 72%, var(--foreground))"
            />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
        </defs>

        {/* A twelve-point seal: every other vertex is pulled in, so the rim
            catches light instead of reading as a plain disk. */}
        <path
          d="M12 0.9l2.2 2.19 3.02-0.72 0.72 3.02L20.13 7.6l-1.44 2.72 1.44 2.71-2.19 2.2 0.72 3.02-3.02 0.72L13.44 22.2 12 21.1l-1.44 1.1-2.19-3.23-3.02-0.72 0.72-3.02L3.87 13.03 5.31 10.32 3.87 7.6l2.19-2.2-0.72-3.02 3.02 0.72z"
          fill={`url(#${gradientId})`}
          stroke="color-mix(in oklab, var(--foreground) 22%, transparent)"
          strokeWidth="0.6"
        />
        <circle
          cx="12"
          cy="11"
          r="7.6"
          fill="none"
          stroke="color-mix(in oklab, #ffffff 46%, transparent)"
          strokeWidth="0.7"
        />
        <path
          d="M8.4 11.2l2.6 2.6 4.7-4.9"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
