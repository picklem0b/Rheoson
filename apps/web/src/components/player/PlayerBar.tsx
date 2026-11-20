"use client";

import { formatDuration } from "@music/shared";
import { IconLoader2, IconPlayerPause, IconPlayerPlay, IconX } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { getPlaybackProgress, seekTo, stopPlayback, togglePlayback } from "@/lib/previewPlayer";

const spring = "duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]";

type PlayerBarProps = {
  /** The dock floats above the bottom edge; the bar stacks on top of it. */
  aboveNav: boolean;
};

export function PlayerBar({ aboveNav }: PlayerBarProps) {
  const { track, playingId, loadingId } = usePreviewPlayer();
  const [progress, setProgress] = useState({ position: 0, duration: 0 });

  const playing = track ? playingId === track.id : false;
  const loading = track ? loadingId === track.id : false;

  useEffect(() => {
    if (!track) {
      return;
    }

    const read = () => setProgress(getPlaybackProgress());
    read();

    const timer = window.setInterval(read, 500);

    return () => window.clearInterval(timer);
  }, [track]);

  if (!track) {
    return null;
  }

  const duration = progress.duration > 0 ? progress.duration : track.durationSeconds;
  const fraction = duration > 0 ? Math.min(100, (progress.position / duration) * 100) : 0;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-40 px-3 ${
        aboveNav
          ? "bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.9rem)]"
          : "bottom-[max(0.75rem,env(safe-area-inset-bottom))]"
      }`}
    >
      <div
        className={`pointer-events-auto relative mx-auto w-full max-w-sm overflow-hidden rounded-[1.6rem] border border-border/50 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.65)] backdrop-blur-2xl backdrop-saturate-150 ${spring} motion-safe:animate-in motion-safe:slide-in-from-bottom-2`}
        style={{
          backgroundColor:
            "color-mix(in oklab, var(--background) calc(var(--glass-alpha, 0.85) * 100%), transparent)",
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-foreground/25 to-transparent"
        />

        <div className="relative flex items-center gap-3 px-3 pt-2 pb-1.5">
          <span className="size-9 shrink-0 overflow-hidden rounded-lg bg-secondary">
            {track.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img src={track.artworkUrl} alt="" className="size-full object-cover" />
            ) : null}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] leading-tight font-medium">
              {track.title}
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
              {track.artist}
            </span>
          </span>

          <button
            type="button"
            onClick={() => void togglePlayback()}
            aria-label={playing ? "Pause" : "Play"}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {loading ? (
              <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
            ) : playing ? (
              <IconPlayerPause aria-hidden stroke={2} className="size-4" />
            ) : (
              <IconPlayerPlay aria-hidden stroke={2} className="size-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              seekTo(0);
              stopPlayback();
            }}
            aria-label="Stop playback"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconX aria-hidden stroke={1.8} className="size-4" />
          </button>
        </div>

        <div className="relative flex items-center gap-2 px-3 pb-2">
          <span className="w-8 shrink-0 text-[10px] text-muted-foreground tabular-nums">
            {formatDuration(progress.position)}
          </span>

          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={fraction}
            onChange={(event) => seekTo((Number(event.target.value) / 100) * duration)}
            aria-label="Seek"
            className="h-1 w-full cursor-pointer appearance-none rounded-full bg-foreground/15 accent-primary"
            style={{
              backgroundImage: `linear-gradient(to right, var(--primary) ${fraction}%, transparent ${fraction}%)`,
            }}
          />

          <span className="w-8 shrink-0 text-right text-[10px] text-muted-foreground tabular-nums">
            {formatDuration(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}
