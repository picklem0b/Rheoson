"use client";

import { formatDuration } from "@music/shared";
import {
  IconDots,
  IconLoader2,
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
import { TrackArtwork } from "./TrackArtwork";

type PlayerBarProps = {
  /**
   * `docked` drops the floating card: the transport becomes the top row of the
   * nav dock, above the seek rule and the tabs, in the same printed panel.
   */
  variant?: "floating" | "docked";
};

const transport =
  "grid size-8 shrink-0 place-items-center rounded-[3px] text-muted-foreground outline-none transition-colors duration-200 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-90";

/**
 * The seek rule on its own. Inside the dock it separates the transport from
 * the tabs; on its own it renders nothing until a track is loaded.
 */
export function PlayerProgress() {
  const { track } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(500);

  if (!track) {
    return null;
  }

  const total = duration > 0 ? duration : track.durationSeconds;

  return (
    <div className="relative flex items-center gap-2 border-b border-foreground/25 px-2.5 py-1">
      <span className="w-7 shrink-0 text-right font-mono text-[8.5px] text-muted-foreground tabular-nums">
        {formatDuration(position)}
      </span>
      <ProgressSlider
        position={position}
        duration={total}
        onSeek={seekTo}
        variant="bar"
        className="min-w-0 flex-1"
      />
      <span className="w-7 shrink-0 font-mono text-[8.5px] text-muted-foreground tabular-nums">
        {formatDuration(total)}
      </span>
    </div>
  );
}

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

  const controls = (
    <div
      className={`relative flex items-center gap-1 ${
        docked ? "px-2 pt-2 pb-1.5" : "px-2 pt-2 pb-1"
      }`}
    >
      <Link
        href="/nowplaying"
        aria-label={`Open ${track.title} by ${track.artist}`}
        className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-[3px] pr-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <TrackArtwork
          track={track}
          className="size-10 rounded-[2px] border border-foreground/25"
          iconClassName="size-4"
        />

        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[17px] leading-[1.1] tracking-[-0.01em]">
            {track.title}
          </span>
          <span className="eyebrow mt-1 block truncate text-[8px] tracking-[0.16em]">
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
        className="mx-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50"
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

  const progress = (
    <div className="flex items-center gap-2 px-2.5 pb-1.5">
      <span className="w-7 shrink-0 text-right font-mono text-[9px] text-muted-foreground tabular-nums">
        {formatDuration(position)}
      </span>
      <ProgressSlider
        position={position}
        duration={total}
        onSeek={seekTo}
        variant="bar"
        className="min-w-0 flex-1"
      />
      <span className="w-7 shrink-0 font-mono text-[9px] text-muted-foreground tabular-nums">
        {formatDuration(total)}
      </span>
    </div>
  );

  if (docked) {
    return controls;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 px-3">
      <div className="pointer-events-auto relative mx-auto w-full max-w-sm overflow-hidden border-2 border-foreground bg-background shadow-[6px_6px_0_0_var(--foreground)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
        {controls}
        {progress}
      </div>
    </div>
  );
}
