"use client";

import { formatDuration } from "@music/shared";
import {
  IconDots,
  IconLoader2,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
} from "@tabler/icons-react";
import Link from "next/link";

import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { togglePlayerPanel } from "@/lib/playerPanels";
import { nextTrack, previousTrack, seekTo, togglePlayback } from "@/lib/previewPlayer";
import { ProgressSlider } from "./ProgressSlider";
import { SaveButton } from "./SaveButton";

type PlayerBarProps = {
  /**
   * `docked` drops the floating card: the bar becomes the lower half of the nav
   * dock, with the duration strip directly under the tabs.
   */
  variant?: "floating" | "docked";
};

const spring = "duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]";

const transport =
  "grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-all duration-200 hover:bg-secondary hover:text-foreground active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60";

export function PlayerBar({ variant = "floating" }: PlayerBarProps) {
  const { track, playingId, loadingId } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(500);

  if (!track) {
    return null;
  }

  const playing = playingId === track.id;
  const loading = loadingId === track.id;
  const total = duration > 0 ? duration : track.durationSeconds;
  const docked = variant === "docked";

  const progress = (
    <div className={`flex items-center gap-1.5 ${docked ? "px-3 pt-1 pb-1" : "px-2.5 pb-1.5"}`}>
      <span className="w-7 shrink-0 text-right text-[9px] text-muted-foreground tabular-nums">
        {formatDuration(position)}
      </span>
      <ProgressSlider
        position={position}
        duration={total}
        onSeek={seekTo}
        variant="bar"
        className="min-w-0 flex-1"
      />
      <span className="w-7 shrink-0 text-[9px] text-muted-foreground tabular-nums">
        {formatDuration(total)}
      </span>
    </div>
  );

  const controls = (
    <div
      className={`flex items-center gap-0.5 ${
        docked
          ? "dock-player border-t border-border/60 bg-foreground/[0.035] px-1.5 pt-1.5 pb-1"
          : "px-1.5 pt-2 pb-0.5"
      }`}
    >
      <Link
        href="/nowplaying"
        aria-label={`Open ${track.title} by ${track.artist}`}
        className="group flex min-w-0 flex-1 items-center gap-2 rounded-lg pr-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-secondary ring-1 ring-border/50 transition-transform duration-300 group-hover:scale-[1.04]">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img src={track.artworkUrl} alt="" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground">
              <IconMusic aria-hidden className="size-4" />
            </span>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] leading-tight font-medium">
            {track.title}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
            {track.artist}
          </span>
        </span>
      </Link>

      <SaveButton track={track} size="sm" />

      <button
        type="button"
        onClick={previousTrack}
        aria-label="Previous track"
        className={`${transport} hidden min-[380px]:grid`}
      >
        <IconPlayerSkipBack aria-hidden stroke={1.8} className="size-4" />
      </button>

      <button
        type="button"
        onClick={() => void togglePlayback()}
        aria-label={playing ? "Pause" : "Play"}
        className="mx-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_18px_-10px_var(--primary)] outline-none transition-transform duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        {loading ? (
          <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
        ) : playing ? (
          <IconPlayerPause aria-hidden stroke={2} className="size-4" />
        ) : (
          <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-4" />
        )}
      </button>

      <button
        type="button"
        onClick={() => void nextTrack()}
        aria-label="Next track"
        className={transport}
      >
        <IconPlayerSkipForward aria-hidden stroke={1.8} className="size-4" />
      </button>

      <button
        type="button"
        onClick={() => togglePlayerPanel("menu")}
        aria-label="Player options"
        title="Player options"
        className={`${transport} text-foreground/80`}
      >
        <IconDots aria-hidden stroke={2} className="size-[18px]" />
      </button>
    </div>
  );

  if (docked) {
    return (
      <div className="flex flex-col">
        {progress}
        {controls}
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 px-3">
      <div
        className={`glass pointer-events-auto relative mx-auto w-full max-w-sm overflow-hidden rounded-[1.4rem] border border-border/50 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.65)] backdrop-blur-2xl backdrop-saturate-150 ${spring} motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2`}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-foreground/25 to-transparent"
        />

        {controls}
        {progress}
      </div>
    </div>
  );
}
