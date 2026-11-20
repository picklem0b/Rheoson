"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

type ProgressSliderProps = {
  position: number;
  duration: number;
  onSeek: (seconds: number) => void;
  /** "bar" is the hairline on top of the mini player, "full" the main scrubber. */
  variant?: "bar" | "full";
  className?: string;
};

export function ProgressSlider({
  position,
  duration,
  onSeek,
  variant = "full",
  className = "",
}: ProgressSliderProps) {
  const total = duration > 0 ? duration : 0;
  const fraction = total > 0 ? Math.min(100, Math.max(0, (position / total) * 100)) : 0;

  /* While a finger is down the element's currentTime has not caught up yet, so
     the polled fraction would pull the thumb back under the pointer. */
  const [scrub, setScrub] = useState<number | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!dragging.current) {
      setScrub(fraction);
    }
  }, [fraction]);

  const shown = scrub ?? fraction;

  return (
    <input
      type="range"
      min={0}
      max={1000}
      step={1}
      value={Math.round(shown * 10)}
      onChange={(event) => {
        const percent = Math.min(100, Math.max(0, Number(event.target.value) / 10));

        setScrub(percent);
        onSeek((percent / 100) * total);
      }}
      onPointerDown={() => {
        dragging.current = true;
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
      disabled={total === 0}
      aria-label="Seek"
      aria-valuetext={`${Math.round(shown)} percent`}
      data-variant={variant}
      className={`seek-range ${className}`}
      style={{ "--played": `${shown}%` } as CSSProperties}
    />
  );
}
